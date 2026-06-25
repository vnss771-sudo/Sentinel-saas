import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const [
      totalLeads,
      hotLeads,
      warmLeads,
      coldLeads,
      totalCompanies,
      totalContacts,
      totalMessages,
      sentMessages,
      openedMessages,
      repliedMessages,
      bookedDemos,
      stageBreakdown,
      recentRun,
      recentActivity,
    ] = await Promise.all([
      db.lead.count(),
      db.lead.count({ where: { tier: 'HOT' } }),
      db.lead.count({ where: { tier: 'WARM' } }),
      db.lead.count({ where: { tier: 'COLD' } }),
      db.company.count(),
      db.contact.count({ where: { email: { not: null } } }),
      db.outreachMessage.count(),
      db.outreachMessage.count({ where: { status: { in: ['SENT', 'OPENED', 'CLICKED', 'REPLIED'] } } }),
      db.outreachMessage.count({ where: { status: { in: ['OPENED', 'CLICKED'] } } }),
      db.outreachMessage.count({ where: { status: 'REPLIED' } }),
      db.demoBooking.count({ where: { status: { in: ['SCHEDULED', 'CONFIRMED', 'COMPLETED'] } } }),
      db.lead.groupBy({ by: ['stage'], _count: true }),
      db.pipelineRun.findFirst({ orderBy: { startedAt: 'desc' } }),
      db.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { id: true, action: true, entityType: true, metadata: true, createdAt: true },
      }),
    ]);

    const openRate = sentMessages > 0 ? Math.round((openedMessages / sentMessages) * 100) : 0;
    const replyRate = sentMessages > 0 ? Math.round((repliedMessages / sentMessages) * 100) : 0;
    const conversionRate = totalLeads > 0 ? Math.round((bookedDemos / totalLeads) * 100 * 10) / 10 : 0;

    const stageMap: Record<string, number> = {};
    for (const s of stageBreakdown) {
      stageMap[s.stage] = s._count;
    }

    return NextResponse.json({
      summary: {
        totalLeads,
        hotLeads,
        warmLeads,
        coldLeads,
        totalCompanies,
        totalContacts,
        outreachSent: sentMessages,
        openRate,
        replyRate,
        bookedMeetings: bookedDemos,
        conversionRate,
      },
      pipeline: {
        PROSPECT: stageMap['PROSPECT'] || 0,
        CONTACTED: stageMap['CONTACTED'] || 0,
        ENGAGED: stageMap['ENGAGED'] || 0,
        QUALIFIED: stageMap['QUALIFIED'] || 0,
        DEMO_BOOKED: stageMap['DEMO_BOOKED'] || 0,
        CUSTOMER: stageMap['CUSTOMER'] || 0,
        LOST: stageMap['LOST'] || 0,
      },
      lastRun: recentRun,
      recentActivity,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
