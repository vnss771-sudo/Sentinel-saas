"use client";

import { AlertTriangle, CheckCircle, Clock, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { TrendChart } from "@/components/charts/TrendChart";
import type { SecurityMetrics, TrendDataPoint } from "@/types";
import { complianceColor, riskScoreColor } from "@/lib/utils";

interface Props {
  metrics: SecurityMetrics;
  trendData: TrendDataPoint[];
  summary: string;
  recommendations: string[];
  period: { start: string; end: string };
}

export function ExecutiveSummary({ metrics, trendData, summary, recommendations, period }: Props) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Executive Summary</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Reporting period:{" "}
            {new Date(period.start).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            {" – "}
            {new Date(period.end).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-400/10 border border-red-400/20">
          <AlertTriangle size={14} className="text-red-400" />
          <span className="text-xs font-medium text-red-400">Action Required</span>
        </div>
      </div>

      {/* Key metrics grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          label="Risk Score"
          value={`${metrics.riskScore}/100`}
          sub="Overall posture"
          icon={AlertTriangle}
          iconColor={riskScoreColor(metrics.riskScore)}
          trend={{ value: 8, label: "vs last period" }}
        />
        <MetricCard
          label="Compliance"
          value={`${metrics.complianceScore}%`}
          sub="4 frameworks"
          icon={CheckCircle}
          iconColor={complianceColor(metrics.complianceScore)}
          trend={{ value: -4, label: "vs last quarter" }}
        />
        <MetricCard
          label="MTTD"
          value={`${metrics.meanTimeToDetect}m`}
          sub="Mean time to detect"
          icon={Clock}
          iconColor="text-green-400"
          trend={{ value: -3, label: "improvement" }}
        />
        <MetricCard
          label="MTTR"
          value={`${metrics.meanTimeToRespond}m`}
          sub="Mean time to respond"
          icon={TrendingDown}
          iconColor="text-yellow-400"
          trend={{ value: 12, label: "vs last period" }}
        />
      </div>

      {/* Secondary metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          label="Total Threats"
          value={metrics.totalThreats}
          sub={`${metrics.criticalThreats} critical`}
          icon={TrendingUp}
          iconColor="text-red-400"
        />
        <MetricCard
          label="Active Incidents"
          value={metrics.activeIncidents}
          sub={`${metrics.resolvedIncidents} resolved`}
          icon={AlertTriangle}
          iconColor="text-orange-400"
        />
        <MetricCard
          label="Open Vulnerabilities"
          value={metrics.openVulnerabilities}
          sub="Requiring remediation"
          icon={AlertTriangle}
          iconColor="text-yellow-400"
        />
        <MetricCard
          label="Patched"
          value={metrics.patchedVulnerabilities}
          sub="This period"
          icon={CheckCircle}
          iconColor="text-green-400"
        />
      </div>

      {/* Summary text */}
      <Card>
        <CardHeader>
          <CardTitle>Security Narrative</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-400 leading-relaxed">{summary}</p>
        </CardContent>
      </Card>

      {/* Trend chart */}
      <Card>
        <CardHeader>
          <CardTitle>30-Day Threat Activity Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <TrendChart data={trendData} />
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>Prioritized Recommendations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recommendations.map((rec, i) => {
            const priority = rec.startsWith("CRITICAL")
              ? { label: "CRITICAL", cls: "text-red-400 bg-red-400/10 border-red-400/20" }
              : rec.startsWith("HIGH")
              ? { label: "HIGH", cls: "text-orange-400 bg-orange-400/10 border-orange-400/20" }
              : rec.startsWith("MEDIUM")
              ? { label: "MEDIUM", cls: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20" }
              : { label: "LOW", cls: "text-blue-400 bg-blue-400/10 border-blue-400/20" };

            const text = rec.replace(/^(CRITICAL|HIGH|MEDIUM|LOW): /, "");

            return (
              <div key={i} className="flex gap-3 items-start">
                <span
                  className={`mt-0.5 shrink-0 text-xs font-bold px-1.5 py-0.5 rounded border ${priority.cls}`}
                >
                  {priority.label}
                </span>
                <p className="text-sm text-gray-400">{text}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
