import db from '@/lib/db';
import { logger } from '@/lib/logger';
import { sendEmail } from './email-sender';
import { generatePersonalizedOutreach } from '@/lib/ai/outreach';
import { auditLog } from '@/lib/compliance/audit-logger';
import { isOptedOut, registerOptOut } from '@/lib/compliance/deduplicator';
import {
  canSendToDomain,
  recordSendToDomain,
  rateLimitedDelay,
  extractDomainFromEmail,
  checkDailyOutreachLimit,
} from '@/lib/compliance/rate-limiter';
import type { Lead, Company, Contact, Campaign } from '@prisma/client';

const DEFAULT_SEQUENCE: Array<{ step: number; dayOffset: number; channel: string }> = [
  { step: 1, dayOffset: 0, channel: 'email' },
  { step: 2, dayOffset: 3, channel: 'email' },
  { step: 3, dayOffset: 7, channel: 'email' },
  { step: 4, dayOffset: 14, channel: 'email' },
];

export async function launchCampaignForLead(
  lead: Lead & { company: Company & { contacts: Contact[] } },
  campaign: Campaign,
): Promise<boolean> {
  const contacts = lead.company.contacts.filter(
    (c) => c.email && !c.hasOptedOut,
  );

  if (!contacts.length) {
    logger.warn('No valid contacts for lead', { leadId: lead.id, company: lead.company.name });
    return false;
  }

  // Pick the best contact (prefer decision makers)
  const contact = contacts[0];
  if (!contact.email) return false;

  const domain = extractDomainFromEmail(contact.email);
  if (await isOptedOut(contact.email, domain)) return false;
  if (!canSendToDomain(domain)) {
    logger.warn('Domain rate limit hit', { domain });
    return false;
  }

  const { canSend } = await checkDailyOutreachLimit();
  if (!canSend) {
    logger.warn('Daily outreach limit reached');
    return false;
  }

  // Generate personalized messages
  const analysis = await db.websiteAnalysis.findUnique({
    where: { companyId: lead.company.id },
  });

  const messages = await generatePersonalizedOutreach({
    companyName: lead.company.name,
    industry: lead.company.industry || 'your industry',
    contactName: contact.fullName || contact.firstName || 'there',
    contactRole: contact.position || 'team',
    companySummary: analysis?.summary || lead.company.description || '',
    painPoints: (analysis?.painPoints as string[]) || [],
    hiringActivity: analysis?.hiringActivity || false,
    services: (analysis?.services as string[]) || [],
    senderName: process.env.EMAIL_FROM_NAME || 'Your Name',
    senderCompany: process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).hostname : 'Sentinel',
    productDescription: 'field service & job management software',
    calendlyLink: process.env.CALENDLY_LINK || 'https://calendly.com/your-link',
  });

  const sequence = (campaign.sequence as typeof DEFAULT_SEQUENCE) || DEFAULT_SEQUENCE;
  const now = new Date();

  // Create campaign-lead record
  const campaignLead = await db.campaignLead.upsert({
    where: { campaignId_leadId: { campaignId: campaign.id, leadId: lead.id } },
    create: {
      campaignId: campaign.id,
      leadId: lead.id,
      contactId: contact.id,
      status: 'PENDING',
      currentStep: 0,
      nextActionAt: now,
    },
    update: {},
  });

  // Store all messages as drafts
  const emailMessages = [messages.email1, messages.email2, messages.email3, ...(messages.followUpSequence || [])];

  for (let i = 0; i < Math.min(emailMessages.length, sequence.length); i++) {
    const step = sequence[i];
    const msg = emailMessages[i];
    const sendAt = new Date(now.getTime() + step.dayOffset * 24 * 60 * 60 * 1000);

    await db.outreachMessage.create({
      data: {
        campaignId: campaign.id,
        contactId: contact.id,
        channel: step.channel,
        subject: msg.subject,
        body: msg.body,
        step: step.step,
        status: step.dayOffset === 0 ? 'SCHEDULED' : 'DRAFT',
      },
    });
  }

  // Send step 1 immediately
  const firstMessage = emailMessages[0];
  if (firstMessage && contact.email) {
    const result = await sendEmail({
      to: contact.email,
      subject: firstMessage.subject,
      body: firstMessage.body,
      trackingId: campaignLead.id,
    });

    if (result.success) {
      recordSendToDomain(domain);

      await db.outreachMessage.updateMany({
        where: { campaignId: campaign.id, contactId: contact.id, step: 1 },
        data: {
          status: 'SENT',
          sentAt: now,
          externalId: result.externalId || null,
        },
      });

      await db.campaignLead.update({
        where: { id: campaignLead.id },
        data: {
          status: 'SENT',
          currentStep: 1,
          lastActionAt: now,
          nextActionAt: sequence[1]
            ? new Date(now.getTime() + sequence[1].dayOffset * 24 * 60 * 60 * 1000)
            : null,
        },
      });

      await db.lead.update({
        where: { id: lead.id },
        data: { stage: 'CONTACTED' },
      });

      await auditLog('EMAIL_SENT', 'OutreachMessage', campaignLead.id, {
        to: contact.email,
        subject: firstMessage.subject,
        company: lead.company.name,
      });

      logger.info('Campaign email sent', { company: lead.company.name, to: contact.email });
      return true;
    }
  }

  return false;
}

export async function processDueFollowUps(): Promise<number> {
  const now = new Date();

  const dueCampaignLeads = await db.campaignLead.findMany({
    where: {
      status: { in: ['SENT', 'SCHEDULED'] },
      nextActionAt: { lte: now },
    },
    include: {
      campaign: true,
      lead: {
        include: {
          company: { include: { contacts: true } },
        },
      },
    },
    take: 20,
  });

  let processed = 0;
  for (const cl of dueCampaignLeads) {
    try {
      const contact = await db.contact.findFirst({
        where: { id: cl.contactId || undefined, companyId: cl.lead.companyId },
      });
      if (!contact?.email) continue;

      // Check opted out
      if (contact.hasOptedOut || (await isOptedOut(contact.email))) continue;

      const nextStep = cl.currentStep + 1;
      const message = await db.outreachMessage.findFirst({
        where: { campaignId: cl.campaignId, contactId: contact.id, step: nextStep },
      });

      if (!message) {
        await db.campaignLead.update({
          where: { id: cl.id },
          data: { status: 'COMPLETED' },
        });
        continue;
      }

      const domain = extractDomainFromEmail(contact.email);
      if (!canSendToDomain(domain)) continue;

      const result = await sendEmail({
        to: contact.email,
        subject: message.subject || '',
        body: message.body,
        trackingId: cl.id,
      });

      if (result.success) {
        recordSendToDomain(domain);

        await db.outreachMessage.update({
          where: { id: message.id },
          data: { status: 'SENT', sentAt: now, externalId: result.externalId || null },
        });

        const sequence = (cl.campaign.sequence as typeof DEFAULT_SEQUENCE) || DEFAULT_SEQUENCE;
        const nextSequenceStep = sequence.find((s) => s.step === nextStep + 1);

        await db.campaignLead.update({
          where: { id: cl.id },
          data: {
            currentStep: nextStep,
            lastActionAt: now,
            nextActionAt: nextSequenceStep
              ? new Date(now.getTime() + (nextSequenceStep.dayOffset - (sequence.find(s => s.step === nextStep)?.dayOffset || 0)) * 24 * 60 * 60 * 1000)
              : null,
            status: nextSequenceStep ? 'SENT' : 'COMPLETED',
          },
        });

        processed++;
        await rateLimitedDelay();
      }
    } catch (err) {
      logger.error('Follow-up processing failed', { clId: cl.id, error: (err as Error).message });
    }
  }

  return processed;
}

export async function handleOptOutFromEmail(email: string): Promise<void> {
  const domain = extractDomainFromEmail(email);
  await registerOptOut(email, domain, 'email_unsubscribe');

  await db.campaignLead.updateMany({
    where: {
      lead: { company: { contacts: { some: { email } } } },
    },
    data: { status: 'OPTED_OUT' },
  });
}
