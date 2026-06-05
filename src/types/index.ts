export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type ReportStatus = "generating" | "ready" | "failed";
export type ReportType =
  | "full"
  | "security"
  | "threat"
  | "vulnerability"
  | "compliance"
  | "incident";

export interface Threat {
  id: string;
  name: string;
  severity: Severity;
  category: string;
  source: string;
  timestamp: string;
  status: "active" | "mitigated" | "investigating";
  description: string;
  affectedAssets: string[];
}

export interface Vulnerability {
  id: string;
  cveId?: string;
  title: string;
  severity: Severity;
  cvssScore: number;
  asset: string;
  category: string;
  discoveredAt: string;
  status: "open" | "patched" | "accepted" | "in_progress";
  description: string;
  remediation: string;
}

export interface ComplianceControl {
  id: string;
  framework: string;
  control: string;
  title: string;
  status: "compliant" | "non_compliant" | "partial" | "not_applicable";
  evidence: string;
  lastChecked: string;
}

export interface Incident {
  id: string;
  title: string;
  severity: Severity;
  status: "open" | "investigating" | "resolved" | "closed";
  createdAt: string;
  resolvedAt?: string;
  assignee: string;
  category: string;
  description: string;
  timeline: IncidentEvent[];
}

export interface IncidentEvent {
  timestamp: string;
  action: string;
  actor: string;
}

export interface SecurityMetrics {
  totalThreats: number;
  criticalThreats: number;
  activeIncidents: number;
  resolvedIncidents: number;
  openVulnerabilities: number;
  patchedVulnerabilities: number;
  complianceScore: number;
  riskScore: number;
  meanTimeToDetect: number;
  meanTimeToRespond: number;
}

export interface TrendDataPoint {
  date: string;
  threats: number;
  incidents: number;
  vulnerabilities: number;
}

export interface Report {
  id: string;
  type: ReportType;
  title: string;
  generatedAt: string;
  period: { start: string; end: string };
  metrics: SecurityMetrics;
  threats: Threat[];
  vulnerabilities: Vulnerability[];
  compliance: ComplianceControl[];
  incidents: Incident[];
  trendData: TrendDataPoint[];
  executiveSummary: string;
  recommendations: string[];
}
