export type UserRole =
  | 'PLATFORM_ADMIN'
  | 'AGENCY_ADMIN'
  | 'SALES_MANAGER'
  | 'REAL_ESTATE_AGENT';

export type AppRoute =
  | 'landing'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'dashboard'
  | 'leads'
  | 'lead-details'
  | 'chatbot'
  | 'assignments'
  | 'followups'
  | 'agents'
  | 'reports'
  | 'settings'
  | 'platform-dashboard'
  | 'platform-agencies'
  | 'platform-users'
  | 'platform-analytics'
  | 'platform-ai-monitoring'
  | 'platform-integrations'
  | 'platform-activity-logs'
  | 'platform-support'
  | 'platform-notifications'
  | 'platform-profile'
  | 'platform-system-health';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agencyId: string;
  agencyName: string;
  initials: string;
}

export type LeadStatus =
  | 'NEW'
  | 'QUALIFIED'
  | 'CONTACTED'
  | 'VIEWING_SCHEDULED'
  | 'NEGOTIATION'
  | 'WON'
  | 'LOST'
  | 'ARCHIVED';

export type LeadPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type AiQualificationStatus = 'QUALIFIED' | 'UNQUALIFIED' | 'NEEDS_REVIEW';

export interface LeadScoreBreakdown {
  budget: number;
  timeline: number;
  intent: number;
  readiness: number;
  profile: number;
}

export interface LeadNote {
  id: string;
  author: string;
  role: string;
  content: string;
  createdAt: string;
}

export interface LeadActivity {
  id: string;
  category: 'AI' | 'ASSIGNMENT' | 'AGENT';
  title: string;
  description: string;
  actor: string;
  timestamp: string;
}

export interface ChatBubble {
  id: string;
  sender: 'USER' | 'AI' | 'AGENT';
  text: string;
  timestamp: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  nationality: string;
  language: string;
  inquiryType: string;
  propertyType: string;
  area: string;
  budget: string;
  budgetAed: number;
  bedrooms: string;
  timeline: string;
  paymentType: string;
  source: string;
  priority: LeadPriority;
  status: LeadStatus;
  score: number;
  aiStatus: AiQualificationStatus;
  aiSummary: string;
  overrideReason?: string;
  scoreBreakdown: LeadScoreBreakdown;
  agentId: string;
  agentName: string;
  createdAt: string;
  updatedAt: string;
  notes: LeadNote[];
  activities: LeadActivity[];
  conversation: ChatBubble[];
}

export type FollowUpType = 'CALL' | 'VIEWING' | 'WHATSAPP' | 'EMAIL' | 'MEETING';
export type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'OVERDUE' | 'CANCELLED';

export interface FollowUp {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  leadArea: string;
  agentId: string;
  agentName: string;
  type: FollowUpType;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  status: FollowUpStatus;
  priority: LeadPriority;
  notes: string;
  outcome?: string;
  completedAt?: string;
}

export type AgentStatus = 'ACTIVE' | 'BUSY' | 'AWAY' | 'INACTIVE';

export interface Agent {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'AGENCY_ADMIN' | 'SALES_MANAGER' | 'REAL_ESTATE_AGENT';
  team: string;
  specialties: string[];
  areas: string[];
  maxLeads: number;
  activeLeads: number;
  conversionRate: number;
  avgResponseTime: string;
  status: AgentStatus;
  joinedAt: string;
  reraNumber: string;
}

export interface ExtractedLeadInfo {
  intent: string;
  propertyType: string;
  location: string;
  budget: string;
  bedrooms: string;
  timeline: string;
  paymentType: string;
}

export interface ChatbotConversation {
  id: string;
  visitorName: string;
  phone: string;
  email: string;
  channel: 'Web Widget' | 'WhatsApp' | 'Property Finder' | 'Bayut';
  status: 'ACTIVE' | 'AI_QUALIFYING' | 'HANDOFF_REQUESTED' | 'CONVERTED';
  score: number;
  consentGiven: boolean;
  leadSubmitted: boolean;
  createdLeadId?: string;
  lastMessageAt: string;
  messages: ChatBubble[];
  extracted: ExtractedLeadInfo;
}

export interface AssignmentRecord {
  id: string;
  leadId: string;
  leadName: string;
  fromAgent: string;
  toAgent: string;
  assignedBy: string;
  method: 'MANUAL' | 'AUTO_RULE' | 'REASSIGN';
  reason: string;
  timestamp: string;
}

export interface AgencySettingsState {
  general: {
    agencyName: string;
    reraOrn: string;
    primaryTimezone: string;
    currency: string;
    language: string;
  };
  profile: {
    website: string;
    officeAddress: string;
    supportEmail: string;
    supportPhone: string;
  };
  team: {
    defaultCapacity: number;
    allowAgentReassign: boolean;
    requireReraId: boolean;
  };
  leads: {
    autoDuplicateCheck: boolean;
    defaultPipelineStage: LeadStatus;
    staleLeadHours: number;
  };
  chatbot: {
    enabled: boolean;
    botName: string;
    greetingMessage: string;
    pdplConsentRequired: boolean;
    autoHandoffScore: number;
    supportedLanguages: string[];
  };
  qualification: {
    autoQualifyThreshold: number;
    weightBudget: number;
    weightTimeline: number;
    weightIntent: number;
    weightReadiness: number;
    weightProfile: number;
  };
  assignment: {
    mode: 'ROUND_ROBIN' | 'LOCATION_SPECIALTY' | 'WORKLOAD_BALANCED';
    maxActivePerAgent: number;
    slaEscalationMinutes: number;
    autoAssignNewLeads: boolean;
  };
  notifications: {
    instantWhatsappHandoff: boolean;
    overdueFollowupEmail: boolean;
    dailySummaryTime: string;
    escalationWebhook: boolean;
  };
  integrations: {
    propertyFinderConnected: boolean;
    bayutConnected: boolean;
    dubizzleConnected: boolean;
    whatsappBusinessConnected: boolean;
    hubspotSync: boolean;
  };
  security: {
    enforceMfa: boolean;
    sessionTimeoutMinutes: number;
    ipAllowlistEnabled: boolean;
    auditRetentionDays: number;
  };
}

export interface PlatformAgency {
  id: string;
  name: string;
  plan: 'Enterprise' | 'Growth' | 'Starter';
  city: string;
  reraOrn: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL';
  agentsCount: number;
  leadsCount: number;
  aiChatsMonth: number;
  mrrAed: number;
  adminEmail: string;
  createdAt: string;
  suspensionReason?: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agencyId: string;
  agencyName: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  lastLogin: string;
  mfaEnabled: boolean;
  statusReason?: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  category: 'SECURITY' | 'AGENCY' | 'USER' | 'AI' | 'SYSTEM';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  timestamp: string;
  details: string;
}

export interface HealthService {
  id: string;
  name: string;
  status: 'OPERATIONAL' | 'DEGRADED' | 'DOWN';
  latencyMs: number;
  uptime: string;
  lastChecked: string;
}

export interface PlatformAlert {
  id: string;
  title: string;
  severity: 'WARNING' | 'CRITICAL' | 'INFO';
  source: string;
  timestamp: string;
  acknowledged: boolean;
}
