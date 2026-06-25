'use client';

import { useState } from 'react';
import { Settings, Key, Mail, Globe, Clock, Shield } from 'lucide-react';

interface EnvStatus {
  ANTHROPIC_API_KEY: boolean;
  APOLLO_API_KEY: boolean;
  RESEND_API_KEY: boolean;
  GOOGLE_PLACES_API_KEY: boolean;
  DATABASE_URL: boolean;
  CALENDLY_LINK: boolean;
}

export default function SettingsPage() {
  const [testResults, setTestResults] = useState<Record<string, string>>({});
  const [testing, setTesting] = useState(false);

  const testConnections = async () => {
    setTesting(true);
    const results: Record<string, string> = {};

    // Test API connections
    try {
      const res = await fetch('/api/crm');
      results.database = res.ok ? 'Connected' : 'Error';
    } catch {
      results.database = 'Failed';
    }

    setTestResults(results);
    setTesting(false);
  };

  const configs = [
    {
      category: 'AI & Intelligence',
      icon: Key,
      color: 'text-purple-400',
      items: [
        { key: 'ANTHROPIC_API_KEY', label: 'Anthropic API Key', desc: 'Powers AI scoring, outreach generation, and response classification', required: true },
      ],
    },
    {
      category: 'Lead Discovery',
      icon: Globe,
      color: 'text-blue-400',
      items: [
        { key: 'APOLLO_API_KEY', label: 'Apollo.io API Key', desc: 'Company discovery, contact enrichment, email finding', required: true },
        { key: 'GOOGLE_PLACES_API_KEY', label: 'Google Places API Key', desc: 'Geographic company discovery via Google Maps', required: false },
        { key: 'HUNTER_API_KEY', label: 'Hunter.io API Key', desc: 'Additional email finding (fallback)', required: false },
      ],
    },
    {
      category: 'Email Outreach',
      icon: Mail,
      color: 'text-green-400',
      items: [
        { key: 'RESEND_API_KEY', label: 'Resend API Key', desc: 'Email sending with tracking and analytics', required: true },
        { key: 'EMAIL_FROM', label: 'From Email', desc: 'Sender email address (must be verified in Resend)', required: true },
        { key: 'EMAIL_FROM_NAME', label: 'From Name', desc: 'Your name that appears in the email', required: true },
        { key: 'CALENDLY_LINK', label: 'Calendly / Booking Link', desc: 'Meeting scheduling link inserted in outreach', required: true },
      ],
    },
    {
      category: 'Database',
      icon: Settings,
      color: 'text-amber-400',
      items: [
        { key: 'DATABASE_URL', label: 'PostgreSQL URL', desc: 'PostgreSQL connection string', required: true },
      ],
    },
    {
      category: 'Security',
      icon: Shield,
      color: 'text-red-400',
      items: [
        { key: 'CRON_SECRET', label: 'Cron Secret', desc: 'Bearer token to protect the /api/scheduler endpoint', required: false },
        { key: 'APP_SECRET', label: 'App Secret', desc: 'General application secret for JWT signing', required: false },
      ],
    },
    {
      category: 'Automation',
      icon: Clock,
      color: 'text-cyan-400',
      items: [
        { key: 'MAX_EMAILS_PER_DAY', label: 'Max Emails / Day / Domain', desc: 'Rate limit for outreach per domain (default: 50)', required: false },
        { key: 'SEND_DELAY_MS', label: 'Send Delay (ms)', desc: 'Pause between email sends (default: 2000)', required: false },
      ],
    },
  ];

  const pipelineSteps = [
    { step: 1, name: 'Discovery', desc: 'Apollo.io + Google Places company search based on ICP' },
    { step: 2, name: 'Enrichment', desc: 'Find contacts (owner, director, manager) at each company' },
    { step: 3, name: 'Website Analysis', desc: 'AI-powered website scraping for business context' },
    { step: 4, name: 'Lead Scoring', desc: 'Claude AI scores each lead 0–100 against ICP criteria' },
    { step: 5, name: 'Outreach', desc: 'Generate and send personalized emails to HOT/WARM leads' },
    { step: 6, name: 'Follow-ups', desc: 'Process due follow-up emails in active sequences' },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-gray-400 text-sm">Configuration for the autonomous pipeline</p>
      </div>

      {/* Pipeline overview */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <h3 className="text-white font-medium mb-4">Pipeline Architecture</h3>
        <div className="space-y-3">
          {pipelineSteps.map(({ step, name, desc }) => (
            <div key={step} className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-blue-900/60 text-blue-300 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                {step}
              </div>
              <div>
                <div className="text-white text-sm font-medium">{name}</div>
                <div className="text-gray-400 text-xs">{desc}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-4 border-t border-gray-800 text-xs text-gray-500">
          Trigger manually: <code className="bg-gray-800 px-1.5 py-0.5 rounded text-gray-300">POST /api/scheduler</code> with <code className="bg-gray-800 px-1.5 py-0.5 rounded text-gray-300">Authorization: Bearer CRON_SECRET</code><br />
          Railway cron: set schedule in Railway dashboard pointing to your /api/scheduler endpoint
        </div>
      </div>

      {/* Connection test */}
      <div className="bg-gray-900 border border-gray-800 rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white font-medium">Connection Test</h3>
          <button
            onClick={testConnections}
            disabled={testing}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-medium"
          >
            {testing ? 'Testing...' : 'Test Connections'}
          </button>
        </div>
        {Object.keys(testResults).length > 0 && (
          <div className="space-y-1">
            {Object.entries(testResults).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between text-sm">
                <span className="text-gray-400 capitalize">{key}</span>
                <span className={value === 'Connected' ? 'text-green-400' : 'text-red-400'}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Environment variables */}
      {configs.map(({ category, icon: Icon, color, items }) => (
        <div key={category} className="bg-gray-900 border border-gray-800 rounded-lg p-5">
          <div className="flex items-center gap-2 mb-4">
            <Icon className={`w-4 h-4 ${color}`} />
            <h3 className="text-white font-medium">{category}</h3>
          </div>
          <div className="space-y-3">
            {items.map(({ key, label, desc, required }) => (
              <div key={key} className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5">
                    <code className="text-xs bg-gray-800 text-gray-200 px-1.5 py-0.5 rounded">{key}</code>
                    {required && <span className="text-xs text-red-400">required</span>}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{label} — {desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* .env.example download reminder */}
      <div className="bg-blue-950/30 border border-blue-900/50 rounded-lg p-4">
        <p className="text-sm text-blue-300">
          Copy <code className="bg-blue-900/40 px-1 rounded">.env.example</code> to <code className="bg-blue-900/40 px-1 rounded">.env</code> and fill in your API keys before running the pipeline.
          On Railway, add these as environment variables in your service settings.
        </p>
      </div>
    </div>
  );
}
