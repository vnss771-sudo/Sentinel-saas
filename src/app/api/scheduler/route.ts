import { NextRequest, NextResponse } from 'next/server';
import { runDailyPipeline } from '@/lib/scheduler/daily-pipeline';

export async function POST(req: NextRequest) {
  // Validate cron secret
  const auth = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Fire and return immediately — pipeline runs async
    runDailyPipeline().catch((err) =>
      console.error('Pipeline error:', err),
    );

    return NextResponse.json({ message: 'Pipeline triggered', timestamp: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { runDailyPipeline: runPipeline } = await import('@/lib/scheduler/daily-pipeline');
  const result = await runPipeline();
  return NextResponse.json(result);
}
