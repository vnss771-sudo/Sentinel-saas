import { callClaudeJSON } from './client';
import type { LeadScore, LeadTier, ICPConfig, WebsiteData } from '@/types/lead-gen';

interface ScoringInput {
  company: {
    name: string;
    industry?: string | null;
    country?: string | null;
    employeeCount?: number | null;
    description?: string | null;
  };
  websiteAnalysis?: WebsiteData | null;
  contactCount: number;
  hasDecisionMaker: boolean;
  icp: ICPConfig;
}

const SYSTEM_PROMPT = `You are an expert B2B sales analyst. Score leads for SaaS sales.
Return a JSON object with these exact fields:
{
  "icpMatchScore": <0-30>,
  "contactScore": <0-20>,
  "growthScore": <0-15>,
  "techScore": <0-15>,
  "websiteScore": <0-10>,
  "engagementScore": 0,
  "notes": "<brief explanation>"
}
Score strictly based on ICP fit. Be honest about mismatches.`;

export async function scoreLeadWithAI(input: ScoringInput): Promise<LeadScore> {
  const prompt = `
Score this lead against the ICP:

COMPANY:
- Name: ${input.company.name}
- Industry: ${input.company.industry || 'Unknown'}
- Country: ${input.company.country || 'Unknown'}
- Employees: ${input.company.employeeCount || 'Unknown'}
- Description: ${input.company.description || 'None'}

WEBSITE ANALYSIS:
${input.websiteAnalysis ? JSON.stringify(input.websiteAnalysis, null, 2) : 'Not analyzed yet'}

CONTACTS:
- Total found: ${input.contactCount}
- Has decision maker: ${input.hasDecisionMaker}

ICP CRITERIA:
- Industries: ${input.icp.industries.join(', ')}
- Locations: ${input.icp.locations.join(', ')}
- Target roles: ${input.icp.roles.join(', ')}
- Employee range: ${input.icp.employeeMin || 0}-${input.icp.employeeMax || 'unlimited'}
- Keywords: ${input.icp.keywords.join(', ')}
- Technologies: ${input.icp.technologies.join(', ')}
- Hiring signals required: ${input.icp.hiringSignals}
- Growth signals required: ${input.icp.growthSignals}

Score each dimension and provide brief notes on why this lead does or doesn't fit.
`;

  interface RawScore {
    icpMatchScore: number;
    contactScore: number;
    growthScore: number;
    techScore: number;
    websiteScore: number;
    engagementScore: number;
    notes: string;
  }

  const raw = await callClaudeJSON<RawScore>(prompt, SYSTEM_PROMPT, 800);

  const total = Math.min(
    100,
    (raw.icpMatchScore || 0) +
      (raw.contactScore || 0) +
      (raw.growthScore || 0) +
      (raw.techScore || 0) +
      (raw.websiteScore || 0) +
      (raw.engagementScore || 0),
  );

  const tier: LeadTier = total >= 70 ? 'HOT' : total >= 40 ? 'WARM' : 'COLD';

  return {
    total,
    tier,
    icpMatchScore: raw.icpMatchScore || 0,
    contactScore: raw.contactScore || 0,
    growthScore: raw.growthScore || 0,
    techScore: raw.techScore || 0,
    websiteScore: raw.websiteScore || 0,
    engagementScore: raw.engagementScore || 0,
    notes: raw.notes || '',
  };
}

export function scoreLeadRuleBased(input: ScoringInput): LeadScore {
  let icpMatchScore = 0;
  let contactScore = 0;
  let growthScore = 0;
  let techScore = 0;
  let websiteScore = 0;
  const engagementScore = 0;
  const notes: string[] = [];

  // ICP Match (30 pts)
  const industryMatch = input.icp.industries.some(
    (ind) =>
      input.company.industry?.toLowerCase().includes(ind.toLowerCase()) ||
      ind.toLowerCase().includes(input.company.industry?.toLowerCase() || ''),
  );
  if (industryMatch) {
    icpMatchScore += 10;
    notes.push('Industry matches ICP');
  }

  const locationMatch = input.icp.locations.some(
    (loc) =>
      input.company.country?.toLowerCase().includes(loc.toLowerCase()) ||
      loc.toLowerCase().includes(input.company.country?.toLowerCase() || ''),
  );
  if (locationMatch) {
    icpMatchScore += 10;
    notes.push('Location matches ICP');
  }

  if (input.company.employeeCount) {
    const min = input.icp.employeeMin || 0;
    const max = input.icp.employeeMax || 999999;
    if (input.company.employeeCount >= min && input.company.employeeCount <= max) {
      icpMatchScore += 10;
      notes.push('Company size within range');
    }
  }

  // Contact completeness (20 pts)
  if (input.contactCount > 0) contactScore += 10;
  if (input.hasDecisionMaker) contactScore += 10;

  // Growth signals (15 pts)
  if (input.websiteAnalysis?.hiringActivity) {
    growthScore += 8;
    notes.push('Hiring activity detected');
  }
  if (input.websiteAnalysis?.recentNews?.length) {
    growthScore += 7;
  }

  // Tech fit (15 pts)
  if (input.websiteAnalysis?.technologiesUsed?.length && input.icp.technologies.length) {
    const techMatch = input.icp.technologies.some((t) =>
      input.websiteAnalysis?.technologiesUsed.some((used) =>
        used.toLowerCase().includes(t.toLowerCase()),
      ),
    );
    if (techMatch) {
      techScore += 15;
      notes.push('Technology stack matches');
    }
  }

  // Website quality (10 pts)
  if (input.websiteAnalysis?.summary) {
    websiteScore += 5;
  }
  if (input.websiteAnalysis?.services?.length) {
    websiteScore += 5;
  }

  const total = Math.min(
    100,
    icpMatchScore + contactScore + growthScore + techScore + websiteScore + engagementScore,
  );
  const tier: LeadTier = total >= 70 ? 'HOT' : total >= 40 ? 'WARM' : 'COLD';

  return {
    total,
    tier,
    icpMatchScore,
    contactScore,
    growthScore,
    techScore,
    websiteScore,
    engagementScore,
    notes: notes.join('. '),
  };
}
