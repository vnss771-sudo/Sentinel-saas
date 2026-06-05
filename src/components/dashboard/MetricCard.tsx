"use client";

import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  iconColor?: string;
  trend?: { value: number; label: string };
}

export function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  iconColor = "text-blue-400",
  trend,
}: MetricCardProps) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">
          {label}
        </span>
        <div className={`p-2 rounded-lg bg-gray-800 ${iconColor}`}>
          <Icon size={14} />
        </div>
      </div>
      <div>
        <div className="text-2xl font-bold text-white">{value}</div>
        {sub && <div className="text-xs text-gray-500 mt-0.5">{sub}</div>}
      </div>
      {trend && (
        <div className="text-xs text-gray-500">
          <span
            className={trend.value >= 0 ? "text-red-400" : "text-green-400"}
          >
            {trend.value >= 0 ? "↑" : "↓"} {Math.abs(trend.value)}
          </span>{" "}
          {trend.label}
        </div>
      )}
    </div>
  );
}
