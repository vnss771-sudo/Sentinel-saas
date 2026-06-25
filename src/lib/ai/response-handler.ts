import { callClaudeJSON } from './client';
import type { ReplyClassification, ReplyIntent } from '@/types/lead-gen';

const SYSTEM_PROMPT = `You are a sales AI that classifies email replies and generates appropriate responses.

Classify reply intent as one of:
- INTERESTED: Wants to learn more, requests demo, positive engagement
- NEED_MORE_INFO: Has questions, wants details before committing
- NOT_NOW: Not the right time but may be interested later
- WRONG_PERSON: Directs to someone else or not the right contact
- NOT_INTERESTED: Clear rejection
- OPT_OUT: Requests to be removed from list

Return JSON:
{
  "intent": "<INTENT>",
  "confidence": <0.0-1.0>,
  "suggestedResponse": "<complete email response>",
  "requiresHuman": true/false
}`;

export async function classifyReply(
  replyContent: string,
  originalMessage: string,
  contactName: string,
  senderName: string,
  calendlyLink: string,
): Promise<ReplyClassification> {
  const prompt = `
Classify this reply and generate an appropriate response:

ORIGINAL MESSAGE SENT:
${originalMessage.slice(0, 500)}

REPLY RECEIVED:
${replyContent}

CONTEXT:
- Prospect name: ${contactName}
- Sender: ${senderName}
- Calendly: ${calendlyLink}

If interested, include the Calendly link in the response.
If wrong person, ask them to forward to the right person.
If opt-out, confirm removal politely.
Mark requiresHuman=true if the conversation needs human judgment.
`;

  try {
    const result = await callClaudeJSON<ReplyClassification>(prompt, SYSTEM_PROMPT, 1000);
    return {
      intent: (result.intent as ReplyIntent) || 'NOT_INTERESTED',
      confidence: result.confidence || 0.5,
      suggestedResponse: result.suggestedResponse || '',
      requiresHuman: result.requiresHuman || false,
    };
  } catch {
    return {
      intent: 'NEED_MORE_INFO',
      confidence: 0.3,
      suggestedResponse: `Hi ${contactName},\n\nThanks for getting back to me! Happy to share more information. Would a quick call work? ${calendlyLink}\n\nBest,\n${senderName}`,
      requiresHuman: true,
    };
  }
}
