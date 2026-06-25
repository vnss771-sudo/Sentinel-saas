import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tier = searchParams.get('tier');
    const stage = searchParams.get('stage');
    const icpId = searchParams.get('icpId');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '25', 10);
    const skip = (page - 1) * limit;

    const where = {
      ...(tier ? { tier: tier as 'HOT' | 'WARM' | 'COLD' } : {}),
      ...(stage ? { stage: stage as string } : {}),
      ...(icpId ? { icpId } : {}),
    };

    const [leads, total] = await Promise.all([
      db.lead.findMany({
        where,
        include: {
          company: {
            include: { contacts: { take: 3 }, websiteAnalysis: true },
          },
          icp: { select: { name: true } },
        },
        orderBy: { score: 'desc' },
        skip,
        take: limit,
      }),
      db.lead.count({ where }),
    ]);

    return NextResponse.json({
      leads,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
