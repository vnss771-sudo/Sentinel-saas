import axios from 'axios';
import * as cheerio from 'cheerio';
import { analyzeWebsiteContent } from '@/lib/ai/website-analysis';
import { logger } from '@/lib/logger';
import type { WebsiteData } from '@/types/lead-gen';

export async function analyzeCompanyWebsite(
  url: string,
  companyName: string,
): Promise<WebsiteData | null> {
  if (!url) return null;

  const normalized = url.startsWith('http') ? url : `https://${url}`;

  try {
    const resp = await axios.get(normalized, {
      timeout: 12000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      maxRedirects: 4,
    });

    const $ = cheerio.load(resp.data as string);

    // Remove non-content elements
    $('script, style, nav, footer, .cookie-banner, #cookie-notice').remove();

    const title = $('title').text().trim();
    const metaDesc = $('meta[name="description"]').attr('content') || '';
    const h1s = $('h1').map((_, el) => $(el).text().trim()).get().join(' | ');
    const h2s = $('h2').map((_, el) => $(el).text().trim()).get().slice(0, 10).join(' | ');
    const bodyText = $('main, article, .content, #content, body')
      .text()
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 6000);

    const pageLinks = $('a[href]')
      .map((_, el) => $(el).attr('href') || '')
      .get()
      .filter((href) => href.includes('career') || href.includes('job') || href.includes('hiring'));
    const hasHiringPage = pageLinks.length > 0;

    const aggregatedContent = [
      `TITLE: ${title}`,
      `META: ${metaDesc}`,
      `HEADINGS: ${h1s} | ${h2s}`,
      `CONTENT: ${bodyText}`,
      hasHiringPage ? 'HIRING: Has careers/jobs page' : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const analysis = await analyzeWebsiteContent(normalized, aggregatedContent, companyName);
    if (hasHiringPage && !analysis.hiringActivity) {
      analysis.hiringActivity = true;
    }

    return analysis;
  } catch (err) {
    logger.warn('Website analysis failed', { url, error: (err as Error).message });
    return null;
  }
}
