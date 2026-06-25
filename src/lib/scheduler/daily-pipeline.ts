import db from '@/lib/db';
import { logger } from '@/lib/logger';
import { runDiscovery } from '@/lib/discovery/index';
import { runEnrichmentForPendingCompanies } from '@/lib/enrichment/index';
import { analyzeCompanyWebsite } from '@/lib/scraping/website-analyzer';
import { scoreLeadWithAI, scoreLeadRuleBased } from '@/lib/ai/scoring';
import { launchCampaignForLead, processDueFollowUps } from '@/lib/campaign/engine';
import { auditLog } from '@/lib/compliance/audit-logger';
import type { PipelineRunResult } from '@/types/lead-gen';

export async function runDailyPipeline(): Promise<PipelineRunResult> {
  const startTime = Date.now();
  const run = await db.pipelineRun.create({ data: { status: 'running', phase: 'init' } });

  const result: PipelineRunResult = {
    runId: run.id,
    discovered: 0,
    enriched: 0,
    scored: 0,
    contacted: 0,
    errors: [],
    duration: 0,
  };

  logger.info('=== Daily pipeline starting ===', { runId: run.id });

  try {
    // ── PHASE 1: DISCOVERY ──
    await db.pipelineRun.update({ where: { id: run.id }, data: { phase: 'discovery' } });
    logger.info('Phase 1: Discovery');

    const activeICPs = await db.iCP.findMany({ where: { isActive: true } });

    for (const icp of activeICPs) {
      try {
        const discovered = await runDiscovery({
          id: icp.id,
          name: icp.name,
          industries: icp.industries as string[],
          locations: icp.locations as string[],
          roles: icp.roles as string[],
          employeeMin: icp.employeeMin || undefined,
          employeeMax: icp.employeeMax || undefined,
          keywords: icp.keywords as string[],
          technologies: icp.technologies as string[],
          hiringSignals: icp.hiringSignals,
          growthSignals: icp.growthSignals,
          isActive: icp.isActive,
        });
        result.discovered += discovered;
      } catch (err) {
        result.errors.push(`Discovery [${icp.name}]: ${(err as Error).message}`);
      }
    }

    await db.pipelineRun.update({ where: { id: run.id }, data: { discovered: result.discovered } });
    logger.info(`Discovery complete: ${result.discovered} new companies`);

    // ── PHASE 2: ENRICHMENT ──
    await db.pipelineRun.update({ where: { id: run.id }, data: { phase: 'enrichment' } });
    logger.info('Phase 2: Enrichment');

    const targetRoles = [...new Set(activeICPs.flatMap((icp) => icp.roles as string[]))];

    try {
      result.enriched = await runEnrichmentForPendingCompanies(targetRoles);
    } catch (err) {
      result.errors.push(`Enrichment: ${(err as Error).message}`);
    }

    await db.pipelineRun.update({ where: { id: run.id }, data: { enriched: result.enriched } });
    logger.info(`Enrichment complete: ${result.enriched} contacts found`);

    // ── PHASE 3: WEBSITE ANALYSIS ──
    await db.pipelineRun.update({ where: { id: run.id }, data: { phase: 'website_analysis' } });
    logger.info('Phase 3: Website Analysis');

    const companiesNeedingAnalysis = await db.company.findMany({
      where: { website: { not: null }, websiteAnalysis: null },
      take: 30,
    });

    for (const company of companiesNeedingAnalysis) {
      try {
        const analysis = await analyzeCompanyWebsite(company.website!, company.name);
        if (analysis) {
          await db.websiteAnalysis.upsert({
            where: { companyId: company.id },
            create: {
              companyId: company.id,
              services: analysis.services,
              teamSizeHint: analysis.teamSizeHint || null,
              activeProjects: analysis.activeProjects,
              locations: analysis.locations,
              painPoints: analysis.painPoints,
              technologiesUsed: analysis.technologiesUsed,
              hiringActivity: analysis.hiringActivity,
              hiringRoles: analysis.hiringRoles,
              recentNews: analysis.recentNews,
              summary: analysis.summary,
              rawContent: analysis.rawContent || null,
            },
            update: {
              services: analysis.services,
              hiringActivity: analysis.hiringActivity,
              summary: analysis.summary,
              analyzedAt: new Date(),
            },
          });
        }
        await delay(1000);
      } catch (err) {
        result.errors.push(`Website analysis [${company.name}]: ${(err as Error).message}`);
      }
    }

    // ── PHASE 4: LEAD SCORING ──
    await db.pipelineRun.update({ where: { id: run.id }, data: { phase: 'scoring' } });
    logger.info('Phase 4: Lead Scoring');

    const companiesWithContacts = await db.company.findMany({
      where: { contacts: { some: {} } },
      include: { contacts: true, websiteAnalysis: true, leads: { where: { lastScored: null } } },
      take: 100,
    });

    for (const icp of activeICPs) {
      const icpConfig = {
        id: icp.id,
        name: icp.name,
        industries: icp.industries as string[],
        locations: icp.locations as string[],
        roles: icp.roles as string[],
        employeeMin: icp.employeeMin || undefined,
        employeeMax: icp.employeeMax || undefined,
        keywords: icp.keywords as string[],
        technologies: icp.technologies as string[],
        hiringSignals: icp.hiringSignals,
        growthSignals: icp.growthSignals,
        isActive: icp.isActive,
      };

      for (const company of companiesWithContacts) {
        try {
          const hasDecisionMaker = company.contacts.some((c) =>
            icp.roles.some((role) =>
              c.position?.toLowerCase().includes(role.toLowerCase()),
            ),
          );

          const useAI = process.env.ANTHROPIC_API_KEY && company.websiteAnalysis;
          let scoreResult;

          if (useAI) {
            scoreResult = await scoreLeadWithAI({
              company: {
                name: company.name,
                industry: company.industry,
                country: company.country,
                employeeCount: company.employeeCount,
                description: company.description,
              },
              websiteAnalysis: company.websiteAnalysis
                ? {
                    services: company.websiteAnalysis.services as string[],
                    teamSizeHint: company.websiteAnalysis.teamSizeHint || undefined,
                    activeProjects: company.websiteAnalysis.activeProjects as string[],
                    locations: company.websiteAnalysis.locations as string[],
                    painPoints: company.websiteAnalysis.painPoints as string[],
                    technologiesUsed: company.websiteAnalysis.technologiesUsed as string[],
                    hiringActivity: company.websiteAnalysis.hiringActivity,
                    hiringRoles: company.websiteAnalysis.hiringRoles as string[],
                    recentNews: company.websiteAnalysis.recentNews as string[],
                    summary: company.websiteAnalysis.summary || '',
                  }
                : null,
              contactCount: company.contacts.length,
              hasDecisionMaker,
              icp: icpConfig,
            });
          } else {
            scoreResult = scoreLeadRuleBased({
              company: {
                name: company.name,
                industry: company.industry,
                country: company.country,
                employeeCount: company.employeeCount,
                description: company.description,
              },
              websiteAnalysis: null,
              contactCount: company.contacts.length,
              hasDecisionMaker,
              icp: icpConfig,
            });
          }

          await db.lead.upsert({
            where: { companyId_icpId: { companyId: company.id, icpId: icp.id } },
            create: {
              companyId: company.id,
              icpId: icp.id,
              score: scoreResult.total,
              tier: scoreResult.tier,
              stage: 'PROSPECT',
              icpMatchScore: scoreResult.icpMatchScore,
              contactScore: scoreResult.contactScore,
              growthScore: scoreResult.growthScore,
              techScore: scoreResult.techScore,
              websiteScore: scoreResult.websiteScore,
              engagementScore: scoreResult.engagementScore,
              scoringNotes: scoreResult.notes,
              lastScored: new Date(),
            },
            update: {
              score: scoreResult.total,
              tier: scoreResult.tier,
              icpMatchScore: scoreResult.icpMatchScore,
              contactScore: scoreResult.contactScore,
              growthScore: scoreResult.growthScore,
              techScore: scoreResult.techScore,
              websiteScore: scoreResult.websiteScore,
              scoringNotes: scoreResult.notes,
              lastScored: new Date(),
            },
          });

          result.scored++;
          await delay(200);
        } catch (err) {
          result.errors.push(`Scoring [${company.name}]: ${(err as Error).message}`);
        }
      }
    }

    await db.pipelineRun.update({ where: { id: run.id }, data: { scored: result.scored } });
    logger.info(`Scoring complete: ${result.scored} leads scored`);

    // ── PHASE 5: OUTREACH ──
    await db.pipelineRun.update({ where: { id: run.id }, data: { phase: 'outreach' } });
    logger.info('Phase 5: Outreach');

    // Process due follow-ups first
    const followUps = await processDueFollowUps();
    logger.info(`Follow-ups sent: ${followUps}`);

    // Launch new campaigns for HOT/WARM leads not yet contacted
    const hotLeads = await db.lead.findMany({
      where: {
        tier: { in: ['HOT', 'WARM'] },
        stage: 'PROSPECT',
        campaigns: { none: {} },
      },
      include: {
        company: { include: { contacts: true } },
      },
      orderBy: { score: 'desc' },
      take: 20,
    });

    // Find or create default active campaign
    let campaign = await db.campaign.findFirst({
      where: { status: 'ACTIVE' },
    });

    if (!campaign) {
      campaign = await db.campaign.create({
        data: {
          name: 'Daily Outreach Campaign',
          status: 'ACTIVE',
          channel: 'email',
          sequence: [
            { step: 1, dayOffset: 0, channel: 'email' },
            { step: 2, dayOffset: 3, channel: 'email' },
            { step: 3, dayOffset: 7, channel: 'email' },
            { step: 4, dayOffset: 14, channel: 'email' },
          ],
        },
      });
    }

    for (const lead of hotLeads) {
      try {
        const sent = await launchCampaignForLead(lead as Parameters<typeof launchCampaignForLead>[0], campaign);
        if (sent) {
          result.contacted++;
          await delay(2000);
        }
      } catch (err) {
        result.errors.push(`Outreach [${lead.company.name}]: ${(err as Error).message}`);
      }
    }

    result.contacted += followUps;
    await db.pipelineRun.update({ where: { id: run.id }, data: { contacted: result.contacted } });
    logger.info(`Outreach complete: ${result.contacted} messages sent`);

  } catch (err) {
    logger.error('Pipeline failed', { error: (err as Error).message });
    result.errors.push(`Pipeline: ${(err as Error).message}`);
  } finally {
    result.duration = Date.now() - startTime;

    await db.pipelineRun.update({
      where: { id: run.id },
      data: {
        status: result.errors.length > 0 ? 'completed_with_errors' : 'completed',
        phase: 'done',
        discovered: result.discovered,
        enriched: result.enriched,
        scored: result.scored,
        contacted: result.contacted,
        errors: result.errors.length ? result.errors : undefined,
        completedAt: new Date(),
      },
    });

    await auditLog('PIPELINE_COMPLETED', 'PipelineRun', run.id, {
      ...result,
      durationSec: Math.round(result.duration / 1000),
    });

    logger.info('=== Daily pipeline complete ===', {
      duration: `${Math.round(result.duration / 1000)}s`,
      ...result,
    });
  }

  return result;
}

function delay(ms: number): Promise<void> {
  return new Promise((res) => setTimeout(res, ms));
}
