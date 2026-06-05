"use client";

import { ClipboardCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { CompliancePieChart } from "@/components/charts/SeverityChart";
import type { ComplianceControl } from "@/types";
import { formatDateShort } from "@/lib/utils";

interface Props {
  controls: ComplianceControl[];
}

const FRAMEWORK_ORDER = ["SOC 2", "ISO 27001", "GDPR", "PCI-DSS"];

export function ComplianceReport({ controls }: Props) {
  const total = controls.length;
  const compliant = controls.filter((c) => c.status === "compliant").length;
  const partial = controls.filter((c) => c.status === "partial").length;
  const nonCompliant = controls.filter((c) => c.status === "non_compliant").length;

  const overallScore = Math.round((compliant / total) * 100);

  const pieData = [
    { name: "Compliant", value: compliant, color: "#4ade80" },
    { name: "Partial", value: partial, color: "#fbbf24" },
    { name: "Non-Compliant", value: nonCompliant, color: "#f87171" },
  ];

  const frameworks = FRAMEWORK_ORDER.filter((fw) =>
    controls.some((c) => c.framework === fw)
  );

  const frameworkScore = (fw: string) => {
    const fwControls = controls.filter((c) => c.framework === fw);
    const passed = fwControls.filter((c) => c.status === "compliant").length;
    return Math.round((passed / fwControls.length) * 100);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-green-400/10">
          <ClipboardCheck size={18} className="text-green-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Compliance Report</h2>
          <p className="text-sm text-gray-500">SOC 2, ISO 27001, GDPR, PCI-DSS coverage</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Overall score */}
        <Card>
          <CardHeader>
            <CardTitle>Overall Compliance Score</CardTitle>
          </CardHeader>
          <CardContent>
            <CompliancePieChart data={pieData} />
            <div className="text-center mt-2">
              <div className="text-3xl font-bold text-white">{overallScore}%</div>
              <div className="text-xs text-gray-500 mt-1">{total} controls assessed</div>
            </div>
          </CardContent>
        </Card>

        {/* Per-framework scores */}
        <Card>
          <CardHeader>
            <CardTitle>By Framework</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {frameworks.map((fw) => {
              const score = frameworkScore(fw);
              const color =
                score >= 90
                  ? "bg-green-400"
                  : score >= 75
                  ? "bg-yellow-400"
                  : score >= 60
                  ? "bg-orange-400"
                  : "bg-red-400";

              return (
                <div key={fw}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm text-gray-300 font-medium">{fw}</span>
                    <span className="text-sm font-bold text-white">{score}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${color} transition-all duration-500`}
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <div className="flex gap-4 mt-1.5 text-xs text-gray-500">
                    <span className="text-green-400">
                      ✓ {controls.filter((c) => c.framework === fw && c.status === "compliant").length} compliant
                    </span>
                    <span className="text-yellow-400">
                      ~ {controls.filter((c) => c.framework === fw && c.status === "partial").length} partial
                    </span>
                    <span className="text-red-400">
                      ✗ {controls.filter((c) => c.framework === fw && c.status === "non_compliant").length} failed
                    </span>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Non-compliant / Partial controls */}
      {nonCompliant > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-red-400">Non-Compliant Controls ({nonCompliant})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {controls
              .filter((c) => c.status === "non_compliant")
              .map((c) => (
                <div key={c.id} className="flex items-start gap-3 p-3 rounded-lg bg-red-400/5 border border-red-400/10">
                  <div className="shrink-0">
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-gray-400">{c.framework} {c.control}</span>
                      <span className="text-sm text-gray-200 font-medium">{c.title}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{c.evidence}</p>
                  </div>
                </div>
              ))}
          </CardContent>
        </Card>
      )}

      {/* Full controls table */}
      {frameworks.map((fw) => {
        const fwControls = controls.filter((c) => c.framework === fw);
        return (
          <Card key={fw}>
            <CardHeader>
              <CardTitle>{fw} Controls</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="text-left text-xs text-gray-500 font-medium px-6 py-3">Control</th>
                      <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Title</th>
                      <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Status</th>
                      <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Evidence</th>
                      <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Last Checked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fwControls.map((c, i) => (
                      <tr
                        key={c.id}
                        className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${
                          i === fwControls.length - 1 ? "border-b-0" : ""
                        }`}
                      >
                        <td className="px-6 py-3 font-mono text-xs text-gray-400">{c.control}</td>
                        <td className="px-4 py-3 text-gray-200">{c.title}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 max-w-xs">{c.evidence}</td>
                        <td className="px-4 py-3 text-xs text-gray-500">
                          {formatDateShort(c.lastChecked)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
