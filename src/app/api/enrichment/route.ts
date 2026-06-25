import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { enrichCompanyContacts } from '@/lib/enrichment/index';
import { analyzeCompanyWebsite } from '@/lib/scraping/website-analyzer';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { companyId, mode } = body;

    if (companyId) {
      // Enrich specific company
      const company = await db.company.findUnique({
        where: { id: companyId },
        include: { contacts: true },
      });
      if (!company) return NextResponse.json({ error: 'Company not found' }, { status: 404 });

      const icps = await db.iCP.findMany({ where: { isActive: true } });
      const roles = [...new Set(icps.flatMap((icp) => icp.roles as string[]))];

      let contactsFound = 0;
      let websiteAnalyzed = false;

      if (mode === 'contacts' || !mode) {
        contactsFound = await enrichCompanyContacts(company, roles);
      }

      if (mode === 'website' || !mode) {
        if (company.website) {
          const analysis = await analyzeCompanyWebsite(company.website, company.name);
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
              },
              update: {
                services: analysis.services,
                hiringActivity: analysis.hiringActivity,
                summary: analysis.summary,
                analyzedAt: new Date(),
              },
            });
            websiteAnalyzed = true;
          }
        }
      }

      return NextResponse.json({ contactsFound, websiteAnalyzed });
    }

    // Bulk enrichment — async
    return NextResponse.json({ message: 'Bulk enrichment queued' });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
