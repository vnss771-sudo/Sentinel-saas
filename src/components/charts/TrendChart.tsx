"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { TrendDataPoint } from "@/types";

interface TrendChartProps {
  data: TrendDataPoint[];
}

export function TrendChart({ data }: TrendChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis
          dataKey="date"
          tick={{ fill: "#6b7280", fontSize: 11 }}
          tickFormatter={(v) =>
            new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })
          }
        />
        <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} />
        <Tooltip
          contentStyle={{
            backgroundColor: "#111827",
            border: "1px solid #374151",
            borderRadius: "8px",
            color: "#e5e7eb",
            fontSize: "12px",
          }}
          labelFormatter={(v) =>
            new Date(v).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          }
        />
        <Legend
          wrapperStyle={{ color: "#9ca3af", fontSize: "12px" }}
        />
        <Line type="monotone" dataKey="threats" stroke="#f87171" strokeWidth={2} dot={false} name="Threats" />
        <Line type="monotone" dataKey="incidents" stroke="#fb923c" strokeWidth={2} dot={false} name="Incidents" />
        <Line type="monotone" dataKey="vulnerabilities" stroke="#60a5fa" strokeWidth={2} dot={false} name="Vulnerabilities" />
      </LineChart>
    </ResponsiveContainer>
  );
}
