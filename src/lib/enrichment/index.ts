import db from '@/lib/db';
import { logger } from '@/lib/logger';
import { findContactsAtCompany } from '@/lib/discovery/apollo';
import { scrapeWebsiteForEmails, scrapeContactPage, findEmailViaHunter } from './email-finder';
import { auditLog } from '@/lib/compliance/audit-logger';
import { isOptedOut } from '@/lib/compliance/deduplicator';
import type { Company, Contact } from '@prisma/client';

export async function enrichCompanyContacts(
  company: Company & { contacts: Contact[] },
  targetRoles: string[],
): Promise<number> {
  let enriched = 0;
  const domain = company.domain || extractDomain(company.website);

  // Step 1: Apollo contacts search (most reliable)
  if (company.apolloId) {
    const apolloContacts = await findContactsAtCompany(company.apolloId, targetRoles, 5);
    for (const contact of apolloContacts) {
      if (contact.email && (await isOptedOut(contact.email, domain || undefined))) continue;
      await upsertContact(company.id, contact);
      enriched++;
    }
    await delay(500);
  }

  // Step 2: Website email scraping (fallback)
  if (enriched === 0 && company.website) {
    try {
      const emails = await scrapeWebsiteForEmails(company.website);
      const contactEmails = await scrapeContactPage(company.website);
      const allEmails = [...new Set([...emails, ...contactEmails])];

      for (const email of allEmails.slice(0, 5)) {
        if (await isOptedOut(email, domain || undefined)) continue;
        await upsertContact(company.id, {
          email,
          emailConfidence: 0.6,
          source: 'website_scrape',
        });
        enriched++;
      }
    } catch (err) {
      logger.warn('Website email scrape failed', { company: company.name, error: (err as Error).message });
    }
  }

  // Step 3: Hunter.io (if domain available and still no contacts)
  if (enriched === 0 && domain) {
    const hunterEmails = await findEmailViaHunter(domain);
    for (const { email, confidence } of hunterEmails.slice(0, 3)) {
      if (await isOptedOut(email, domain)) continue;
      await upsertContact(company.id, {
        email,
        emailConfidence: confidence,
        source: 'hunter',
      });
      enriched++;
    }
  }

  if (enriched > 0) {
    await auditLog('CONTACTS_ENRICHED', 'Company', company.id, {
      companyName: company.name,
      contactsFound: enriched,
    });
  }

  return enriched;
}

async function upsertContact(
  companyId: string,
  data: {
    firstName?: string;
    lastName?: string;
    fullName?: string;
    position?: string;
    seniority?: string;
    email?: string;
    emailConfidence?: number;
    phone?: string;
    linkedin?: string;
    apolloId?: string;
    source: string;
  },
): Promise<void> {
  if (!data.email && !data.fullName) return;

  try {
    const existing = data.email
      ? await db.contact.findFirst({ where: { companyId, email: data.email } })
      : null;

    if (existing) {
      await db.contact.update({
        where: { id: existing.id },
        data: {
          firstName: data.firstName || existing.firstName || undefined,
          lastName: data.lastName || existing.lastName || undefined,
          fullName: data.fullName || existing.fullName || undefined,
          position: data.position || existing.position || undefined,
          seniority: data.seniority || existing.seniority || undefined,
          emailConfidence: data.emailConfidence ?? existing.emailConfidence ?? undefined,
          phone: data.phone || existing.phone || undefined,
          linkedin: data.linkedin || existing.linkedin || undefined,
          apolloId: data.apolloId || existing.apolloId || undefined,
        },
      });
    } else {
      await db.contact.create({
        data: {
          companyId,
          firstName: data.firstName || null,
          lastName: data.lastName || null,
          fullName: data.fullName || null,
          position: data.position || null,
          seniority: data.seniority || null,
          email: data.email || null,
          emailConfidence: data.emailConfidence ?? null,
          phone: data.phone || null,
          linkedin: data.linkedin || null,
          apolloId: data.apolloId || null,
          source: data.source,
        },
      });
    }
  } catch (err) {
    logger.warn('Contact upsert failed', { error: (err as Error).message });
  }
}

export async function runEnrichmentForPendingCompanies(targetRoles: string[]): Promise<number> {
  const unenrichedCompanies = await db.company.findMany({
    where: {
      contacts: { none: {} },
    },
    take: 50,
    include: { contacts: true },
  });

  logger.info(`Enriching ${unenrichedCompanies.length} companies`);
  let totalEnriched = 0;

  for (const company of unenrichedCompanies) {
    try {
      const count = await enrichCompanyContacts(company, targetRoles);
      totalEnriched += count;
      await delay(800);
    } catch (err) {
      logger.warn('Company enrichment failed', { company: company.name, error: (err as Error).message });
    }
  }

  return totalEnriched;
}

function extractDomain(url?: string | null): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace('www.', '');
  } catch {
    return undefined;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((res) => setTimeout(res, ms));
}
