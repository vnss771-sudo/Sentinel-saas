import axios from 'axios';
import * as cheerio from 'cheerio';
import { logger } from '@/lib/logger';

const COMMON_EMAIL_PREFIXES = ['contact', 'info', 'hello', 'admin', 'sales', 'enquiries', 'enquiry', 'team'];

export async function scrapeWebsiteForEmails(url: string): Promise<string[]> {
  try {
    const normalized = url.startsWith('http') ? url : `https://${url}`;
    const resp = await axios.get(normalized, {
      timeout: 10000,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BusinessBot/1.0)' },
      maxRedirects: 3,
    });

    const $ = cheerio.load(resp.data as string);
    const emails = new Set<string>();

    // Extract from mailto links
    $('a[href^="mailto:"]').each((_, el) => {
      const href = $(el).attr('href') || '';
      const email = href.replace('mailto:', '').split('?')[0].trim().toLowerCase();
      if (isValidEmail(email)) emails.add(email);
    });

    // Extract from page text
    const bodyText = $('body').text();
    const emailRegex = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
    const matches = bodyText.match(emailRegex) || [];
    for (const match of matches) {
      if (isValidEmail(match)) emails.add(match.toLowerCase());
    }

    return Array.from(emails).slice(0, 10);
  } catch {
    return [];
  }
}

export async function scrapeContactPage(baseUrl: string): Promise<string[]> {
  const contactPaths = ['/contact', '/contact-us', '/about', '/team', '/about-us', '/get-in-touch'];
  const domain = extractDomain(baseUrl);
  if (!domain) return [];

  const allEmails: string[] = [];

  for (const path of contactPaths) {
    try {
      const url = `https://${domain}${path}`;
      const emails = await scrapeWebsiteForEmails(url);
      allEmails.push(...emails);
      if (allEmails.length > 0) break;
      await delay(300);
    } catch {
      // Continue to next path
    }
  }

  return [...new Set(allEmails)];
}

export function guessEmailPatterns(
  domain: string,
  firstName: string,
  lastName: string,
): string[] {
  const f = firstName.toLowerCase().replace(/[^a-z]/g, '');
  const l = lastName.toLowerCase().replace(/[^a-z]/g, '');
  if (!f || !l) return COMMON_EMAIL_PREFIXES.map((p) => `${p}@${domain}`);

  return [
    `${f}@${domain}`,
    `${f}.${l}@${domain}`,
    `${f}${l}@${domain}`,
    `${l}@${domain}`,
    `${f[0]}${l}@${domain}`,
    `${f[0]}.${l}@${domain}`,
    ...COMMON_EMAIL_PREFIXES.map((p) => `${p}@${domain}`),
  ];
}

export async function findEmailViaHunter(domain: string): Promise<Array<{ email: string; confidence: number }>> {
  const apiKey = process.env.HUNTER_API_KEY;
  if (!apiKey) return [];

  try {
    const resp = await axios.get('https://api.hunter.io/v2/domain-search', {
      params: { domain, api_key: apiKey, limit: 10 },
      timeout: 8000,
    });

    const emails: Array<{ email: string; confidence: number }> = [];
    for (const entry of (resp.data?.data?.emails || [])) {
      if (entry.value) {
        emails.push({ email: entry.value, confidence: (entry.confidence || 50) / 100 });
      }
    }
    return emails;
  } catch (err) {
    logger.warn('Hunter.io email lookup failed', { domain, error: (err as Error).message });
    return [];
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) &&
    !email.includes('example.com') &&
    !email.includes('test.com') &&
    email.length < 100;
}

function extractDomain(url: string): string | undefined {
  try {
    const u = url.startsWith('http') ? url : `https://${url}`;
    return new URL(u).hostname.replace('www.', '');
  } catch {
    return undefined;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((res) => setTimeout(res, ms));
}
