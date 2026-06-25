'use client';

import { useEffect, useState, useCallback } from 'react';
import { Search, Filter, ExternalLink, ChevronLeft, ChevronRight, Flame, Thermometer, Snowflake } from 'lucide-react';

interface Lead {
  id: string;
  score: number;
  tier: 'HOT' | 'WARM' | 'COLD';
  stage: string;
  scoringNotes: string;
  company: {
    id: string;
    name: string;
    industry: string;
    country: string;
    employeeCount: number;
    website: string;
    contacts: Array<{ fullName: string; position: string; email: string }>;
    websiteAnalysis?: { summary: string; hiringActivity: boolean };
  };
  icp?: { name: string };
}

const TIER_CONFIG = {
  HOT: { icon: Flame, color: 'text-red-400', bg: 'bg-red-900/30', border: 'border-red-800' },
  WARM: { icon: Thermometer, color: 'text-amber-400', bg: 'bg-amber-900/30', border: 'border-amber-800' },
  COLD: { icon: Snowflake, color: 'text-blue-400', bg: 'bg-blue-900/30', border: 'border-blue-800' },
};

const STAGES = ['', 'PROSPECT', 'CONTACTED', 'ENGAGED', 'QUALIFIED', 'DEMO_BOOKED', 'CUSTOMER', 'LOST'];

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState('');
  const [stage, setStage] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Lead | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (tier) params.set('tier', tier);
      if (stage) params.set('stage', stage);

      const res = await fetch(`/api/leads?${params}`);
      if (res.ok) {
        const data = await res.json();
        setLeads(data.leads || []);
        setTotal(data.pagination?.total || 0);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, tier, stage]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  const filtered = search
    ? leads.filter((l) =>
        l.company.name.toLowerCase().includes(search.toLowerCase()) ||
        l.company.industry?.toLowerCase().includes(search.toLowerCase()),
      )
    : leads;

  const updateStage = async (leadId: string, newStage: string) => {
    await fetch(`/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: newStage }),
    });
    fetchLeads();
  };

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Leads</h1>
          <p className="text-gray-400 text-sm">{total} leads in pipeline</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies..."
            className="pl-9 pr-4 py-2 bg-gray-900 border border-gray-800 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 w-56"
          />
        </div>

        <div className="flex items-center gap-1">
          <Filter className="w-4 h-4 text-gray-500" />
          {(['', 'HOT', 'WARM', 'COLD'] as const).map((t) => (
            <button
              key={t}
              onClick={() => { setTier(t); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                tier === t ? 'bg-blue-600 text-white' : 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-white'
              }`}
            >
              {t || 'All Tiers'}
            </button>
          ))}
        </div>

        <select
          value={stage}
          onChange={(e) => { setStage(e.target.value); setPage(1); }}
          className="px-3 py-2 bg-gray-900 border border-gray-800 rounded-lg text-sm text-gray-400 focus:outline-none focus:border-blue-500"
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>{s || 'All Stages'}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Company</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Industry</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Contact</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Score</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Tier</th>
              <th className="text-left px-4 py-3 text-gray-400 font-medium">Stage</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-500">Loading...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-500">No leads found</td>
              </tr>
            ) : (
              filtered.map((lead) => {
                const tierCfg = TIER_CONFIG[lead.tier];
                const TierIcon = tierCfg.icon;
                const primaryContact = lead.company.contacts[0];

                return (
                  <tr
                    key={lead.id}
                    className="hover:bg-gray-800/50 cursor-pointer"
                    onClick={() => setSelected(selected?.id === lead.id ? null : lead)}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{lead.company.name}</div>
                      <div className="text-xs text-gray-500">{lead.company.country}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-400">{lead.company.industry || '—'}</td>
                    <td className="px-4 py-3">
                      {primaryContact ? (
                        <div>
                          <div className="text-white text-xs">{primaryContact.fullName}</div>
                          <div className="text-gray-500 text-xs">{primaryContact.position}</div>
                        </div>
                      ) : (
                        <span className="text-gray-600 text-xs">No contact</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full"
                            style={{ width: `${lead.score}%` }}
                          />
                        </div>
                        <span className="text-white font-medium text-xs">{Math.round(lead.score)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${tierCfg.bg} ${tierCfg.color}`}>
                        <TierIcon className="w-3 h-3" />
                        {lead.tier}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.stage}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => updateStage(lead.id, e.target.value)}
                        className="bg-gray-800 border border-gray-700 rounded text-xs text-gray-300 px-2 py-1 focus:outline-none"
                      >
                        {STAGES.filter(Boolean).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {lead.company.website && (
                        <a
                          href={lead.company.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-gray-500 hover:text-blue-400"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Lead detail panel */}
      {selected && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-lg font-bold text-white">{selected.company.name}</h2>
              <p className="text-sm text-gray-400">{selected.company.industry} · {selected.company.country}</p>
            </div>
            <button onClick={() => setSelected(null)} className="text-gray-500 hover:text-white text-xs">Close</button>
          </div>

          {selected.company.websiteAnalysis?.summary && (
            <div>
              <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">AI Summary</h4>
              <p className="text-sm text-gray-300">{selected.company.websiteAnalysis.summary}</p>
            </div>
          )}

          {selected.scoringNotes && (
            <div>
              <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Scoring Notes</h4>
              <p className="text-sm text-gray-300">{selected.scoringNotes}</p>
            </div>
          )}

          <div>
            <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Contacts</h4>
            <div className="space-y-2">
              {selected.company.contacts.map((c, i) => (
                <div key={i} className="flex items-center gap-3 bg-gray-800 rounded-lg px-3 py-2 text-sm">
                  <div className="w-7 h-7 rounded-full bg-blue-900 flex items-center justify-center text-blue-300 font-bold text-xs">
                    {c.fullName?.[0] || '?'}
                  </div>
                  <div>
                    <div className="text-white font-medium">{c.fullName}</div>
                    <div className="text-gray-400 text-xs">{c.position} · {c.email}</div>
                  </div>
                </div>
              ))}
              {selected.company.contacts.length === 0 && (
                <p className="text-gray-500 text-sm">No contacts enriched yet</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="p-1.5 rounded bg-gray-900 border border-gray-800 text-gray-400 hover:text-white disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className="p-1.5 rounded bg-gray-900 border border-gray-800 text-gray-400 hover:text-white disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
