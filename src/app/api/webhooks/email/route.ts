import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { classifyReply } from '@/lib/ai/response-handler';
import { handleOptOutFromEmail } from '@/lib/campaign/engine';
import { registerOptOut } from '@/lib/compliance/deduplicator';
import { logger } from '@/lib/logger';

interface ResendWebhookEvent {
  type: string;
  data: {
    email_id?: string;
    to?: string[];
    from?: string;
    subject?: string;
    text?: string;
  };
}

export async function POST(req: NextRequest) {
  try {
    const body: ResendWebhookEvent = await req.json();
    const { type, data } = body;

    logger.info('Email webhook received', { type, emailId: data.email_id });

    const message = data.email_id
      ? await db.outreachMessage.findFirst({ where: { externalId: data.email_id } })
      : null;

    switch (type) {
      case 'email.opened':
        if (message) {
          await db.outreachMessage.update({
            where: { id: message.id },
            data: { status: 'OPENED', openedAt: new Date() },
          });
          await db.emailEvent.create({
            data: { messageId: message.id, event: 'open' },
          });
        }
        break;

      case 'email.clicked':
        if (message) {
          await db.outreachMessage.update({
            where: { id: message.id },
            data: { status: 'CLICKED', clickedAt: new Date() },
          });
          await db.emailEvent.create({
            data: { messageId: message.id, event: 'click' },
          });
        }
        break;

      case 'email.bounced':
        if (message) {
          await db.outreachMessage.update({
            where: { id: message.id },
            data: { status: 'BOUNCED', bouncedAt: new Date() },
          });
          const contact = await db.contact.findUnique({ where: { id: message.contactId } });
          if (contact?.email) {
            await registerOptOut(contact.email, undefined, 'bounce');
          }
        }
        break;

      case 'email.replied': {
        const replyText = data.text || '';
        const fromEmail = data.from || '';

        if (message) {
          await db.outreachMessage.update({
            where: { id: message.id },
            data: { status: 'REPLIED', repliedAt: new Date() },
          });

          const contact = await db.contact.findUnique({ where: { id: message.contactId } });

          if (contact) {
            const classification = await classifyReply(
              replyText,
              message.body,
              contact.fullName || contact.firstName || 'there',
              process.env.EMAIL_FROM_NAME || 'Your Name',
              process.env.CALENDLY_LINK || '',
            );

            // Store conversation
            await db.conversation.upsert({
              where: { id: `${contact.id}-${message.campaignId}` },
              create: {
                id: `${contact.id}-${message.campaignId}`,
                contactId: contact.id,
                channel: 'email',
                messages: [
                  { role: 'sent', content: message.body, timestamp: message.sentAt },
                  { role: 'received', content: replyText, timestamp: new Date() },
                ],
                intent: classification.intent,
                aiResponse: classification.suggestedResponse,
                lastReplyAt: new Date(),
              },
              update: {
                intent: classification.intent,
                aiResponse: classification.suggestedResponse,
                lastReplyAt: new Date(),
              },
            });

            // Update lead stage if interested
            if (['INTERESTED', 'NEED_MORE_INFO'].includes(classification.intent)) {
              const lead = await db.lead.findFirst({
                where: { companyId: contact.companyId },
              });
              if (lead) {
                await db.lead.update({
                  where: { id: lead.id },
                  data: { stage: classification.intent === 'INTERESTED' ? 'QUALIFIED' : 'ENGAGED' },
                });
              }
            }

            // Handle opt-out
            if (classification.intent === 'OPT_OUT' || classification.intent === 'NOT_INTERESTED') {
              await handleOptOutFromEmail(contact.email || fromEmail);
            }
          }
        }
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    logger.error('Webhook processing failed', { error: (err as Error).message });
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
