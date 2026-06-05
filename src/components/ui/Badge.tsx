"use client";

import { severityColor } from "@/lib/utils";
import type { Severity } from "@/types";

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
}

export function Badge({ children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${className}`}
    >
      {children}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <Badge className={severityColor(severity)}>
      {severity.toUpperCase()}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const label = status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const colorMap: Record<string, string> = {
    active: "text-red-400 bg-red-400/10 border-red-400/20",
    investigating: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
    mitigated: "text-green-400 bg-green-400/10 border-green-400/20",
    open: "text-red-400 bg-red-400/10 border-red-400/20",
    in_progress: "text-blue-400 bg-blue-400/10 border-blue-400/20",
    patched: "text-green-400 bg-green-400/10 border-green-400/20",
    accepted: "text-gray-400 bg-gray-400/10 border-gray-400/20",
    resolved: "text-green-400 bg-green-400/10 border-green-400/20",
    closed: "text-gray-500 bg-gray-500/10 border-gray-500/20",
    compliant: "text-green-400 bg-green-400/10 border-green-400/20",
    non_compliant: "text-red-400 bg-red-400/10 border-red-400/20",
    partial: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
    not_applicable: "text-gray-400 bg-gray-400/10 border-gray-400/20",
  };
  const cls = colorMap[status] ?? "text-gray-400 bg-gray-400/10 border-gray-400/20";
  return <Badge className={cls}>{label}</Badge>;
}
