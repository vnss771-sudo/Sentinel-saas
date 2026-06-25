import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { z } from 'zod';

const CampaignSchema = z.object({
  name: z.string().min(1),
  icpId: z.string().optional(),
  channel: z.enum(['email', 'linkedin', 'mixed']).default('email'),
  sequence: z.array(z.object({
    step: z.number(),
    dayOffset: z.number(),
    channel: z.string(),
  })).optional(),
});

export async function GET() {
  try {
    const campaigns = await db.campaign.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { leads: true, messages: true } },
      },
    });
    return NextResponse.json({ campaigns });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CampaignSchema.parse(body);

    const campaign = await db.campaign.create({
      data: {
        name: parsed.name,
        icpId: parsed.icpId || null,
        channel: parsed.channel,
        status: 'DRAFT',
        sequence: parsed.sequence || [
          { step: 1, dayOffset: 0, channel: 'email' },
          { step: 2, dayOffset: 3, channel: 'email' },
          { step: 3, dayOffset: 7, channel: 'email' },
          { step: 4, dayOffset: 14, channel: 'email' },
        ],
      },
    });

    return NextResponse.json({ campaign }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
