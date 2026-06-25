export type LeadTier = 'HOT' | 'WARM' | 'COLD';

export type LeadStage =
  | 'PROSPECT'
  | 'CONTACTED'
  | 'ENGAGED'
  | 'QUALIFIED'
  | 'DEMO_BOOKED'
  | 'CUSTOMER'
  | 'LOST';

export type MessageStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'SENT'
  | 'OPENED'
  | 'CLICKED'
  | 'REPLIED'
  | 'BOUNCED'
  | 'FAILED';

export type ContactedStatus =
  | 'PENDING'
  | 'SCHEDULED'
  | 'SENT'
  | 'REPLIED'
  | 'OPTED_OUT'
  | 'BOUNCED'
  | 'COMPLETED'
  | 'SKIPPED';

export type ReplyIntent =
  | 'INTERESTED'
  | 'NEED_MORE_INFO'
  | 'NOT_NOW'
  | 'WRONG_PERSON'
  | 'NOT_INTERESTED'
  | 'OPT_OUT';

export interface ICPConfig {
  id?: string;
  name: string;
  industries: string[];
  locations: string[];
  roles: string[];
  employeeMin?: number;
  employeeMax?: number;
  keywords: string[];
  technologies: string[];
  hiringSignals: boolean;
  growthSignals: boolean;
  isActive: boolean;
}

export interface DiscoveredCompany {
  name: string;
  website?: string;
  domain?: string;
  industry?: string;
  location?: string;
  city?: string;
  state?: string;
  country?: string;
  employeeCount?: number;
  phone?: string;
  email?: string;
  linkedin?: string;
  description?: string;
  source: string;
  apolloId?: string;
  rawData?: Record<string, unknown>;
}

export interface EnrichedContact {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  position?: string;
  seniority?: string;
  email?: string;
  emailConfidence?: number;
  phone?: string;
  linkedin?: string;
  apolloId?: string;
  source: string;
}

export interface WebsiteData {
  services: string[];
  teamSizeHint?: string;
  activeProjects: string[];
  locations: string[];
  painPoints: string[];
  technologiesUsed: string[];
  hiringActivity: boolean;
  hiringRoles: string[];
  recentNews: string[];
  summary: string;
  rawContent?: string;
}

export interface LeadScore {
  total: number;
  tier: LeadTier;
  icpMatchScore: number;
  contactScore: number;
  growthScore: number;
  techScore: number;
  websiteScore: number;
  engagementScore: number;
  notes: string;
}

export interface OutreachSequence {
  step: number;
  dayOffset: number;
  channel: 'email' | 'linkedin';
  subject?: string;
  body: string;
}

export interface CampaignStep {
  step: number;
  dayOffset: number;
  channel: 'email' | 'linkedin';
  templateKey: string;
}

export interface PersonalizedMessages {
  email1: { subject: string; body: string };
  email2: { subject: string; body: string };
  email3: { subject: string; body: string };
  linkedinMessage: string;
  followUpSequence: Array<{ subject: string; body: string }>;
}

export interface ReplyClassification {
  intent: ReplyIntent;
  confidence: number;
  suggestedResponse: string;
  requiresHuman: boolean;
}

export interface DashboardStats {
  leadsDiscovered: number;
  leadsEnriched: number;
  leadsScored: number;
  outreachSent: number;
  openRate: number;
  replyRate: number;
  bookedMeetings: number;
  conversionRate: number;
  hotLeads: number;
  warmLeads: number;
  coldLeads: number;
  stageBreakdown: Record<LeadStage, number>;
  recentActivity: RecentActivity[];
}

export interface RecentActivity {
  id: string;
  type: 'discovered' | 'enriched' | 'scored' | 'contacted' | 'replied' | 'booked';
  description: string;
  timestamp: Date;
}

export interface PipelineRunResult {
  runId: string;
  discovered: number;
  enriched: number;
  scored: number;
  contacted: number;
  errors: string[];
  duration: number;
}

export interface ApolloSearchParams {
  person_titles?: string[];
  organization_industry_tag_ids?: string[];
  organization_num_employees_ranges?: string[];
  person_locations?: string[];
  q_organization_keyword_tags?: string[];
  page?: number;
  per_page?: number;
}
