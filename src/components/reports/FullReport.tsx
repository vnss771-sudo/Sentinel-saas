"use client";

import { useRef, useState } from "react";
import { Shield, FileText, Bug, ClipboardCheck, Flame, ChevronRight } from "lucide-react";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { ThreatReport } from "./ThreatReport";
import { VulnerabilityReport } from "./VulnerabilityReport";
import { ComplianceReport } from "./ComplianceReport";
import { IncidentReport } from "./IncidentReport";
import { ReportExport } from "./ReportExport";
import {
  mockThreats,
  mockVulnerabilities,
  mockCompliance,
  mockIncidents,
  mockTrendData,
  mockMetrics,
  executiveSummary,
  recommendations,
} from "@/data/mock";

const TABS = [
  { id: "executive", label: "Executive Summary", icon: FileText },
  { id: "threats", label: "Threats", icon: Shield },
  { id: "vulnerabilities", label: "Vulnerabilities", icon: Bug },
  { id: "compliance", label: "Compliance", icon: ClipboardCheck },
  { id: "incidents", label: "Incidents", icon: Flame },
] as const;

type TabId = (typeof TABS)[number]["id"];

const PERIOD = { start: "2026-05-06T00:00:00Z", end: "2026-06-05T23:59:59Z" };

export function FullReport() {
  const [activeTab, setActiveTab] = useState<TabId>("executive");
  const reportRef = useRef<HTMLDivElement>(null);

  const reportTitle = "Sentinel Security Full Report — June 2026";

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Top header */}
      <header className="sticky top-0 z-20 bg-gray-950/90 backdrop-blur border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <Shield size={18} className="text-blue-400" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Sentinel</div>
              <div className="text-xs text-gray-500">Security Intelligence Platform</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1 text-xs text-gray-500">
              <span>Reports</span>
              <ChevronRight size={12} />
              <span className="text-gray-300">Full Report</span>
            </div>
            <ReportExport reportTitle={reportTitle} reportRef={reportRef} />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Report header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
            <span>Generated:</span>
            <span className="text-gray-400 font-mono">
              {new Date().toLocaleString("en-US", {
                dateStyle: "full",
                timeStyle: "short",
              })}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white">{reportTitle}</h1>
          <p className="text-sm text-gray-500 mt-1">
            Comprehensive security posture assessment covering threat intelligence, vulnerability
            analysis, compliance status, and incident response.
          </p>
        </div>

        {/* Risk score banner */}
        <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl bg-gray-900 border border-gray-800 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full border-2 border-orange-400 flex items-center justify-center">
              <span className="text-sm font-bold text-orange-400">68</span>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wider">Risk Score</div>
              <div className="text-sm font-semibold text-orange-400">Elevated Risk</div>
            </div>
          </div>
          <div className="h-8 w-px bg-gray-800 hidden sm:block" />
          <div className="flex flex-wrap gap-6">
            <div>
              <div className="text-lg font-bold text-red-400">{mockMetrics.criticalThreats}</div>
              <div className="text-xs text-gray-500">Critical Threats</div>
            </div>
            <div>
              <div className="text-lg font-bold text-yellow-400">{mockMetrics.activeIncidents}</div>
              <div className="text-xs text-gray-500">Active Incidents</div>
            </div>
            <div>
              <div className="text-lg font-bold text-orange-400">{mockMetrics.openVulnerabilities}</div>
              <div className="text-xs text-gray-500">Open Vulnerabilities</div>
            </div>
            <div>
              <div className="text-lg font-bold text-yellow-400">{mockMetrics.complianceScore}%</div>
              <div className="text-xs text-gray-500">Compliance</div>
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex gap-1 p-1 rounded-xl bg-gray-900 border border-gray-800 mb-6 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                    : "text-gray-500 hover:text-gray-300 hover:bg-gray-800"
                }`}
              >
                <Icon size={13} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Report content */}
        <div ref={reportRef} className="space-y-6">
          {activeTab === "executive" && (
            <ExecutiveSummary
              metrics={mockMetrics}
              trendData={mockTrendData}
              summary={executiveSummary}
              recommendations={recommendations}
              period={PERIOD}
            />
          )}
          {activeTab === "threats" && <ThreatReport threats={mockThreats} />}
          {activeTab === "vulnerabilities" && (
            <VulnerabilityReport vulnerabilities={mockVulnerabilities} />
          )}
          {activeTab === "compliance" && <ComplianceReport controls={mockCompliance} />}
          {activeTab === "incidents" && <IncidentReport incidents={mockIncidents} />}
        </div>

        {/* Footer */}
        <div className="mt-12 pt-6 border-t border-gray-800 flex items-center justify-between text-xs text-gray-600">
          <span>Sentinel Security Intelligence Platform — Confidential</span>
          <span>
            Generated {new Date().toLocaleDateString("en-US", { dateStyle: "long" })}
          </span>
        </div>
      </div>
    </div>
  );
}
