import { Resend } from 'resend';
import { logger } from '@/lib/logger';

let resendClient: Resend | null = null;

function getResend(): Resend {
  if (!resendClient) {
    if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY not set');
    resendClient = new Resend(process.env.RESEND_API_KEY);
  }
  return resendClient;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  body: string;
  replyTo?: string;
  messageId?: string;
  trackingId?: string;
}

export interface SendEmailResult {
  success: boolean;
  externalId?: string;
  error?: string;
}

export async function sendEmail(opts: SendEmailOptions): Promise<SendEmailResult> {
  const fromName = process.env.EMAIL_FROM_NAME || 'Sentinel';
  const fromEmail = process.env.EMAIL_FROM || 'outreach@yourdomain.com';

  try {
    const resend = getResend();
    const result = await resend.emails.send({
      from: `${fromName} <${fromEmail}>`,
      to: opts.to,
      subject: opts.subject,
      html: formatEmailHTML(opts.body),
      text: opts.body,
      headers: opts.trackingId
        ? { 'X-Sentinel-Tracking': opts.trackingId }
        : undefined,
    });

    if (result.error) {
      logger.error('Resend error', { error: result.error, to: opts.to });
      return { success: false, error: result.error.message };
    }

    logger.info('Email sent', { to: opts.to, id: result.data?.id });
    return { success: true, externalId: result.data?.id };
  } catch (err) {
    const msg = (err as Error).message;
    logger.error('Email send failed', { to: opts.to, error: msg });
    return { success: false, error: msg };
  }
}

function formatEmailHTML(plainText: string): string {
  const escaped = plainText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const withBreaks = escaped.replace(/\n/g, '<br>');
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.6; color: #1a1a1a; max-width: 600px; margin: 0 auto; padding: 20px;">
${withBreaks}
<br><br>
<p style="font-size:11px;color:#999;border-top:1px solid #eee;padding-top:10px;margin-top:20px;">
If you'd prefer not to receive these emails,
<a href="${process.env.NEXT_PUBLIC_APP_URL}/api/optout?email={{EMAIL}}" style="color:#999;">click here to unsubscribe</a>.
</p>
</body>
</html>`;
}
