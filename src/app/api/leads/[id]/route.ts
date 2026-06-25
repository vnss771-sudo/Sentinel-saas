import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const lead = await db.lead.findUnique({
      where: { id },
      include: {
        company: {
          include: {
            contacts: true,
            websiteAnalysis: true,
          },
        },
        icp: true,
        campaigns: {
          include: {
            campaign: true,
          },
        },
        bookings: true,
      },
    });

    if (!lead) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ lead });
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

    const lead = await db.lead.update({
      where: { id },
      data: {
        stage: body.stage || undefined,
        assignedTo: body.assignedTo || undefined,
      },
    });

    return NextResponse.json({ lead });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
