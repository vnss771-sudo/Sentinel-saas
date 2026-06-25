import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const intent = searchParams.get('intent');
  const limit = parseInt(searchParams.get('limit') || '25', 10);

  try {
    const conversations = await db.conversation.findMany({
      where: {
        ...(intent ? { intent } : {}),
        resolved: false,
      },
      include: {
        contact: {
          include: { company: { select: { name: true, industry: true } } },
        },
      },
      orderBy: { lastReplyAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({ conversations });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, resolved } = body;

    const conv = await db.conversation.update({
      where: { id },
      data: { resolved: Boolean(resolved) },
    });

    return NextResponse.json({ conversation: conv });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
