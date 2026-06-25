'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Target, Edit2, Play, CheckCircle, XCircle } from 'lucide-react';

interface ICP {
  id: string;
  name: string;
  industries: string[];
  locations: string[];
  roles: string[];
  employeeMin: number | null;
  employeeMax: number | null;
  keywords: string[];
  technologies: string[];
  hiringSignals: boolean;
  growthSignals: boolean;
  isActive: boolean;
  createdAt: string;
}

const DEFAULT_ICP: Partial<ICP> = {
  name: '',
  industries: ['Construction', 'Civil', 'Landscaping', 'Trades', 'Maintenance', 'Facilities Management'],
  locations: ['Australia', 'New Zealand'],
  roles: ['Owner', 'Director', 'Operations Manager', 'Site Manager', 'General Manager'],
  employeeMin: 5,
  employeeMax: 200,
  keywords: ['field service', 'job management', 'scheduling', 'workforce', 'contractors'],
  technologies: [],
  hiringSignals: true,
  growthSignals: true,
  isActive: true,
};

export default function ICPPage() {
  const [icps, setICPs] = useState<ICP[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<ICP>>(DEFAULT_ICP);
  const [saving, setSaving] = useState(false);
  const [discovering, setDiscovering] = useState<string | null>(null);

  const fetchICPs = useCallback(async () => {
    const res = await fetch('/api/icp');
    if (res.ok) {
      const data = await res.json();
      setICPs(data.icps || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchICPs(); }, [fetchICPs]);

  const saveICP = async () => {
    if (!form.name?.trim()) return;
    setSaving(true);
    try {
      const method = editingId ? 'PUT' : 'POST';
      const body = editingId ? { id: editingId, ...form } : form;
      const res = await fetch('/api/icp', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setShowForm(false);
        setEditingId(null);
        setForm(DEFAULT_ICP);
        fetchICPs();
      }
    } finally {
      setSaving(false);
    }
  };

  const triggerDiscovery = async (icpId: string) => {
    setDiscovering(icpId);
    try {
      await fetch('/api/discovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ icpId }),
      });
    } finally {
      setTimeout(() => setDiscovering(null), 3000);
    }
  };

  const updateArray = (field: keyof ICP, value: string) => {
    const arr = value.split(',').map((s) => s.trim()).filter(Boolean);
    setForm((f) => ({ ...f, [field]: arr }));
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Ideal Customer Profile</h1>
          <p className="text-gray-400 text-sm">Define who to target</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setForm(DEFAULT_ICP); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          New ICP
        </button>
      </div>

      {/* ICP Form */}
      {showForm && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-4">
          <h3 className="text-white font-medium">{editingId ? 'Edit ICP' : 'Create ICP'}</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="ICP Name" required>
              <input
                value={form.name || ''}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. ANZ Trades & Construction"
                className="input"
              />
            </Field>

            <Field label="Industries (comma-separated)">
              <input
                value={(form.industries || []).join(', ')}
                onChange={(e) => updateArray('industries', e.target.value)}
                placeholder="Construction, Landscaping, Trades"
                className="input"
              />
            </Field>

            <Field label="Locations (comma-separated)">
              <input
                value={(form.locations || []).join(', ')}
                onChange={(e) => updateArray('locations', e.target.value)}
                placeholder="Australia, New Zealand"
                className="input"
              />
            </Field>

            <Field label="Decision Maker Roles (comma-separated)">
              <input
                value={(form.roles || []).join(', ')}
                onChange={(e) => updateArray('roles', e.target.value)}
                placeholder="Owner, Director, Operations Manager"
                className="input"
              />
            </Field>

            <Field label="Min Employees">
              <input
                type="number"
                value={form.employeeMin || ''}
                onChange={(e) => setForm((f) => ({ ...f, employeeMin: parseInt(e.target.value) || undefined }))}
                placeholder="5"
                className="input"
              />
            </Field>

            <Field label="Max Employees">
              <input
                type="number"
                value={form.employeeMax || ''}
                onChange={(e) => setForm((f) => ({ ...f, employeeMax: parseInt(e.target.value) || undefined }))}
                placeholder="200"
                className="input"
              />
            </Field>

            <Field label="Keywords (comma-separated)">
              <input
                value={(form.keywords || []).join(', ')}
                onChange={(e) => updateArray('keywords', e.target.value)}
                placeholder="field service, job management, scheduling"
                className="input"
              />
            </Field>

            <Field label="Technologies (comma-separated)">
              <input
                value={(form.technologies || []).join(', ')}
                onChange={(e) => updateArray('technologies', e.target.value)}
                placeholder="Simpro, ServiceM8, Xero"
                className="input"
              />
            </Field>
          </div>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
              <input
                type="checkbox"
                checked={form.hiringSignals || false}
                onChange={(e) => setForm((f) => ({ ...f, hiringSignals: e.target.checked }))}
                className="w-4 h-4 accent-blue-500"
              />
              Prioritize hiring companies
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
              <input
                type="checkbox"
                checked={form.growthSignals || false}
                onChange={(e) => setForm((f) => ({ ...f, growthSignals: e.target.checked }))}
                className="w-4 h-4 accent-blue-500"
              />
              Prioritize growth signals
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={saveICP}
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium"
            >
              {saving ? 'Saving...' : 'Save ICP'}
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-gray-400 hover:text-white text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ICP Cards */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : icps.length === 0 ? (
          <div className="bg-gray-900 border border-dashed border-gray-700 rounded-lg p-8 text-center">
            <Target className="w-8 h-8 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">No ICPs defined yet</p>
            <p className="text-gray-500 text-sm mt-1">Create an ICP to start discovering leads</p>
          </div>
        ) : (
          icps.map((icp) => (
            <div key={icp.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-900/40 rounded-lg">
                    <Target className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">{icp.name}</span>
                      {icp.isActive ? (
                        <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-gray-600" />
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {icp.industries.slice(0, 3).join(', ')}{icp.industries.length > 3 ? ` +${icp.industries.length - 3}` : ''} ·{' '}
                      {icp.locations.join(', ')}
                      {(icp.employeeMin || icp.employeeMax) && ` · ${icp.employeeMin || 0}–${icp.employeeMax || '∞'} employees`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setEditingId(icp.id); setForm(icp); setShowForm(true); }}
                    className="p-1.5 text-gray-500 hover:text-white hover:bg-gray-800 rounded-lg"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => triggerDiscovery(icp.id)}
                    disabled={discovering === icp.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-900/40 hover:bg-blue-900/60 text-blue-400 rounded-lg text-xs transition-colors disabled:opacity-50"
                  >
                    <Play className="w-3 h-3" />
                    {discovering === icp.id ? 'Searching...' : 'Discover'}
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {icp.roles.map((r) => (
                  <span key={r} className="px-2 py-0.5 bg-gray-800 text-gray-400 rounded text-xs">{r}</span>
                ))}
                {icp.hiringSignals && (
                  <span className="px-2 py-0.5 bg-green-900/30 text-green-400 rounded text-xs">Hiring signals</span>
                )}
                {icp.growthSignals && (
                  <span className="px-2 py-0.5 bg-blue-900/30 text-blue-400 rounded text-xs">Growth signals</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <style jsx>{`
        .input {
          width: 100%;
          padding: 8px 12px;
          background: #1f2937;
          border: 1px solid #374151;
          border-radius: 8px;
          color: white;
          font-size: 14px;
          outline: none;
        }
        .input:focus {
          border-color: #3b82f6;
        }
        .input::placeholder {
          color: #6b7280;
        }
      `}</style>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-400 mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}
