import db from '@/lib/db';

export async function checkDuplicate(
  domain?: string | null,
  apolloId?: string | null,
): Promise<boolean> {
  if (!domain && !apolloId) return false;

  const conditions: Array<{ domain?: string; apolloId?: string }> = [];
  if (domain) conditions.push({ domain });
  if (apolloId) conditions.push({ apolloId });

  const existing = await db.company.findFirst({
    where: { OR: conditions },
    select: { id: true },
  });

  return !!existing;
}

export async function isOptedOut(email?: string, domain?: string): Promise<boolean> {
  if (!email && !domain) return false;

  const conditions: Array<{ email?: string; domain?: string }> = [];
  if (email) conditions.push({ email });
  if (domain) conditions.push({ domain });

  const record = await db.optOut.findFirst({
    where: { OR: conditions },
    select: { id: true },
  });

  return !!record;
}

export async function registerOptOut(email?: string, domain?: string, reason?: string): Promise<void> {
  if (!email && !domain) return;
  await db.optOut.upsert({
    where: { email: email || '' },
    create: { email: email || null, domain: domain || null, reason, source: 'reply' },
    update: { domain: domain || null, reason },
  });

  // Mark all contacts with this email as opted out
  if (email) {
    await db.contact.updateMany({
      where: { email },
      data: { hasOptedOut: true },
    });
  }
}

export async function deduplicateLeads(icpId: string): Promise<number> {
  // Remove duplicate leads for same company+icp
  const dupes = await db.$queryRaw<Array<{ companyId: string; count: number }>>`
    SELECT "companyId", COUNT(*) as count
    FROM "Lead"
    WHERE "icpId" = ${icpId}
    GROUP BY "companyId"
    HAVING COUNT(*) > 1
  `;

  let removed = 0;
  for (const dupe of dupes) {
    const leads = await db.lead.findMany({
      where: { companyId: dupe.companyId, icpId },
      orderBy: { score: 'desc' },
    });
    // Keep highest scored, delete rest
    for (const lead of leads.slice(1)) {
      await db.lead.delete({ where: { id: lead.id } });
      removed++;
    }
  }

  return removed;
}
