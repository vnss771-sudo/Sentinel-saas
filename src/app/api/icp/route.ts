import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { auditLog } from '@/lib/compliance/audit-logger';
import { z } from 'zod';

const ICPSchema = z.object({
  name: z.string().min(1),
  industries: z.array(z.string()),
  locations: z.array(z.string()),
  roles: z.array(z.string()),
  employeeMin: z.number().optional(),
  employeeMax: z.number().optional(),
  keywords: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  hiringSignals: z.boolean().default(false),
  growthSignals: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    const icps = await db.iCP.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json({ icps });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ICPSchema.parse(body);

    const icp = await db.iCP.create({ data: parsed });
    await auditLog('ICP_CREATED', 'ICP', icp.id, { name: icp.name });

    return NextResponse.json({ icp }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: err.errors }, { status: 400 });
    }
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...data } = body;
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const parsed = ICPSchema.partial().parse(data);
    const icp = await db.iCP.update({ where: { id }, data: parsed });
    await auditLog('ICP_UPDATED', 'ICP', icp.id, { name: icp.name });

    return NextResponse.json({ icp });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
