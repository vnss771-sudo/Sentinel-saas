import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { launchCampaignForLead, processDueFollowUps } from '@/lib/campaign/engine';
import type { Company, Contact, Lead } from '@prisma/client';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const campaign = await db.campaign.findUnique({
      where: { id },
      include: {
        leads: {
          include: {
            lead: {
              include: { company: { include: { contacts: { take: 1 } } } },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    });

    if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const stats = {
      total: campaign.leads.length,
      sent: campaign.leads.filter((l) => l.status === 'SENT').length,
      replied: campaign.leads.filter((l) => l.status === 'REPLIED').length,
      completed: campaign.leads.filter((l) => l.status === 'COMPLETED').length,
      openCount: campaign.messages.filter((m) => m.status === 'OPENED').length,
    };

    return NextResponse.json({ campaign, stats });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = await req.json();

    if (body.action === 'activate') {
      const campaign = await db.campaign.update({
        where: { id },
        data: { status: 'ACTIVE' },
      });

      // Immediately launch for top HOT leads
      if (body.launchNow) {
        const hotLeads = await db.lead.findMany({
          where: { tier: 'HOT', stage: 'PROSPECT', campaigns: { none: {} } },
          include: { company: { include: { contacts: true } } },
          orderBy: { score: 'desc' },
          take: 10,
        });

        let launched = 0;
        for (const lead of hotLeads) {
          const sent = await launchCampaignForLead(
            lead as Lead & { company: Company & { contacts: Contact[] } },
            campaign,
          );
          if (sent) launched++;
        }

        return NextResponse.json({ campaign, launched });
      }

      return NextResponse.json({ campaign });
    }

    if (body.action === 'pause') {
      const campaign = await db.campaign.update({
        where: { id },
        data: { status: 'PAUSED' },
      });
      return NextResponse.json({ campaign });
    }

    if (body.action === 'process_followups') {
      const processed = await processDueFollowUps();
      return NextResponse.json({ processed });
    }

    const campaign = await db.campaign.update({
      where: { id },
      data: { name: body.name || undefined, status: body.status || undefined },
    });

    return NextResponse.json({ campaign });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
