import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { runDiscovery } from '@/lib/discovery/index';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { icpId } = body;

    const icp = await db.iCP.findUnique({ where: { id: icpId } });
    if (!icp) return NextResponse.json({ error: 'ICP not found' }, { status: 404 });

    // Run async — respond immediately
    const icpConfig = {
      id: icp.id,
      name: icp.name,
      industries: icp.industries as string[],
      locations: icp.locations as string[],
      roles: icp.roles as string[],
      employeeMin: icp.employeeMin || undefined,
      employeeMax: icp.employeeMax || undefined,
      keywords: icp.keywords as string[],
      technologies: icp.technologies as string[],
      hiringSignals: icp.hiringSignals,
      growthSignals: icp.growthSignals,
      isActive: icp.isActive,
    };

    runDiscovery(icpConfig).catch((err) =>
      console.error('Discovery error:', err),
    );

    return NextResponse.json({ message: 'Discovery started', icpId });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const recentRuns = await db.pipelineRun.findMany({
      orderBy: { startedAt: 'desc' },
      take: 10,
    });
    return NextResponse.json({ runs: recentRuns });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
