import { NextRequest, NextResponse } from 'next/server';
import { registerOptOut } from '@/lib/compliance/deduplicator';
import { auditLog } from '@/lib/compliance/audit-logger';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get('email');

  if (!email) {
    return new Response('<h1>Invalid unsubscribe link</h1>', {
      headers: { 'Content-Type': 'text/html' },
      status: 400,
    });
  }

  await registerOptOut(email, undefined, 'email_link');
  await auditLog('OPT_OUT', 'Contact', undefined, { email, method: 'link' });

  return new Response(
    `<!DOCTYPE html><html><body style="font-family:sans-serif;text-align:center;padding:40px;">
    <h2>You've been unsubscribed</h2>
    <p>You will no longer receive emails from us. We're sorry to see you go.</p>
    </body></html>`,
    { headers: { 'Content-Type': 'text/html' } },
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, domain, reason } = body;

    await registerOptOut(email, domain, reason || 'manual');
    await auditLog('OPT_OUT', 'Contact', undefined, { email, domain, reason });

    return Response.json({ success: true });
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 500 });
  }
}
