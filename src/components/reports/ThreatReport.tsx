"use client";

import { Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { SeverityBadge, StatusBadge } from "@/components/ui/Badge";
import { SeverityBarChart } from "@/components/charts/SeverityChart";
import type { Threat } from "@/types";
import { formatDate } from "@/lib/utils";

interface Props {
  threats: Threat[];
}

const severityOrder: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

export function ThreatReport({ threats }: Props) {
  const sorted = [...threats].sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
  );

  const chartData = [
    { name: "Critical", count: threats.filter((t) => t.severity === "critical").length, color: "#f87171" },
    { name: "High", count: threats.filter((t) => t.severity === "high").length, color: "#fb923c" },
    { name: "Medium", count: threats.filter((t) => t.severity === "medium").length, color: "#fbbf24" },
    { name: "Low", count: threats.filter((t) => t.severity === "low").length, color: "#60a5fa" },
  ];

  const categoryMap: Record<string, number> = {};
  threats.forEach((t) => {
    categoryMap[t.category] = (categoryMap[t.category] ?? 0) + 1;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-red-400/10">
          <Shield size={18} className="text-red-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Threat Intelligence Report</h2>
          <p className="text-sm text-gray-500">Detected threats and attack patterns</p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {chartData.map((d) => (
          <div key={d.name} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-2xl font-bold text-white">{d.count}</div>
            <div className="text-xs text-gray-500 mt-1">{d.name} Severity</div>
            <div className="mt-2 h-1 rounded-full bg-gray-800 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${threats.length ? (d.count / threats.length) * 100 : 0}%`,
                  backgroundColor: d.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Threats by Severity</CardTitle>
          </CardHeader>
          <CardContent>
            <SeverityBarChart data={chartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Threats by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(categoryMap)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, count]) => (
                  <div key={cat} className="flex items-center gap-3">
                    <div className="text-sm text-gray-400 w-36 shrink-0">{cat}</div>
                    <div className="flex-1 h-2 rounded-full bg-gray-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-red-400"
                        style={{ width: `${(count / threats.length) * 100}%` }}
                      />
                    </div>
                    <div className="text-sm font-medium text-white w-6 text-right">{count}</div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Threat table */}
      <Card>
        <CardHeader>
          <CardTitle>All Detected Threats ({threats.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-xs text-gray-500 font-medium px-6 py-3">ID</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Threat</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Severity</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Category</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Status</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Source</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Detected</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((t, i) => (
                  <tr
                    key={t.id}
                    className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${
                      i === sorted.length - 1 ? "border-b-0" : ""
                    }`}
                  >
                    <td className="px-6 py-3 font-mono text-xs text-gray-500">{t.id}</td>
                    <td className="px-4 py-3">
                      <div className="text-gray-200 font-medium">{t.name}</div>
                      <div className="text-xs text-gray-500 mt-0.5 max-w-xs truncate">
                        {t.description}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity={t.severity} />
                    </td>
                    <td className="px-4 py-3 text-gray-400">{t.category}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{t.source}</td>
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                      {formatDate(t.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Affected assets */}
      <Card>
        <CardHeader>
          <CardTitle>Affected Assets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set(threats.flatMap((t) => t.affectedAssets))).map((asset) => (
              <span
                key={asset}
                className="px-3 py-1 rounded-lg bg-gray-800 border border-gray-700 text-xs text-gray-300 font-mono"
              >
                {asset}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
