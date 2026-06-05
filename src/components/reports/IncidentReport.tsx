"use client";

import { Flame } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { SeverityBadge, StatusBadge } from "@/components/ui/Badge";
import type { Incident } from "@/types";
import { formatDate } from "@/lib/utils";

interface Props {
  incidents: Incident[];
}

export function IncidentReport({ incidents }: Props) {
  const sorted = [...incidents].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const resolved = incidents.filter(
    (i) => i.status === "resolved" || i.status === "closed"
  );
  const avgMTTR =
    resolved.length > 0
      ? Math.round(
          resolved
            .filter((i) => i.resolvedAt)
            .reduce((sum, i) => {
              const mins =
                (new Date(i.resolvedAt!).getTime() -
                  new Date(i.createdAt).getTime()) /
                60000;
              return sum + mins;
            }, 0) / resolved.filter((i) => i.resolvedAt).length
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-yellow-400/10">
          <Flame size={18} className="text-yellow-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Incident Report</h2>
          <p className="text-sm text-gray-500">Security incidents and response timelines</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-2xl font-bold text-white">{incidents.length}</div>
          <div className="text-xs text-gray-500 mt-1">Total Incidents</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-2xl font-bold text-yellow-400">
            {incidents.filter((i) => i.status === "investigating").length}
          </div>
          <div className="text-xs text-gray-500 mt-1">Under Investigation</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-2xl font-bold text-green-400">{resolved.length}</div>
          <div className="text-xs text-gray-500 mt-1">Resolved</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-2xl font-bold text-blue-400">
            {avgMTTR ? `${Math.floor(avgMTTR / 60)}h ${avgMTTR % 60}m` : "—"}
          </div>
          <div className="text-xs text-gray-500 mt-1">Avg. MTTR</div>
        </div>
      </div>

      {/* Incident cards */}
      {sorted.map((incident) => (
        <Card key={incident.id}>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono text-gray-500">{incident.id}</span>
                  <span className="text-sm font-semibold text-gray-100">{incident.title}</span>
                </div>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <SeverityBadge severity={incident.severity} />
                  <StatusBadge status={incident.status} />
                  <span className="text-xs text-gray-500">
                    {incident.category}
                  </span>
                  <span className="text-xs text-gray-500">
                    Assignee: {incident.assignee}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs text-gray-500">
                  Created: {formatDate(incident.createdAt)}
                </div>
                {incident.resolvedAt && (
                  <div className="text-xs text-gray-500 mt-0.5">
                    Resolved: {formatDate(incident.resolvedAt)}
                  </div>
                )}
                {incident.resolvedAt && (
                  <div className="text-xs text-green-400 mt-0.5">
                    MTTR:{" "}
                    {Math.round(
                      (new Date(incident.resolvedAt).getTime() -
                        new Date(incident.createdAt).getTime()) /
                        60000
                    )}
                    m
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400 mb-4">{incident.description}</p>
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-3">
                Timeline
              </div>
              <div className="relative pl-4">
                <div className="absolute left-0 top-0 bottom-0 w-px bg-gray-800" />
                {incident.timeline.map((event, i) => (
                  <div key={i} className="relative mb-3 last:mb-0">
                    <div className="absolute -left-[17px] top-1.5 w-2 h-2 rounded-full bg-gray-600 border-2 border-gray-900" />
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(event.timestamp)}
                      </span>
                      <span className="text-xs font-medium text-blue-400">[{event.actor}]</span>
                      <span className="text-xs text-gray-300">{event.action}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
