import type { Severity } from "@/types";

export function severityColor(severity: Severity): string {
  const map: Record<Severity, string> = {
    critical: "text-red-400 bg-red-400/10 border-red-400/20",
    high: "text-orange-400 bg-orange-400/10 border-orange-400/20",
    medium: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
    low: "text-blue-400 bg-blue-400/10 border-blue-400/20",
    info: "text-gray-400 bg-gray-400/10 border-gray-400/20",
  };
  return map[severity];
}

export function severityDot(severity: Severity): string {
  const map: Record<Severity, string> = {
    critical: "bg-red-400",
    high: "bg-orange-400",
    medium: "bg-yellow-400",
    low: "bg-blue-400",
    info: "bg-gray-400",
  };
  return map[severity];
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    active: "text-red-400 bg-red-400/10",
    investigating: "text-yellow-400 bg-yellow-400/10",
    mitigated: "text-green-400 bg-green-400/10",
    open: "text-red-400 bg-red-400/10",
    in_progress: "text-blue-400 bg-blue-400/10",
    patched: "text-green-400 bg-green-400/10",
    accepted: "text-gray-400 bg-gray-400/10",
    resolved: "text-green-400 bg-green-400/10",
    closed: "text-gray-400 bg-gray-400/10",
    compliant: "text-green-400 bg-green-400/10",
    non_compliant: "text-red-400 bg-red-400/10",
    partial: "text-yellow-400 bg-yellow-400/10",
    not_applicable: "text-gray-400 bg-gray-400/10",
  };
  return map[status] ?? "text-gray-400 bg-gray-400/10";
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function riskScoreColor(score: number): string {
  if (score >= 80) return "text-red-400";
  if (score >= 60) return "text-orange-400";
  if (score >= 40) return "text-yellow-400";
  return "text-green-400";
}

export function complianceColor(score: number): string {
  if (score >= 90) return "text-green-400";
  if (score >= 75) return "text-yellow-400";
  if (score >= 60) return "text-orange-400";
  return "text-red-400";
}

export function cvssColor(score: number): string {
  if (score >= 9.0) return "text-red-400";
  if (score >= 7.0) return "text-orange-400";
  if (score >= 4.0) return "text-yellow-400";
  return "text-blue-400";
}
