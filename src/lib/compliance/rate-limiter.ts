import db from '@/lib/db';
import { logger } from '@/lib/logger';

const MAX_EMAILS_PER_DAY = parseInt(process.env.MAX_EMAILS_PER_DAY || '50', 10);
const SEND_DELAY_MS = parseInt(process.env.SEND_DELAY_MS || '2000', 10);

// In-memory counters per domain per day
const domainCounters = new Map<string, number>();
let lastResetDate = new Date().toDateString();

function resetIfNewDay() {
  const today = new Date().toDateString();
  if (today !== lastResetDate) {
    domainCounters.clear();
    lastResetDate = today;
  }
}

export function canSendToDomain(domain: string): boolean {
  resetIfNewDay();
  const count = domainCounters.get(domain) || 0;
  return count < MAX_EMAILS_PER_DAY;
}

export function recordSendToDomain(domain: string): void {
  resetIfNewDay();
  const count = domainCounters.get(domain) || 0;
  domainCounters.set(domain, count + 1);
}

export async function rateLimitedDelay(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, SEND_DELAY_MS));
}

export async function checkDailyOutreachLimit(): Promise<{ canSend: boolean; sent: number; limit: number }> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sent = await db.outreachMessage.count({
    where: {
      status: { in: ['SENT', 'OPENED', 'CLICKED', 'REPLIED'] },
      sentAt: { gte: today },
    },
  });

  const limit = MAX_EMAILS_PER_DAY * 10; // global daily cap
  return { canSend: sent < limit, sent, limit };
}

export async function throttledBatch<T>(
  items: T[],
  fn: (item: T) => Promise<void>,
  batchSize = 5,
): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    await Promise.all(batch.map(fn));
    if (i + batchSize < items.length) {
      await rateLimitedDelay();
    }
  }
}

export function extractDomainFromEmail(email: string): string {
  return email.split('@')[1] || '';
}
