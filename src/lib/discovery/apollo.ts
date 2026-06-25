import axios from 'axios';
import type { DiscoveredCompany, ICPConfig } from '@/types/lead-gen';
import { logger } from '@/lib/logger';

const APOLLO_API = 'https://api.apollo.io/api/v1';

function getHeaders() {
  return {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    'X-Api-Key': process.env.APOLLO_API_KEY || '',
  };
}

interface ApolloOrg {
  id?: string;
  name?: string;
  website_url?: string;
  primary_domain?: string;
  industry?: string;
  short_description?: string;
  num_employees?: number;
  city?: string;
  state?: string;
  country?: string;
  phone?: string;
  sanitized_phone?: string;
  linkedin_url?: string;
  facebook_url?: string;
  primary_phone?: { number?: string };
}

export async function searchCompaniesByICP(
  icp: ICPConfig,
  page = 1,
  perPage = 25,
): Promise<{ companies: DiscoveredCompany[]; totalPages: number; total: number }> {
  try {
    const payload: Record<string, unknown> = {
      page,
      per_page: perPage,
      organization_locations: icp.locations,
    };

    if (icp.industries.length) {
      payload['organization_industry_tag_ids'] = icp.industries;
    }

    if (icp.employeeMin || icp.employeeMax) {
      const ranges: string[] = [];
      if ((icp.employeeMin || 0) <= 10 && (icp.employeeMax || 999) >= 1) ranges.push('1,10');
      if ((icp.employeeMin || 0) <= 20 && (icp.employeeMax || 999) >= 11) ranges.push('11,20');
      if ((icp.employeeMin || 0) <= 50 && (icp.employeeMax || 999) >= 21) ranges.push('21,50');
      if ((icp.employeeMin || 0) <= 100 && (icp.employeeMax || 999) >= 51) ranges.push('51,100');
      if ((icp.employeeMin || 0) <= 200 && (icp.employeeMax || 999) >= 101) ranges.push('101,200');
      if ((icp.employeeMin || 0) <= 500 && (icp.employeeMax || 999) >= 201) ranges.push('201,500');
      if ((icp.employeeMax || 0) > 500) ranges.push('501,1000');
      if (ranges.length) payload['organization_num_employees_ranges'] = ranges;
    }

    if (icp.keywords.length) {
      payload['q_organization_keyword_tags'] = icp.keywords;
    }

    const resp = await axios.post(`${APOLLO_API}/mixed_companies/search`, payload, {
      headers: getHeaders(),
      timeout: 15000,
    });

    const data = resp.data;
    const orgs: ApolloOrg[] = data.organizations || [];

    const companies: DiscoveredCompany[] = orgs.map((org) => ({
      name: org.name || 'Unknown',
      website: org.website_url || undefined,
      domain: org.primary_domain || undefined,
      industry: org.industry || undefined,
      description: org.short_description || undefined,
      employeeCount: org.num_employees || undefined,
      city: org.city || undefined,
      state: org.state || undefined,
      country: org.country || undefined,
      location: [org.city, org.state, org.country].filter(Boolean).join(', '),
      phone: org.sanitized_phone || org.primary_phone?.number || undefined,
      linkedin: org.linkedin_url || undefined,
      apolloId: org.id || undefined,
      source: 'apollo',
      rawData: org as Record<string, unknown>,
    }));

    const pagination = data.pagination || {};
    const total = pagination.total_entries || 0;
    const totalPages = Math.ceil(total / perPage);

    return { companies, totalPages, total };
  } catch (err) {
    logger.error('Apollo company search failed', { error: (err as Error).message });
    return { companies: [], totalPages: 0, total: 0 };
  }
}

interface ApolloPerson {
  id?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  title?: string;
  seniority?: string;
  email?: string;
  email_status?: string;
  phone_numbers?: Array<{ raw_number?: string }>;
  linkedin_url?: string;
}

export async function findContactsAtCompany(
  apolloOrgId: string,
  targetRoles: string[],
  limit = 5,
): Promise<
  Array<{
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
  }>
> {
  try {
    const payload = {
      organization_ids: [apolloOrgId],
      person_titles: targetRoles,
      per_page: limit,
      page: 1,
    };

    const resp = await axios.post(`${APOLLO_API}/mixed_people/search`, payload, {
      headers: getHeaders(),
      timeout: 15000,
    });

    const people: ApolloPerson[] = resp.data?.people || [];

    return people.map((p) => ({
      firstName: p.first_name || undefined,
      lastName: p.last_name || undefined,
      fullName: p.name || undefined,
      position: p.title || undefined,
      seniority: p.seniority || undefined,
      email: p.email || undefined,
      emailConfidence: p.email_status === 'verified' ? 0.95 : p.email ? 0.7 : undefined,
      phone: p.phone_numbers?.[0]?.raw_number || undefined,
      linkedin: p.linkedin_url || undefined,
      apolloId: p.id || undefined,
      source: 'apollo',
    }));
  } catch (err) {
    logger.error('Apollo people search failed', { error: (err as Error).message });
    return [];
  }
}

export async function enrichCompanyByDomain(domain: string): Promise<Partial<DiscoveredCompany>> {
  try {
    const resp = await axios.get(`${APOLLO_API}/organizations/enrich`, {
      params: { domain },
      headers: getHeaders(),
      timeout: 10000,
    });

    const org: ApolloOrg = resp.data?.organization || {};
    return {
      name: org.name || undefined,
      industry: org.industry || undefined,
      description: org.short_description || undefined,
      employeeCount: org.num_employees || undefined,
      city: org.city || undefined,
      state: org.state || undefined,
      country: org.country || undefined,
      phone: org.sanitized_phone || undefined,
      linkedin: org.linkedin_url || undefined,
      apolloId: org.id || undefined,
    };
  } catch (err) {
    logger.warn('Apollo company enrichment failed', { domain, error: (err as Error).message });
    return {};
  }
}
