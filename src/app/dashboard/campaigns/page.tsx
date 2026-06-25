'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Play, Pause, Mail, BarChart2 } from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
  channel: string;
  createdAt: string;
  _count: { leads: number; messages: number };
}

const STATUS_COLORS = {
  DRAFT: 'bg-gray-800 text-gray-400',
  ACTIVE: 'bg-green-900/50 text-green-400',
  PAUSED: 'bg-yellow-900/50 text-yellow-400',
  COMPLETED: 'bg-blue-900/50 text-blue-400',
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [showForm, setShowForm] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    const res = await fetch('/api/campaigns');
    if (res.ok) {
      const data = await res.json();
      setCampaigns(data.campaigns || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchCampaigns(); }, [fetchCampaigns]);

  const createCampaign = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName }),
      });
      if (res.ok) {
        setNewName('');
        setShowForm(false);
        fetchCampaigns();
      }
    } finally {
      setCreating(false);
    }
  };

  const toggleStatus = async (campaign: Campaign) => {
    const action = campaign.status === 'ACTIVE' ? 'pause' : 'activate';
    const res = await fetch(`/api/campaigns/${campaign.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, launchNow: action === 'activate' }),
    });
    if (res.ok) fetchCampaigns();
  };

  const processFollowUps = async () => {
    const active = campaigns.find((c) => c.status === 'ACTIVE');
    if (!active) return;
    await fetch(`/api/campaigns/${active.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'process_followups' }),
    });
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Campaigns</h1>
          <p className="text-gray-400 text-sm">Multi-channel outreach sequences</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={processFollowUps}
            className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors"
          >
            <Mail className="w-4 h-4" />
            Send Follow-ups
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Campaign
          </button>
        </div>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4 flex gap-3">
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && createCampaign()}
            placeholder="Campaign name..."
            className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={createCampaign}
            disabled={creating}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium"
          >
            {creating ? 'Creating...' : 'Create'}
          </button>
          <button
            onClick={() => setShowForm(false)}
            className="px-3 py-2 text-gray-400 hover:text-white text-sm"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Default sequence info */}
      <div className="bg-blue-950/30 border border-blue-900/50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-300 mb-2">Default Email Sequence</h3>
        <div className="flex gap-4 text-xs text-blue-400">
          <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> Day 1 — Initial outreach</span>
          <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> Day 3 — Follow-up</span>
          <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> Day 7 — Case study</span>
          <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> Day 14 — Final touch</span>
        </div>
      </div>

      {/* Campaigns list */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : campaigns.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No campaigns yet. Create one to start outreach.</div>
        ) : (
          campaigns.map((campaign) => (
            <div key={campaign.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-900/40 rounded-lg">
                    <BarChart2 className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <div className="font-medium text-white">{campaign.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {campaign._count.leads} leads · {campaign._count.messages} messages
                      · Created {new Date(campaign.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[campaign.status]}`}>
                    {campaign.status}
                  </span>
                  {campaign.status !== 'COMPLETED' && (
                    <button
                      onClick={() => toggleStatus(campaign)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-xs transition-colors"
                    >
                      {campaign.status === 'ACTIVE' ? (
                        <><Pause className="w-3 h-3" /> Pause</>
                      ) : (
                        <><Play className="w-3 h-3" /> Activate</>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
