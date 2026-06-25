import { callClaudeJSON } from './client';
import type { WebsiteData } from '@/types/lead-gen';

const SYSTEM_PROMPT = `You are a business analyst extracting structured data from company websites.
Analyze the provided website content and return JSON with this exact structure:
{
  "services": ["..."],
  "teamSizeHint": "small/medium/large or null",
  "activeProjects": ["..."],
  "locations": ["..."],
  "painPoints": ["..."],
  "technologiesUsed": ["..."],
  "hiringActivity": true/false,
  "hiringRoles": ["..."],
  "recentNews": ["..."],
  "summary": "2-3 sentence business summary"
}
Be specific and factual. Only include what you can confirm from the content.`;

export async function analyzeWebsiteContent(
  url: string,
  content: string,
  companyName: string,
): Promise<WebsiteData> {
  const truncatedContent = content.slice(0, 8000);

  const prompt = `
Analyze this website for ${companyName} (${url}):

CONTENT:
${truncatedContent}

Extract all relevant business information. Focus on:
- What services/products they offer
- Business size signals
- Technologies or software mentioned
- Any job listings or "we're hiring" mentions
- Geographic presence
- Potential operational pain points
- Recent announcements or news
`;

  try {
    const result = await callClaudeJSON<WebsiteData>(prompt, SYSTEM_PROMPT, 1500);
    return {
      services: result.services || [],
      teamSizeHint: result.teamSizeHint || null,
      activeProjects: result.activeProjects || [],
      locations: result.locations || [],
      painPoints: result.painPoints || [],
      technologiesUsed: result.technologiesUsed || [],
      hiringActivity: result.hiringActivity || false,
      hiringRoles: result.hiringRoles || [],
      recentNews: result.recentNews || [],
      summary: result.summary || '',
      rawContent: truncatedContent,
    } as WebsiteData;
  } catch {
    return {
      services: [],
      teamSizeHint: undefined,
      activeProjects: [],
      locations: [],
      painPoints: [],
      technologiesUsed: [],
      hiringActivity: false,
      hiringRoles: [],
      recentNews: [],
      summary: `${companyName} — website analysis pending`,
      rawContent: truncatedContent,
    };
  }
}
