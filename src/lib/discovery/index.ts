import db from '@/lib/db';
import { logger } from '@/lib/logger';
import { searchCompaniesByICP } from './apollo';
import { searchGooglePlaces } from './google-places';
import { checkDuplicate } from '@/lib/compliance/deduplicator';
import { auditLog } from '@/lib/compliance/audit-logger';
import type { ICPConfig, DiscoveredCompany } from '@/types/lead-gen';

export async function runDiscovery(icp: ICPConfig): Promise<number> {
  logger.info('Starting lead discovery', { icp: icp.name });
  let discovered = 0;

  // Phase 1: Apollo.io company search (primary source)
  try {
    const { companies, totalPages } = await searchCompaniesByICP(icp, 1, 25);
    logger.info(`Apollo returned ${companies.length} companies (page 1 of ${totalPages})`);

    for (const company of companies) {
      const saved = await saveCompany(company);
      if (saved) discovered++;
    }

    // Fetch additional pages (up to 3)
    for (let page = 2; page <= Math.min(totalPages, 3); page++) {
      const { companies: more } = await searchCompaniesByICP(icp, page, 25);
      for (const company of more) {
        const saved = await saveCompany(company);
        if (saved) discovered++;
      }
      await delay(1000);
    }
  } catch (err) {
    logger.error('Apollo discovery phase failed', { error: (err as Error).message });
  }

  // Phase 2: Google Places (secondary source)
  for (const location of icp.locations.slice(0, 3)) {
    try {
      const companies = await searchGooglePlaces(icp, location);
      for (const company of companies) {
        const saved = await saveCompany(company);
        if (saved) discovered++;
      }
    } catch (err) {
      logger.warn('Google Places discovery failed', { location, error: (err as Error).message });
    }
  }

  await auditLog('DISCOVERY_COMPLETED', 'ICP', icp.id, {
    icpName: icp.name,
    discovered,
  });

  logger.info(`Discovery complete: ${discovered} new companies saved`);
  return discovered;
}

async function saveCompany(company: DiscoveredCompany): Promise<boolean> {
  const domain = company.domain || extractDomain(company.website);
  if (!domain && !company.name) return false;

  const isDuplicate = await checkDuplicate(domain, company.apolloId);
  if (isDuplicate) return false;

  try {
    await db.company.upsert({
      where: { domain: domain || `no-domain-${Date.now()}-${Math.random()}` },
      update: {
        name: company.name,
        website: company.website || undefined,
        industry: company.industry || undefined,
        description: company.description || undefined,
        employeeCount: company.employeeCount || undefined,
        city: company.city || undefined,
        state: company.state || undefined,
        country: company.country || undefined,
        location: company.location || undefined,
        phone: company.phone || undefined,
        linkedin: company.linkedin || undefined,
        apolloId: company.apolloId || undefined,
        updatedAt: new Date(),
      },
      create: {
        name: company.name,
        website: company.website || null,
        domain: domain || null,
        industry: company.industry || null,
        description: company.description || null,
        employeeCount: company.employeeCount || null,
        city: company.city || null,
        state: company.state || null,
        country: company.country || null,
        location: company.location || null,
        phone: company.phone || null,
        linkedin: company.linkedin || null,
        apolloId: company.apolloId || null,
        source: company.source,
        rawData: company.rawData || undefined,
      },
    });
    return true;
  } catch (err) {
    logger.warn('Failed to save company', { name: company.name, error: (err as Error).message });
    return false;
  }
}

function extractDomain(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const hostname = new URL(url.startsWith('http') ? url : `https://${url}`).hostname;
    return hostname.replace('www.', '').toLowerCase();
  } catch {
    return undefined;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
