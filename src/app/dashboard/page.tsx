'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Users, Mail, TrendingUp, Calendar, Play, RefreshCw,
  Target, Zap, MessageSquare, BarChart2,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

interface DashboardData {
  summary: {
    totalLeads: number;
    hotLeads: number;
    warmLeads: number;
    coldLeads: number;
    totalCompanies: number;
    totalContacts: number;
    outreachSent: number;
    openRate: number;
    replyRate: number;
    bookedMeetings: number;
    conversionRate: number;
  };
  pipeline: Record<string, number>;
  lastRun?: { startedAt: string; status: string; discovered: number; contacted: number };
  recentActivity: Array<{ id: string; action: string; createdAt: string; metadata?: Record<string, unknown> }>;
}

const STAGE_COLORS: Record<string, string> = {
  PROSPECT: '#6366f1',
  CONTACTED: '#3b82f6',
  ENGAGED: '#06b6d4',
  QUALIFIED: '#10b981',
  DEMO_BOOKED: '#f59e0b',
  CUSTOMER: '#22c55e',
  LOST: '#ef4444',
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [lastTriggered, setLastTriggered] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/crm');
      if (res.ok) setData(await res.json());
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const triggerPipeline = async () => {
    setTriggering(true);
    try {
      await fetch('/api/scheduler', { method: 'POST' });
      setLastTriggered(new Date().toLocaleTimeString());
      setTimeout(fetchData, 3000);
    } finally {
      setTriggering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <RefreshCw className="w-6 h-6 text-blue-400 animate-spin" />
      </div>
    );
  }

  const s = data?.summary;
  const pipeline = data?.pipeline || {};

  const pipelineChartData = Object.entries(pipeline)
    .filter(([k]) => k !== 'LOST')
    .map(([stage, count]) => ({ stage, count, color: STAGE_COLORS[stage] || '#6366f1' }));

  const tierData = [
    { name: 'HOT', value: s?.hotLeads || 0, color: '#ef4444' },
    { name: 'WARM', value: s?.warmLeads || 0, color: '#f59e0b' },
    { name: 'COLD', value: s?.coldLeads || 0, color: '#6366f1' },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Growth Dashboard</h1>
          <p className="text-gray-400 text-sm mt-0.5">Autonomous lead generation pipeline</p>
        </div>
        <div className="flex items-center gap-3">
          {lastTriggered && (
            <span className="text-xs text-gray-500">Triggered at {lastTriggered}</span>
          )}
          <button
            onClick={triggerPipeline}
            disabled={triggering}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            {triggering ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {triggering ? 'Running...' : 'Run Pipeline'}
          </button>
          <button
            onClick={fetchData}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Last run banner */}
      {data?.lastRun && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${data.lastRun.status === 'completed' ? 'bg-green-500' : 'bg-yellow-500'}`} />
            <span className="text-gray-400">Last run:</span>
            <span className="text-white">{new Date(data.lastRun.startedAt).toLocaleString()}</span>
            <span className="text-gray-500">·</span>
            <span className="text-gray-400">{data.lastRun.discovered} discovered</span>
            <span className="text-gray-500">·</span>
            <span className="text-gray-400">{data.lastRun.contacted} contacted</span>
          </div>
          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
            data.lastRun.status === 'completed' ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'
          }`}>
            {data.lastRun.status}
          </span>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard icon={Users} label="Total Leads" value={s?.totalLeads || 0} color="blue" />
        <KPICard icon={Zap} label="Hot Leads" value={s?.hotLeads || 0} color="red" sub={`${s?.warmLeads || 0} warm`} />
        <KPICard icon={Mail} label="Outreach Sent" value={s?.outreachSent || 0} color="purple" sub={`${s?.openRate || 0}% open rate`} />
        <KPICard icon={MessageSquare} label="Reply Rate" value={`${s?.replyRate || 0}%`} color="green" />
        <KPICard icon={Calendar} label="Demos Booked" value={s?.bookedMeetings || 0} color="amber" />
        <KPICard icon={TrendingUp} label="Conversion" value={`${s?.conversionRate || 0}%`} color="cyan" />
        <KPICard icon={Target} label="Companies" value={s?.totalCompanies || 0} color="indigo" />
        <KPICard icon={BarChart2} label="Contacts" value={s?.totalContacts || 0} color="violet" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pipeline funnel */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-white mb-4">Pipeline Stages</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={pipelineChartData} layout="vertical">
              <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 11 }} />
              <YAxis dataKey="stage" type="category" tick={{ fill: '#9ca3af', fontSize: 11 }} width={80} />
              <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {pipelineChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Lead tiers */}
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-white mb-4">Lead Tiers</h3>
          <div className="space-y-3">
            {tierData.map((tier) => {
              const total = (s?.totalLeads || 1);
              const pct = Math.round((tier.value / total) * 100);
              return (
                <div key={tier.name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">{tier.name}</span>
                    <span className="text-white font-medium">{tier.value}</span>
                  </div>
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: tier.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Metrics */}
          <div className="mt-4 grid grid-cols-2 gap-3 pt-4 border-t border-gray-800">
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{s?.openRate || 0}%</p>
              <p className="text-xs text-gray-500">Open Rate</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{s?.replyRate || 0}%</p>
              <p className="text-xs text-gray-500">Reply Rate</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      {data?.recentActivity && data.recentActivity.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-white mb-3">Recent Activity</h3>
          <div className="space-y-2">
            {data.recentActivity.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm py-1.5 border-b border-gray-800 last:border-0">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
                  <span className="text-gray-400">{item.action}</span>
                  {item.metadata && typeof item.metadata === 'object' && (item.metadata as Record<string, unknown>).companyName && (
                    <span className="text-white">— {String((item.metadata as Record<string, unknown>).companyName)}</span>
                  )}
                </div>
                <span className="text-gray-600 text-xs">{new Date(item.createdAt).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function KPICard({
  icon: Icon,
  label,
  value,
  color,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  color: string;
  sub?: string;
}) {
  const colorMap: Record<string, string> = {
    blue: 'bg-blue-900/40 text-blue-400',
    red: 'bg-red-900/40 text-red-400',
    purple: 'bg-purple-900/40 text-purple-400',
    green: 'bg-green-900/40 text-green-400',
    amber: 'bg-amber-900/40 text-amber-400',
    cyan: 'bg-cyan-900/40 text-cyan-400',
    indigo: 'bg-indigo-900/40 text-indigo-400',
    violet: 'bg-violet-900/40 text-violet-400',
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-gray-400 text-xs font-medium uppercase tracking-wide">{label}</span>
        <div className={`p-1.5 rounded-lg ${colorMap[color] || colorMap.blue}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}
