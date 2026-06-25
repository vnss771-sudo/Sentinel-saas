import { callClaudeJSON } from './client';
import type { PersonalizedMessages } from '@/types/lead-gen';

interface OutreachInput {
  companyName: string;
  industry: string;
  contactName: string;
  contactRole: string;
  companySummary: string;
  painPoints: string[];
  hiringActivity: boolean;
  services: string[];
  senderName: string;
  senderCompany: string;
  productDescription: string;
  calendlyLink: string;
}

const SYSTEM_PROMPT = `You are an expert B2B sales copywriter who writes emails that feel genuine, human, and get responses.

Rules:
- Sound like a real person, not a bot
- Reference specific details about the company
- Keep emails short (under 150 words)
- One clear CTA per email
- Never use corporate buzzwords like "synergies", "leverage", "circle back"
- Never start with "I hope this email finds you well"
- Be direct and respectful of their time
- LinkedIn messages must be under 300 characters

Return JSON with this structure:
{
  "email1": { "subject": "...", "body": "..." },
  "email2": { "subject": "...", "body": "..." },
  "email3": { "subject": "...", "body": "..." },
  "linkedinMessage": "...",
  "followUpSequence": [
    { "subject": "...", "body": "..." }
  ]
}`;

export async function generatePersonalizedOutreach(
  input: OutreachInput,
): Promise<PersonalizedMessages> {
  const prompt = `
Generate a 3-email + LinkedIn outreach sequence for this prospect:

PROSPECT:
- Company: ${input.companyName}
- Industry: ${input.industry}
- Contact: ${input.contactName} (${input.contactRole})
- What they do: ${input.services.slice(0, 3).join(', ')}
- Company summary: ${input.companySummary}
- Pain points identified: ${input.painPoints.slice(0, 3).join(', ')}
- Are they hiring: ${input.hiringActivity ? 'Yes (growing)' : 'No'}

SENDER:
- Name: ${input.senderName}
- Company: ${input.senderCompany}
- Product: ${input.productDescription}
- Booking link: ${input.calendlyLink}

SEQUENCE STRATEGY:
- Email 1 (Day 1): Personalized cold outreach. Reference something specific about their business. Soft CTA.
- Email 2 (Day 3): Different angle — focus on a specific pain point. Include a brief result/stat.
- Email 3 (Day 7): Share a brief case study or success story. Strong CTA.
- LinkedIn (Day 1): Short connection message referencing why you reached out.
- Follow-up: A single "closing the loop" email for Day 14 if no response.

Write naturally. Use ${input.contactName}'s first name. Reference ${input.companyName} specifically.
`;

  try {
    return await callClaudeJSON<PersonalizedMessages>(prompt, SYSTEM_PROMPT, 2500);
  } catch {
    return getFallbackMessages(input);
  }
}

function getFallbackMessages(input: OutreachInput): PersonalizedMessages {
  const firstName = input.contactName.split(' ')[0];
  return {
    email1: {
      subject: `Quick question about ${input.companyName}'s operations`,
      body: `Hi ${firstName},\n\nI noticed ${input.companyName} has been ${input.hiringActivity ? 'growing the team recently' : 'busy in the ' + input.industry + ' space'}.\n\nWe help ${input.industry} businesses like yours streamline operations — ${input.productDescription}.\n\nWould a 20-minute call this week make sense? ${input.calendlyLink}\n\nBest,\n${input.senderName}`,
    },
    email2: {
      subject: `Re: ${input.companyName}`,
      body: `Hi ${firstName},\n\nFollowing up on my previous note.\n\nMany ${input.industry} businesses tell us their biggest challenge is ${input.painPoints[0] || 'managing growth efficiently'}. That's exactly what we solve.\n\nHappy to share how we've helped similar companies. Worth a quick chat? ${input.calendlyLink}\n\n${input.senderName}`,
    },
    email3: {
      subject: `Case study for ${input.industry} businesses`,
      body: `Hi ${firstName},\n\nOne last note — a ${input.industry} company we work with reduced their admin time by 40% in the first month.\n\nI think ${input.companyName} could see similar results. If the timing isn't right, no worries at all.\n\nHere's my calendar if you want to explore: ${input.calendlyLink}\n\n${input.senderName}`,
    },
    linkedinMessage: `Hi ${firstName}, saw ${input.companyName} is doing great work in ${input.industry}. I help similar businesses with ${input.productDescription}. Open to a quick chat?`,
    followUpSequence: [
      {
        subject: `Closing the loop — ${input.companyName}`,
        body: `Hi ${firstName},\n\nI've reached out a few times and haven't heard back — I'll take the hint!\n\nIf things change down the road, I'm here: ${input.calendlyLink}\n\nWishing you and the ${input.companyName} team continued success.\n\n${input.senderName}`,
      },
    ],
  };
}
