import type {
  AgencySettingsState,
  Agent,
  AssignmentRecord,
  AuditLogEntry,
  AuthUser,
  ChatbotConversation,
  FollowUp,
  HealthService,
  Lead,
  PlatformAgency,
  PlatformAlert,
  PlatformUser,
  UserRole,
} from '../types';

const DB_STORAGE_KEY = 'omraya_prototype_db_v1';
const SESSION_STORAGE_KEY = 'omraya_prototype_session_v1';

interface StoredBrowserUser extends AuthUser {
  password?: string;
}

interface BrowserPrototypeDb {
  users: StoredBrowserUser[];
  agents: Agent[];
  leads: Lead[];
  followUps: FollowUp[];
  conversations: ChatbotConversation[];
  assignments: AssignmentRecord[];
  agencySettings: AgencySettingsState;
  platformAgencies: PlatformAgency[];
  platformUsers: PlatformUser[];
  auditLogs: AuditLogEntry[];
  healthServices: HealthService[];
  platformAlerts: PlatformAlert[];
}

export interface StoredSession {
  token: string;
  user: AuthUser;
}

function makeInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function createSeedDb(): BrowserPrototypeDb {
  return {
    users: [
      {
        id: 'usr-admin-01',
        name: 'Tariq Al Mansoori',
        email: 'tariq@omrayaprime.ae',
        role: 'AGENCY_ADMIN',
        agencyId: 'ag-01',
        agencyName: 'OMRAYA Prime Properties',
        initials: 'TM',
      },
      {
        id: 'usr-mgr-01',
        name: 'Layla Al Mansoori',
        email: 'layla@omrayaprime.ae',
        role: 'SALES_MANAGER',
        agencyId: 'ag-01',
        agencyName: 'OMRAYA Prime Properties',
        initials: 'LM',
      },
      {
        id: 'usr-agt-01',
        name: 'Ahmed Khan',
        email: 'ahmed@omrayaprime.ae',
        role: 'REAL_ESTATE_AGENT',
        agencyId: 'ag-01',
        agencyName: 'OMRAYA Prime Properties',
        initials: 'AK',
      },
      {
        id: 'usr-plat-01',
        name: 'Zayed Al Nahyan',
        email: 'zayed.platform@omraya.ai',
        role: 'PLATFORM_ADMIN',
        agencyId: 'platform',
        agencyName: 'OMRAYA Global Operations',
        initials: 'ZN',
      },
    ],
    agents: [
      {
        id: 'ag-user-1',
        name: 'Layla Al Mansoori',
        email: 'layla@omrayaprime.ae',
        phone: '+971 50 442 8810',
        role: 'SALES_MANAGER',
        team: 'Luxury Waterfront',
        specialties: ['Penthouse', 'Villa', 'Waterfront'],
        areas: ['Palm Jumeirah', 'Dubai Marina', 'Emaar Beachfront'],
        maxLeads: 15,
        activeLeads: 11,
        conversionRate: 31.4,
        avgResponseTime: '4m 10s',
        status: 'ACTIVE',
        joinedAt: '2024-03-14',
        reraNumber: 'BRN-48210',
      },
      {
        id: 'ag-user-2',
        name: 'Ahmed Khan',
        email: 'ahmed@omrayaprime.ae',
        phone: '+971 52 910 3341',
        role: 'REAL_ESTATE_AGENT',
        team: 'Downtown & DIFC',
        specialties: ['Apartment', 'Off-Plan', 'Investment'],
        areas: ['Downtown Dubai', 'Business Bay', 'DIFC'],
        maxLeads: 14,
        activeLeads: 12,
        conversionRate: 26.8,
        avgResponseTime: '6m 05s',
        status: 'ACTIVE',
        joinedAt: '2024-06-02',
        reraNumber: 'BRN-51904',
      },
      {
        id: 'ag-user-3',
        name: 'Elena Rostova',
        email: 'elena@omrayaprime.ae',
        phone: '+971 58 671 2093',
        role: 'REAL_ESTATE_AGENT',
        team: 'Luxury Waterfront',
        specialties: ['Villa', 'Townhouse', 'Luxury Resale'],
        areas: ['Dubai Hills Estate', 'Palm Jumeirah', 'Arabian Ranches'],
        maxLeads: 14,
        activeLeads: 8,
        conversionRate: 29.2,
        avgResponseTime: '3m 45s',
        status: 'ACTIVE',
        joinedAt: '2024-09-19',
        reraNumber: 'BRN-54112',
      },
      {
        id: 'ag-user-4',
        name: 'Omar Farooq',
        email: 'omar@omrayaprime.ae',
        phone: '+971 55 318 7702',
        role: 'REAL_ESTATE_AGENT',
        team: 'Creek & Emerging',
        specialties: ['Apartment', 'Townhouse', 'First-Time Buyer'],
        areas: ['Dubai Creek Harbour', 'JVC', 'Meydan'],
        maxLeads: 14,
        activeLeads: 14,
        conversionRate: 22.1,
        avgResponseTime: '8m 15s',
        status: 'BUSY',
        joinedAt: '2025-01-11',
        reraNumber: 'BRN-57338',
      },
      {
        id: 'ag-user-5',
        name: 'Sophia Chen',
        email: 'sophia@omrayaprime.ae',
        phone: '+971 50 779 1104',
        role: 'REAL_ESTATE_AGENT',
        team: 'Downtown & DIFC',
        specialties: ['Off-Plan', 'Commercial', 'Bulk Portfolio'],
        areas: ['Downtown Dubai', 'Palm Jumeirah', 'Dubai Marina'],
        maxLeads: 14,
        activeLeads: 6,
        conversionRate: 27.5,
        avgResponseTime: '5m 12s',
        status: 'AWAY',
        joinedAt: '2025-04-20',
        reraNumber: 'BRN-60045',
      },
    ],
    leads: [
      {
        id: 'LD-9401',
        name: 'Nadia Mansour',
        email: 'nadia.mansour@alhabtoor-invest.ae',
        phone: '+971 50 884 1920',
        nationality: 'UAE',
        language: 'English / Arabic',
        inquiryType: 'Buy',
        propertyType: 'Penthouse',
        area: 'Palm Jumeirah',
        budget: 'AED 14.5M',
        budgetAed: 14500000,
        bedrooms: '4 BR',
        timeline: 'Immediate (0-30 Days)',
        paymentType: 'Cash Buyer',
        source: 'Property Finder',
        priority: 'HIGH',
        status: 'VIEWING_SCHEDULED',
        score: 94,
        aiStatus: 'QUALIFIED',
        aiSummary:
          'Cash buyer relocating from London seeking a turnkey 4BR penthouse on Palm Jumeirah crescent with full sea view. Pre-verified liquidity and immediate private viewing requested.',
        scoreBreakdown: { budget: 24, timeline: 20, intent: 19, readiness: 16, profile: 15 },
        agentId: 'ag-user-1',
        agentName: 'Layla Al Mansoori',
        createdAt: '2026-12-10T09:15:00Z',
        updatedAt: '2026-12-12T16:40:00Z',
        notes: [
          {
            id: 'note-1',
            author: 'Layla Al Mansoori',
            role: 'Sales Manager',
            content: 'Confirmed viewing at Como Residences Sky Collection on Dec 14 at 11:00 GST.',
            createdAt: '2026-12-12 14:20',
          },
        ],
        activities: [
          {
            id: 'act-1',
            category: 'AI',
            title: 'AI Qualification Completed (94/100)',
            description: 'Verified cash readiness, Palm Jumeirah crescent preference, and 30-day closing target.',
            actor: 'OMRAYA AI Engine',
            timestamp: '2026-12-10 09:15',
          },
          {
            id: 'act-2',
            category: 'ASSIGNMENT',
            title: 'Assigned to Layla Al Mansoori',
            description: 'Matched via Luxury Waterfront specialty rule (score >= 85).',
            actor: 'Auto-Routing Rule',
            timestamp: '2026-12-10 09:16',
          },
          {
            id: 'act-3',
            category: 'AGENT',
            title: 'Private Viewing Scheduled',
            description: 'Booked Palm Jumeirah penthouse tour with developer concierge.',
            actor: 'Layla Al Mansoori',
            timestamp: '2026-12-12 14:20',
          },
        ],
        conversation: [
          {
            id: 'msg-1',
            sender: 'USER',
            text: 'Hi, I am looking for a 4 bedroom penthouse on Palm Jumeirah ready to move or Q1 handover, budget up to AED 15M.',
            timestamp: '09:12',
          },
          {
            id: 'msg-2',
            sender: 'AI',
            text: 'Welcome to OMRAYA Prime Properties! We have two off-market Palm Jumeirah penthouses matching AED 14M–15M. Will this purchase be cash or mortgage financed?',
            timestamp: '09:12',
          },
          {
            id: 'msg-3',
            sender: 'USER',
            text: 'All cash. Looking to view this week when I land in Dubai.',
            timestamp: '09:14',
          },
        ],
      },
      {
        id: 'LD-9402',
        name: 'Marcus Vance',
        email: 'm.vance@vancecapital.co.uk',
        phone: '+44 7700 900412',
        nationality: 'United Kingdom',
        language: 'English',
        inquiryType: 'Buy (Investment)',
        propertyType: 'Apartment',
        area: 'Downtown Dubai',
        budget: 'AED 4.2M',
        budgetAed: 4200000,
        bedrooms: '2 BR',
        timeline: '1-3 Months',
        paymentType: 'Mortgage Pre-Approved',
        source: 'Bayut',
        priority: 'HIGH',
        status: 'QUALIFIED',
        score: 88,
        aiStatus: 'QUALIFIED',
        aiSummary:
          'UK investor seeking high-yield 2BR Burj Khalifa view apartment in Downtown Dubai. Mortgage pre-approval letter obtained via Emirates NBD.',
        scoreBreakdown: { budget: 22, timeline: 18, intent: 18, readiness: 15, profile: 15 },
        agentId: 'ag-user-2',
        agentName: 'Ahmed Khan',
        createdAt: '2026-12-11T11:30:00Z',
        updatedAt: '2026-12-12T10:15:00Z',
        notes: [],
        activities: [
          {
            id: 'act-201',
            category: 'AI',
            title: 'AI Qualification Completed (88/100)',
            description: 'Extracted Downtown Dubai 2BR investment brief and pre-approved mortgage status.',
            actor: 'OMRAYA AI Engine',
            timestamp: '2026-12-11 11:30',
          },
        ],
        conversation: [
          {
            id: 'msg-201',
            sender: 'USER',
            text: 'Interested in 2BR Downtown residences near Opera District with 7%+ net ROI.',
            timestamp: '11:28',
          },
          {
            id: 'msg-202',
            sender: 'AI',
            text: 'Great choice! Our Downtown desk has 3 units in Grande & Forte. Have you already arranged mortgage pre-approval or cash transfer?',
            timestamp: '11:28',
          },
        ],
      },
      {
        id: 'LD-9403',
        name: 'Hassan Al Suwaidi',
        email: 'hassan.s@emiratesgroup.ae',
        phone: '+971 56 239 4410',
        nationality: 'UAE',
        language: 'Arabic',
        inquiryType: 'Buy',
        propertyType: 'Villa',
        area: 'Dubai Hills Estate',
        budget: 'AED 11.8M',
        budgetAed: 11800000,
        bedrooms: '5 BR',
        timeline: 'Immediate (0-30 Days)',
        paymentType: 'Cash Buyer',
        source: 'WhatsApp',
        priority: 'HIGH',
        status: 'NEGOTIATION',
        score: 91,
        aiStatus: 'QUALIFIED',
        aiSummary:
          'End-user family buyer upgrading to a 5BR golf-course villa in Dubai Hills Fairways. Negotiating Form F deposit terms.',
        scoreBreakdown: { budget: 23, timeline: 20, intent: 18, readiness: 16, profile: 14 },
        agentId: 'ag-user-3',
        agentName: 'Elena Rostova',
        createdAt: '2026-12-09T08:40:00Z',
        updatedAt: '2026-12-12T18:05:00Z',
        notes: [],
        activities: [
          {
            id: 'act-301',
            category: 'AGENT',
            title: 'Offer Letter Submitted',
            description: 'Submitted AED 11.5M formal offer on Fairways Vistas unit.',
            actor: 'Elena Rostova',
            timestamp: '2026-12-12 18:05',
          },
        ],
        conversation: [],
      },
      {
        id: 'LD-9404',
        name: 'Chloe Laurent',
        email: 'chloe.laurent@atelier-paris.fr',
        phone: '+33 6 14 88 92 10',
        nationality: 'France',
        language: 'English / French',
        inquiryType: 'Buy (Off-Plan)',
        propertyType: 'Apartment',
        area: 'Dubai Marina',
        budget: 'AED 2.9M',
        budgetAed: 2900000,
        bedrooms: '2 BR',
        timeline: '3-6 Months',
        paymentType: 'Developer Payment Plan',
        source: 'Website AI Chat',
        priority: 'MEDIUM',
        status: 'CONTACTED',
        score: 76,
        aiStatus: 'QUALIFIED',
        aiSummary:
          'Golden Visa investor seeking off-plan waterfront 2BR in Dubai Marina above AED 2M threshold with 60/40 post-handover plan.',
        scoreBreakdown: { budget: 18, timeline: 14, intent: 16, readiness: 14, profile: 14 },
        agentId: 'ag-user-2',
        agentName: 'Ahmed Khan',
        createdAt: '2026-12-11T15:10:00Z',
        updatedAt: '2026-12-12T12:20:00Z',
        notes: [],
        activities: [],
        conversation: [],
      },
      {
        id: 'LD-9405',
        name: 'Vikram Oberoi',
        email: 'vikram@oberoiventures.in',
        phone: '+971 50 612 9088',
        nationality: 'India',
        language: 'English',
        inquiryType: 'Buy',
        propertyType: 'Townhouse',
        area: 'Arabian Ranches',
        budget: 'AED 3.8M',
        budgetAed: 3800000,
        bedrooms: '3 BR',
        timeline: '1-3 Months',
        paymentType: 'Mortgage',
        source: 'Dubizzle',
        priority: 'MEDIUM',
        status: 'NEW',
        score: 68,
        aiStatus: 'NEEDS_REVIEW',
        aiSummary:
          'Family buyer interested in 3BR townhouse in Arabian Ranches III. Mortgage eligibility document pending verification.',
        scoreBreakdown: { budget: 16, timeline: 14, intent: 14, readiness: 12, profile: 12 },
        agentId: '',
        agentName: 'Unassigned',
        createdAt: '2026-12-13T07:20:00Z',
        updatedAt: '2026-12-13T07:20:00Z',
        notes: [],
        activities: [
          {
            id: 'act-501',
            category: 'AI',
            title: 'Flagged for Manager Review',
            description: 'Mortgage down-payment ratio unclear; queued in Assignment Queue.',
            actor: 'OMRAYA AI Engine',
            timestamp: '2026-12-13 07:20',
          },
        ],
        conversation: [],
      },
      {
        id: 'LD-9406',
        name: 'Dmitry Volkov',
        email: 'd.volkov@volkovassets.com',
        phone: '+971 58 994 1205',
        nationality: 'Russia',
        language: 'English / Russian',
        inquiryType: 'Buy',
        propertyType: 'Penthouse',
        area: 'Emaar Beachfront',
        budget: 'AED 9.5M',
        budgetAed: 9500000,
        bedrooms: '3 BR',
        timeline: 'Immediate (0-30 Days)',
        paymentType: 'Cash Buyer',
        source: 'Property Finder',
        priority: 'HIGH',
        status: 'NEW',
        score: 89,
        aiStatus: 'QUALIFIED',
        aiSummary:
          'High-intent beachfront buyer looking for corner 3BR sky residence at Emaar Beachfront with private marina berth access.',
        scoreBreakdown: { budget: 23, timeline: 19, intent: 18, readiness: 15, profile: 14 },
        agentId: '',
        agentName: 'Unassigned',
        createdAt: '2026-12-13T08:05:00Z',
        updatedAt: '2026-12-13T08:05:00Z',
        notes: [],
        activities: [],
        conversation: [],
      },
      {
        id: 'LD-9407',
        name: 'Sarah Jenkins',
        email: 'sarah.j@meridianhealth.ae',
        phone: '+971 52 440 7811',
        nationality: 'Australia',
        language: 'English',
        inquiryType: 'Rent',
        propertyType: 'Apartment',
        area: 'Business Bay',
        budget: 'AED 165K/yr',
        budgetAed: 165000,
        bedrooms: '2 BR',
        timeline: 'Immediate (0-30 Days)',
        paymentType: '2 Cheques',
        source: 'Bayut',
        priority: 'LOW',
        status: 'WON',
        score: 81,
        aiStatus: 'QUALIFIED',
        aiSummary: 'Corporate executive leasing 2BR canal-view residence in Business Bay. Ejari completed.',
        scoreBreakdown: { budget: 19, timeline: 18, intent: 16, readiness: 15, profile: 13 },
        agentId: 'ag-user-4',
        agentName: 'Omar Farooq',
        createdAt: '2026-12-03T13:10:00Z',
        updatedAt: '2026-12-11T17:00:00Z',
        notes: [],
        activities: [],
        conversation: [],
      },
      {
        id: 'LD-9408',
        name: 'Khalid Bin Zayed',
        email: 'khalid@kbzholdings.ae',
        phone: '+971 50 118 5520',
        nationality: 'UAE',
        language: 'Arabic / English',
        inquiryType: 'Buy (Off-Plan)',
        propertyType: 'Villa',
        area: 'Dubai Creek Harbour',
        budget: 'AED 6.4M',
        budgetAed: 6400000,
        bedrooms: '4 BR',
        timeline: '1-3 Months',
        paymentType: 'Cash Buyer',
        source: 'Website AI Chat',
        priority: 'MEDIUM',
        status: 'QUALIFIED',
        score: 83,
        aiStatus: 'QUALIFIED',
        aiSummary: 'Portfolio buyer evaluating Creek Harbour waterfront villas prior to next Emaar release.',
        scoreBreakdown: { budget: 20, timeline: 17, intent: 17, readiness: 15, profile: 14 },
        agentId: 'ag-user-4',
        agentName: 'Omar Farooq',
        createdAt: '2026-12-12T10:45:00Z',
        updatedAt: '2026-12-12T15:30:00Z',
        notes: [],
        activities: [],
        conversation: [],
      },
      {
        id: 'LD-9409',
        name: 'Liam O’Connor',
        email: 'liam@oconnorwealth.ie',
        phone: '+353 87 224 9182',
        nationality: 'Ireland',
        language: 'English',
        inquiryType: 'Buy',
        propertyType: 'Apartment',
        area: 'JVC',
        budget: 'AED 950K',
        budgetAed: 950000,
        bedrooms: '1 BR',
        timeline: '6+ Months',
        paymentType: 'Undecided',
        source: 'Dubizzle',
        priority: 'LOW',
        status: 'LOST',
        score: 42,
        aiStatus: 'UNQUALIFIED',
        aiSummary: 'Early-stage browser comparing yields; paused purchase plans until Q3 2027.',
        scoreBreakdown: { budget: 10, timeline: 6, intent: 9, readiness: 8, profile: 9 },
        agentId: 'ag-user-5',
        agentName: 'Sophia Chen',
        createdAt: '2026-12-01T14:20:00Z',
        updatedAt: '2026-12-08T09:10:00Z',
        notes: [],
        activities: [],
        conversation: [],
      },
    ],
    followUps: [
      {
        id: 'FU-301',
        leadId: 'LD-9401',
        leadName: 'Nadia Mansour',
        leadPhone: '+971 50 884 1920',
        leadArea: 'Palm Jumeirah',
        agentId: 'ag-user-1',
        agentName: 'Layla Al Mansoori',
        type: 'VIEWING',
        dueDate: '2026-12-14',
        dueTime: '11:00',
        status: 'PENDING',
        priority: 'HIGH',
        notes: 'Private Sky Collection penthouse tour at Como Residences.',
      },
      {
        id: 'FU-302',
        leadId: 'LD-9402',
        leadName: 'Marcus Vance',
        leadPhone: '+44 7700 900412',
        leadArea: 'Downtown Dubai',
        agentId: 'ag-user-2',
        agentName: 'Ahmed Khan',
        type: 'CALL',
        dueDate: '2026-12-13',
        dueTime: '14:30',
        status: 'PENDING',
        priority: 'HIGH',
        notes: 'Walk through Opera District net ROI projection sheet.',
      },
      {
        id: 'FU-303',
        leadId: 'LD-9403',
        leadName: 'Hassan Al Suwaidi',
        leadPhone: '+971 56 239 4410',
        leadArea: 'Dubai Hills Estate',
        agentId: 'ag-user-3',
        agentName: 'Elena Rostova',
        type: 'MEETING',
        dueDate: '2026-12-12',
        dueTime: '16:00',
        status: 'OVERDUE',
        priority: 'HIGH',
        notes: 'Finalize Form F deposit cheque schedule with seller.',
      },
      {
        id: 'FU-304',
        leadId: 'LD-9404',
        leadName: 'Chloe Laurent',
        leadPhone: '+33 6 14 88 92 10',
        leadArea: 'Dubai Marina',
        agentId: 'ag-user-2',
        agentName: 'Ahmed Khan',
        type: 'WHATSAPP',
        dueDate: '2026-12-15',
        dueTime: '10:00',
        status: 'PENDING',
        priority: 'MEDIUM',
        notes: 'Share Marina off-plan payment schedule PDF & Golden Visa eligibility FAQ.',
      },
      {
        id: 'FU-305',
        leadId: 'LD-9408',
        leadName: 'Khalid Bin Zayed',
        leadPhone: '+971 50 118 5520',
        leadArea: 'Dubai Creek Harbour',
        agentId: 'ag-user-4',
        agentName: 'Omar Farooq',
        type: 'EMAIL',
        dueDate: '2026-12-11',
        dueTime: '09:30',
        status: 'COMPLETED',
        priority: 'MEDIUM',
        notes: 'Sent Creek Harbour phase 3 launch floorplans.',
        outcome: 'Confirmed interest in 4BR corner plot; requested viewing next week.',
        completedAt: '2026-12-11 10:05',
      },
    ],
    conversations: [
      {
        id: 'chat-1',
        visitorName: 'Amira Al Falasi',
        phone: '+971 50 712 4409',
        email: 'amira.f@crescentgroup.ae',
        channel: 'WhatsApp',
        status: 'AI_QUALIFYING',
        score: 86,
        consentGiven: true,
        leadSubmitted: false,
        lastMessageAt: '2m ago',
        extracted: {
          intent: 'Buy (End-User)',
          propertyType: 'Villa',
          location: 'Palm Jumeirah',
          budget: 'AED 18M - 22M',
          bedrooms: '5 BR',
          timeline: 'Immediate (0-30 Days)',
          paymentType: 'Cash Buyer',
        },
        messages: [
          {
            id: 'cm-1',
            sender: 'USER',
            text: 'Hello, I am looking for a 5 bedroom beachfront villa on Palm Jumeirah Frond M or N.',
            timestamp: '10:14',
          },
          {
            id: 'cm-2',
            sender: 'AI',
            text: 'Marhaba Amira! I can help shortlist renovated beachfront villas on Fronds M & N. Are you targeting move-in ready options around AED 18M–22M with cash or mortgage financing?',
            timestamp: '10:14',
          },
          {
            id: 'cm-3',
            sender: 'USER',
            text: 'Cash purchase, ideally renovated modern layout, ready within 30 days.',
            timestamp: '10:16',
          },
        ],
      },
      {
        id: 'chat-2',
        visitorName: 'Julian Sterling',
        phone: '+44 7911 820194',
        email: 'j.sterling@sterlinglaw.uk',
        channel: 'Web Widget',
        status: 'HANDOFF_REQUESTED',
        score: 79,
        consentGiven: true,
        leadSubmitted: false,
        lastMessageAt: '14m ago',
        extracted: {
          intent: 'Buy (Golden Visa)',
          propertyType: 'Apartment',
          location: 'Dubai Marina',
          budget: 'AED 2.5M - 3.2M',
          bedrooms: '2 BR',
          timeline: '1-3 Months',
          paymentType: 'Cash / Transfer',
        },
        messages: [
          {
            id: 'cm-201',
            sender: 'USER',
            text: 'Can you connect me with a senior specialist for Dubai Marina sea-view 2BR units qualifying for Golden Visa?',
            timestamp: '10:02',
          },
          {
            id: 'cm-202',
            sender: 'AI',
            text: 'Certainly Julian! Properties above AED 2M qualify for the 10-year UAE Golden Visa. I have prepared your brief for our Marina senior advisor.',
            timestamp: '10:02',
          },
        ],
      },
      {
        id: 'chat-3',
        visitorName: 'Rami Khoury',
        phone: '+971 55 901 3380',
        email: 'rami@khourycapital.ae',
        channel: 'Property Finder',
        status: 'ACTIVE',
        score: 64,
        consentGiven: false,
        leadSubmitted: false,
        lastMessageAt: '28m ago',
        extracted: {
          intent: 'Investment',
          propertyType: 'Apartment',
          location: 'Business Bay',
          budget: 'AED 1.8M',
          bedrooms: '1 BR',
          timeline: '1-3 Months',
          paymentType: 'Pending',
        },
        messages: [
          {
            id: 'cm-301',
            sender: 'USER',
            text: 'What is the service charge per sq ft in Business Bay Peninsula towers?',
            timestamp: '09:45',
          },
          {
            id: 'cm-302',
            sender: 'AI',
            text: 'Peninsula towers average AED 18–21 per sq ft annually. Are you evaluating a 1BR or 2BR investment unit?',
            timestamp: '09:45',
          },
        ],
      },
    ],
    assignments: [
      {
        id: 'ASN-101',
        leadId: 'LD-9401',
        leadName: 'Nadia Mansour',
        fromAgent: 'Unassigned',
        toAgent: 'Layla Al Mansoori',
        assignedBy: 'Auto-Routing Engine',
        method: 'AUTO_RULE',
        reason: 'Matched Luxury Waterfront specialty & Palm Jumeirah territory',
        timestamp: '2026-12-10 09:16',
      },
      {
        id: 'ASN-102',
        leadId: 'LD-9402',
        leadName: 'Marcus Vance',
        fromAgent: 'Unassigned',
        toAgent: 'Ahmed Khan',
        assignedBy: 'Tariq Al Mansoori',
        method: 'MANUAL',
        reason: 'Downtown Dubai investment expertise',
        timestamp: '2026-12-11 11:45',
      },
      {
        id: 'ASN-103',
        leadId: 'LD-9403',
        leadName: 'Hassan Al Suwaidi',
        fromAgent: 'Omar Farooq',
        toAgent: 'Elena Rostova',
        assignedBy: 'Layla Al Mansoori',
        method: 'REASSIGN',
        reason: 'Agent workload balance & Dubai Hills villa closing experience',
        timestamp: '2026-12-11 14:10',
      },
    ],
    agencySettings: {
      general: {
        agencyName: 'OMRAYA Prime Properties',
        reraOrn: 'ORN-29418',
        primaryTimezone: 'Asia/Dubai (GST UTC+4)',
        currency: 'AED',
        language: 'English (UAE)',
      },
      profile: {
        website: 'https://omrayaprime.ae',
        officeAddress: 'Level 24, Boulevard Plaza Tower 1, Downtown Dubai',
        supportEmail: 'concierge@omrayaprime.ae',
        supportPhone: '+971 4 550 8200',
      },
      team: {
        defaultCapacity: 14,
        allowAgentReassign: false,
        requireReraId: true,
      },
      leads: {
        autoDuplicateCheck: true,
        defaultPipelineStage: 'NEW',
        staleLeadHours: 24,
      },
      chatbot: {
        enabled: true,
        botName: 'OMRAYA AI Concierge',
        greetingMessage:
          'Marhaba! Welcome to OMRAYA Prime Properties. Share your preferred Dubai community, property type, or budget and I will qualify matching listings right away.',
        pdplConsentRequired: true,
        autoHandoffScore: 85,
        supportedLanguages: ['English', 'Arabic', 'Russian', 'French'],
      },
      qualification: {
        autoQualifyThreshold: 75,
        weightBudget: 25,
        weightTimeline: 20,
        weightIntent: 20,
        weightReadiness: 20,
        weightProfile: 15,
      },
      assignment: {
        mode: 'LOCATION_SPECIALTY',
        maxActivePerAgent: 14,
        slaEscalationMinutes: 15,
        autoAssignNewLeads: true,
      },
      notifications: {
        instantWhatsappHandoff: true,
        overdueFollowupEmail: true,
        dailySummaryTime: '18:00',
        escalationWebhook: true,
      },
      integrations: {
        propertyFinderConnected: true,
        bayutConnected: true,
        dubizzleConnected: true,
        whatsappBusinessConnected: true,
        hubspotSync: false,
      },
      security: {
        enforceMfa: true,
        sessionTimeoutMinutes: 60,
        ipAllowlistEnabled: false,
        auditRetentionDays: 365,
      },
    },
    platformAgencies: [
      {
        id: 'ag-01',
        name: 'OMRAYA Prime Properties',
        plan: 'Enterprise',
        city: 'Dubai Marina & Downtown',
        reraOrn: 'ORN-29418',
        status: 'ACTIVE',
        agentsCount: 28,
        leadsCount: 1420,
        aiChatsMonth: 4820,
        mrrAed: 14500,
        adminEmail: 'tariq@omrayaprime.ae',
        createdAt: '2024-02-10',
      },
      {
        id: 'ag-02',
        name: 'Crescent Palm Realty',
        plan: 'Enterprise',
        city: 'Palm Jumeirah',
        reraOrn: 'ORN-31044',
        status: 'ACTIVE',
        agentsCount: 19,
        leadsCount: 985,
        aiChatsMonth: 3290,
        mrrAed: 14500,
        adminEmail: 'nadim@crescentpalm.ae',
        createdAt: '2024-05-19',
      },
      {
        id: 'ag-03',
        name: 'DIFC Horizon Estates',
        plan: 'Growth',
        city: 'DIFC & Business Bay',
        reraOrn: 'ORN-27890',
        status: 'ACTIVE',
        agentsCount: 12,
        leadsCount: 640,
        aiChatsMonth: 1940,
        mrrAed: 7900,
        adminEmail: 'sara@difchorizon.ae',
        createdAt: '2024-08-03',
      },
      {
        id: 'ag-04',
        name: 'Jumeirah Bay Brokers',
        plan: 'Starter',
        city: 'Jumeirah',
        reraOrn: 'ORN-35219',
        status: 'TRIAL',
        agentsCount: 6,
        leadsCount: 184,
        aiChatsMonth: 610,
        mrrAed: 3500,
        adminEmail: 'kareem@jumeirahbay.ae',
        createdAt: '2026-11-28',
      },
      {
        id: 'ag-05',
        name: 'Creek Vista Capital',
        plan: 'Growth',
        city: 'Dubai Creek Harbour',
        reraOrn: 'ORN-24115',
        status: 'SUSPENDED',
        agentsCount: 9,
        leadsCount: 412,
        aiChatsMonth: 0,
        mrrAed: 0,
        adminEmail: 'faisal@creekvista.ae',
        createdAt: '2024-01-22',
        suspensionReason: 'RERA ORN renewal document expired on Nov 30, 2026.',
      },
    ],
    platformUsers: [
      {
        id: 'pu-1',
        name: 'Zayed Al Nahyan',
        email: 'zayed.platform@omraya.ai',
        role: 'PLATFORM_ADMIN',
        agencyId: 'platform',
        agencyName: 'OMRAYA Global Operations',
        status: 'ACTIVE',
        lastLogin: '2026-12-13 08:40 GST',
        mfaEnabled: true,
      },
      {
        id: 'pu-2',
        name: 'Tariq Al Mansoori',
        email: 'tariq@omrayaprime.ae',
        role: 'AGENCY_ADMIN',
        agencyId: 'ag-01',
        agencyName: 'OMRAYA Prime Properties',
        status: 'ACTIVE',
        lastLogin: '2026-12-13 09:05 GST',
        mfaEnabled: true,
      },
      {
        id: 'pu-3',
        name: 'Layla Al Mansoori',
        email: 'layla@omrayaprime.ae',
        role: 'SALES_MANAGER',
        agencyId: 'ag-01',
        agencyName: 'OMRAYA Prime Properties',
        status: 'ACTIVE',
        lastLogin: '2026-12-13 09:12 GST',
        mfaEnabled: true,
      },
      {
        id: 'pu-4',
        name: 'Ahmed Khan',
        email: 'ahmed@omrayaprime.ae',
        role: 'REAL_ESTATE_AGENT',
        agencyId: 'ag-01',
        agencyName: 'OMRAYA Prime Properties',
        status: 'ACTIVE',
        lastLogin: '2026-12-12 20:15 GST',
        mfaEnabled: false,
      },
      {
        id: 'pu-5',
        name: 'Nadim Khoury',
        email: 'nadim@crescentpalm.ae',
        role: 'AGENCY_ADMIN',
        agencyId: 'ag-02',
        agencyName: 'Crescent Palm Realty',
        status: 'ACTIVE',
        lastLogin: '2026-12-12 18:50 GST',
        mfaEnabled: true,
      },
      {
        id: 'pu-6',
        name: 'Faisal Al Mazrouei',
        email: 'faisal@creekvista.ae',
        role: 'AGENCY_ADMIN',
        agencyId: 'ag-05',
        agencyName: 'Creek Vista Capital',
        status: 'SUSPENDED',
        lastLogin: '2026-11-29 11:20 GST',
        mfaEnabled: true,
        statusReason: 'Suspended alongside tenant Creek Vista Capital pending ORN verification.',
      },
    ],
    auditLogs: [
      {
        id: 'LOG-901',
        actor: 'Zayed Al Nahyan',
        action: 'AGENCY_SUSPENDED',
        target: 'Creek Vista Capital (ag-05)',
        category: 'AGENCY',
        severity: 'WARNING',
        timestamp: '2026-12-01 10:15 GST',
        details: 'RERA ORN renewal document expired on Nov 30, 2026.',
      },
      {
        id: 'LOG-902',
        actor: 'System Monitor',
        action: 'WEBHOOK_LATENCY_SPIKE',
        target: 'Dubizzle Lead Ingestion Webhook',
        category: 'SYSTEM',
        severity: 'WARNING',
        timestamp: '2026-12-13 07:45 GST',
        details: 'Average ingestion latency rose to 410ms (threshold 300ms).',
      },
      {
        id: 'LOG-903',
        actor: 'Tariq Al Mansoori',
        action: 'QUALIFICATION_RULE_UPDATED',
        target: 'OMRAYA Prime Properties',
        category: 'AI',
        severity: 'INFO',
        timestamp: '2026-12-12 16:00 GST',
        details: 'Updated auto-qualify threshold to 75/100.',
      },
    ],
    healthServices: [
      { id: 'svc-1', name: 'Core API & Auth Gateway', status: 'OPERATIONAL', latencyMs: 42, uptime: '99.99%', lastChecked: 'Just now' },
      { id: 'svc-2', name: 'Gemini AI Qualification Engine', status: 'OPERATIONAL', latencyMs: 185, uptime: '99.96%', lastChecked: 'Just now' },
      { id: 'svc-3', name: 'WhatsApp Business Cloud Bridge', status: 'OPERATIONAL', latencyMs: 112, uptime: '99.94%', lastChecked: 'Just now' },
      { id: 'svc-4', name: 'Property Finder & Bayut Sync', status: 'OPERATIONAL', latencyMs: 95, uptime: '99.98%', lastChecked: 'Just now' },
      { id: 'svc-5', name: 'Dubizzle Webhook Ingestion', status: 'DEGRADED', latencyMs: 410, uptime: '98.85%', lastChecked: 'Just now' },
    ],
    platformAlerts: [
      {
        id: 'alt-1',
        title: 'Dubizzle Webhook Latency Elevated (410ms)',
        severity: 'WARNING',
        source: 'Portal Ingestion Pipeline',
        timestamp: '18m ago',
        acknowledged: false,
      },
      {
        id: 'alt-2',
        title: 'Creek Vista Capital RERA ORN Verification Pending',
        severity: 'CRITICAL',
        source: 'Compliance Engine',
        timestamp: '2d ago',
        acknowledged: false,
      },
      {
        id: 'alt-3',
        title: 'OMRAYA Prime Properties Exceeded 85% Monthly AI Quota',
        severity: 'INFO',
        source: 'AI Usage Monitor',
        timestamp: '4h ago',
        acknowledged: true,
      },
    ],
  };
}

let memoryDb: BrowserPrototypeDb | null = null;

function loadDb(): BrowserPrototypeDb {
  if (typeof window !== 'undefined') {
    let raw: string | null;
    try {
      raw = window.localStorage.getItem(DB_STORAGE_KEY);
    } catch {
      throw new Error('Unable to access browser storage for OMRAYA prototype data.');
    }
    if (raw) {
      try {
        return JSON.parse(raw) as BrowserPrototypeDb;
      } catch {
        throw new Error('Stored OMRAYA prototype data is invalid.');
      }
    }
    const seeded = createSeedDb();
    saveDb(seeded);
    return seeded;
  }
  if (!memoryDb) {
    memoryDb = createSeedDb();
  }
  return memoryDb;
}

function saveDb(db: BrowserPrototypeDb): void {
  memoryDb = db;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      throw new Error('Unable to save OMRAYA prototype data to browser storage.');
    }
  }
}

export function loadStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    throw new Error('Unable to access the saved OMRAYA browser session.');
  }
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    throw new Error('The saved OMRAYA browser session is invalid.');
  }
}

export function saveStoredSession(session: StoredSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    throw new Error('Unable to save the OMRAYA browser session.');
  }
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    throw new Error('Unable to clear the saved OMRAYA browser session.');
  }
}

function makeBrowserToken(user: AuthUser): string {
  const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ user, exp: Date.now() + 86400000 }))));
  return `local.${payload}`;
}

function parseSessionUser(token?: string): AuthUser | null {
  const stored = loadStoredSession();
  if (stored?.user) return stored.user;
  if (!token || !token.startsWith('local.')) return null;
  try {
    const raw = decodeURIComponent(escape(atob(token.slice(6))));
    const parsed = JSON.parse(raw) as { user?: AuthUser };
    return parsed.user || null;
  } catch {
    return null;
  }
}

function toPublicUser(u: StoredBrowserUser): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    agencyId: u.agencyId,
    agencyName: u.agencyName,
    initials: u.initials,
  };
}

function parseBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function synthesizePrototypeAiReply(
  conv: ChatbotConversation,
  userMessage: string,
  settings: AgencySettingsState,
): { reply: string; qualificationScore: number; extracted: ChatbotConversation['extracted'] } {
  const text = userMessage.toLowerCase();
  const nextExtracted: ChatbotConversation['extracted'] = { ...conv.extracted };
  let score = conv.score;

  const areas = [
    'Palm Jumeirah',
    'Downtown Dubai',
    'Dubai Marina',
    'Dubai Hills Estate',
    'Business Bay',
    'Emaar Beachfront',
    'Dubai Creek Harbour',
    'Arabian Ranches',
    'DIFC',
    'JVC',
  ];
  const matchedArea = areas.find((a) => text.includes(a.toLowerCase()));
  if (matchedArea) {
    nextExtracted.location = matchedArea;
    score += 4;
  }

  if (text.includes('penthouse')) {
    nextExtracted.propertyType = 'Penthouse';
    score += 3;
  } else if (text.includes('villa')) {
    nextExtracted.propertyType = 'Villa';
    score += 3;
  } else if (text.includes('townhouse')) {
    nextExtracted.propertyType = 'Townhouse';
    score += 3;
  } else if (text.includes('apartment') || text.includes('flat')) {
    nextExtracted.propertyType = 'Apartment';
    score += 2;
  }

  const brMatch = userMessage.match(/\b([1-6])\s*(?:br|bed|bedroom|bedrooms)\b/i);
  if (brMatch) {
    nextExtracted.bedrooms = `${brMatch[1]} BR`;
    score += 3;
  }

  const budgetMatch = userMessage.match(/(?:aed\s*)?(\d+(?:\.\d+)?)\s*(m|million|k)\b/i);
  if (budgetMatch) {
    const unit = budgetMatch[2].toUpperCase().startsWith('M') ? 'M' : 'K';
    nextExtracted.budget = `AED ${budgetMatch[1]}${unit}`;
    score += 6;
  }

  if (text.includes('cash')) {
    nextExtracted.paymentType = 'Cash Buyer';
    score += 6;
  } else if (text.includes('mortgage') || text.includes('loan') || text.includes('pre-approv')) {
    nextExtracted.paymentType = 'Mortgage Pre-Approved';
    score += 4;
  } else if (text.includes('payment plan')) {
    nextExtracted.paymentType = 'Developer Payment Plan';
    score += 4;
  }

  if (text.includes('immediate') || text.includes('this week') || text.includes('now') || text.includes('asap')) {
    nextExtracted.timeline = 'Immediate (0-30 Days)';
    score += 5;
  } else if (text.includes('month')) {
    nextExtracted.timeline = '1-3 Months';
    score += 3;
  }

  const clampedScore = Math.max(35, Math.min(98, score));
  const missingPayment = !nextExtracted.paymentType || nextExtracted.paymentType === 'Pending';
  const followQuestion = missingPayment
    ? 'Will you be financing this purchase via cash or a UAE mortgage pre-approval?'
    : 'Would you like me to schedule a private viewing with our specialist advisor this week?';

  const reply = `Thank you — I have updated your ${nextExtracted.bedrooms} ${nextExtracted.propertyType} brief in ${nextExtracted.location} (${nextExtracted.budget}) for ${settings.general.agencyName}. ${followQuestion}`;

  return {
    reply,
    qualificationScore: clampedScore,
    extracted: nextExtracted,
  };
}

export async function handleBrowserApi<T = unknown>(
  url: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  const method = (init.method || 'GET').toUpperCase();
  const path = url.split('?')[0];
  const body = parseBody(init);
  const db = loadDb();
  const actor = parseSessionUser(token);

  // --- Auth & Public ---
  if (path === '/api/auth/demo' && method === 'POST') {
    const requestedRole = String(body.role || 'AGENCY_ADMIN') as UserRole;
    const matched = db.users.find((u) => u.role === requestedRole) || db.users[0];
    const user = toPublicUser(matched);
    return { token: makeBrowserToken(user), user } as T;
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) {
      throw new Error('Email and password are required.');
    }
    const found = db.users.find((u) => u.email.toLowerCase() === email);
    if (!found) {
      throw new Error('Invalid work email or password.');
    }
    if (found.password && found.password !== password) {
      throw new Error('Invalid work email or password.');
    }
    const user = toPublicUser(found);
    return { token: makeBrowserToken(user), user } as T;
  }

  if (path === '/api/auth/register-agency' && method === 'POST') {
    const agencyName = String(body.agencyName || '').trim();
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const city = String(body.city || 'Dubai').trim();
    const reraOrn = String(body.reraOrn || 'ORN-PENDING').trim();

    if (!agencyName || !fullName || !email || password.length < 8) {
      throw new Error('Please fill all required agency and admin fields (password min 8 chars).');
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('An account with this work email already exists.');
    }

    const newAgencyId = `ag-${String(db.platformAgencies.length + 1).padStart(2, '0')}`;
    const newUser: StoredBrowserUser = {
      id: `usr-${Date.now()}`,
      name: fullName,
      email,
      role: 'AGENCY_ADMIN',
      agencyId: newAgencyId,
      agencyName,
      initials: makeInitials(fullName),
      password,
    };
    db.users.push(newUser);
    db.platformAgencies.unshift({
      id: newAgencyId,
      name: agencyName,
      plan: 'Starter',
      city,
      reraOrn,
      status: 'TRIAL',
      agentsCount: 1,
      leadsCount: 0,
      aiChatsMonth: 0,
      mrrAed: 0,
      adminEmail: email,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    db.platformUsers.unshift({
      id: newUser.id,
      name: fullName,
      email,
      role: 'AGENCY_ADMIN',
      agencyId: newAgencyId,
      agencyName,
      status: 'ACTIVE',
      lastLogin: 'Just registered',
      mfaEnabled: false,
    });
    db.agencySettings = {
      ...db.agencySettings,
      general: { ...db.agencySettings.general, agencyName, reraOrn },
    };
    saveDb(db);

    const user = toPublicUser(newUser);
    return {
      message: 'Agency workspace provisioned in browser storage.',
      token: makeBrowserToken(user),
      user,
    } as T;
  }

  if (path === '/api/auth/forgot-password' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      throw new Error('Please provide a valid work email address.');
    }
    return {
      ok: true,
      message: `If an account exists for ${email}, a reset link has been sent.`,
    } as T;
  }

  if (path === '/api/auth/resend-verification' && method === 'POST') {
    const email = String(body.email || '').trim();
    if (!email) throw new Error('Email is required.');
    return { ok: true, message: `Verification email resent to ${email}.` } as T;
  }

  if (path === '/api/auth/session' && method === 'GET') {
    return { user: actor } as T;
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    return { ok: true } as T;
  }

  if (path === '/api/demo-request' && method === 'POST') {
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim();
    const agencyName = String(body.agencyName || '').trim();
    if (!fullName || !email || !agencyName) {
      throw new Error('Name, work email, and brokerage name are required.');
    }
    return {
      ok: true,
      message: `Demo scheduled for ${fullName} (${agencyName}). Confirmation sent to ${email}.`,
    } as T;
  }

  // --- Leads ---
  if (path === '/api/leads' && method === 'GET') {
    return { leads: db.leads } as T;
  }

  if (path === '/api/leads' && method === 'POST') {
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    if (!name || (!phone && !email)) {
      throw new Error('Lead name and either phone or email are required.');
    }

    const score = Number.isFinite(Number(body.score)) ? Number(body.score) : 78;
    const assignedAgent = db.agents.find((a) => a.id === body.agentId);
    const newLead: Lead = {
      id: `LD-${Math.floor(9410 + Math.random() * 580)}`,
      name,
      email: email || `${name.toLowerCase().replace(/\s+/g, '.')}@client.ae`,
      phone: phone || '+971 50 000 0000',
      nationality: String(body.nationality || 'UAE'),
      language: String(body.language || 'English'),
      inquiryType: String(body.inquiryType || 'Buy'),
      propertyType: String(body.propertyType || 'Apartment'),
      area: String(body.area || 'Dubai Marina'),
      budget: String(body.budget || 'AED 3.5M'),
      budgetAed: Number(body.budgetAed || 3500000),
      bedrooms: String(body.bedrooms || '2 BR'),
      timeline: String(body.timeline || '1-3 Months'),
      paymentType: String(body.paymentType || 'Cash Buyer'),
      source: String(body.source || 'Manual Entry'),
      priority: (body.priority as Lead['priority']) || (score >= 85 ? 'HIGH' : score >= 65 ? 'MEDIUM' : 'LOW'),
      status: (body.status as Lead['status']) || 'NEW',
      score,
      aiStatus: score >= db.agencySettings.qualification.autoQualifyThreshold ? 'QUALIFIED' : 'NEEDS_REVIEW',
      aiSummary:
        String(body.aiSummary || '') ||
        `Lead captured via ${String(body.source || 'CRM')} interested in ${String(body.bedrooms || '2 BR')} ${String(body.propertyType || 'Apartment')} in ${String(body.area || 'Dubai Marina')}.`,
      scoreBreakdown: (body.scoreBreakdown as Lead['scoreBreakdown']) || {
        budget: Math.round(score * 0.25),
        timeline: Math.round(score * 0.2),
        intent: Math.round(score * 0.2),
        readiness: Math.round(score * 0.2),
        profile: score - Math.round(score * 0.25) - Math.round(score * 0.2) * 3,
      },
      agentId: assignedAgent?.id || '',
      agentName: assignedAgent?.name || 'Unassigned',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notes: [],
      activities: [
        {
          id: `act-${Date.now()}`,
          category: 'AI',
          title: `Lead Created & Scored (${score}/100)`,
          description: `Captured via ${String(body.source || 'CRM')} by ${actor?.name || 'System'}.`,
          actor: actor?.name || 'OMRAYA AI',
          timestamp: nowStamp(),
        },
      ],
      conversation: Array.isArray(body.conversation) ? (body.conversation as Lead['conversation']) : [],
    };

    db.leads.unshift(newLead);
    if (assignedAgent) assignedAgent.activeLeads += 1;
    saveDb(db);
    return { lead: newLead } as T;
  }

  const leadNotesMatch = path.match(/^\/api\/leads\/([^/]+)\/notes$/);
  if (leadNotesMatch && method === 'POST') {
    const lead = db.leads.find((l) => l.id === leadNotesMatch[1]);
    if (!lead) throw new Error('Lead not found.');
    const content = String(body.content || '').trim();
    if (!content) throw new Error('Note text cannot be empty.');
    const note = {
      id: `note-${Date.now()}`,
      author: actor?.name || 'Team Member',
      role: actor?.role.replace(/_/g, ' ') || 'Agent',
      content,
      createdAt: nowStamp(),
    };
    lead.notes.unshift(note);
    lead.activities.unshift({
      id: `act-${Date.now()}`,
      category: 'AGENT',
      title: 'Internal Note Added',
      description: content,
      actor: actor?.name || 'Agent',
      timestamp: note.createdAt,
    });
    saveDb(db);
    return { lead } as T;
  }

  const leadPatchMatch = path.match(/^\/api\/leads\/([^/]+)$/);
  if (leadPatchMatch && method === 'PATCH') {
    const idx = db.leads.findIndex((l) => l.id === leadPatchMatch[1]);
    if (idx === -1) throw new Error('Lead not found.');
    const existing = db.leads[idx];
    const patch = { ...body } as Partial<Lead> & { assignmentReason?: string };
    if (patch.agentId !== undefined && patch.agentId !== existing.agentId) {
      const oldAgent = db.agents.find((a) => a.id === existing.agentId);
      const newAgent = db.agents.find((a) => a.id === patch.agentId);
      if (oldAgent && oldAgent.activeLeads > 0) oldAgent.activeLeads -= 1;
      if (newAgent) newAgent.activeLeads += 1;
      patch.agentName = newAgent ? newAgent.name : 'Unassigned';
      db.assignments.unshift({
        id: `ASN-${Math.floor(110 + Math.random() * 880)}`,
        leadId: existing.id,
        leadName: existing.name,
        fromAgent: existing.agentName || 'Unassigned',
        toAgent: patch.agentName,
        assignedBy: actor?.name || 'Manager',
        method: existing.agentId ? 'REASSIGN' : 'MANUAL',
        reason: String(patch.assignmentReason || 'Workspace assignment update'),
        timestamp: nowStamp(),
      });
    }
    const updated: Lead = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    db.leads[idx] = updated;
    saveDb(db);
    return { lead: updated } as T;
  }

  // --- Follow-ups ---
  if (path === '/api/followups' && method === 'GET') {
    return { followUps: db.followUps } as T;
  }

  if (path === '/api/followups' && method === 'POST') {
    const lead = db.leads.find((l) => l.id === body.leadId);
    const agent = db.agents.find((a) => a.id === body.agentId) || db.agents[0];
    if (!lead || !body.dueDate || !body.dueTime) {
      throw new Error('Lead, due date, and time are required.');
    }
    const created: FollowUp = {
      id: `FU-${Math.floor(310 + Math.random() * 680)}`,
      leadId: lead.id,
      leadName: lead.name,
      leadPhone: lead.phone,
      leadArea: lead.area,
      agentId: agent.id,
      agentName: agent.name,
      type: (body.type as FollowUp['type']) || 'CALL',
      dueDate: String(body.dueDate),
      dueTime: String(body.dueTime),
      status: 'PENDING',
      priority: (body.priority as FollowUp['priority']) || lead.priority,
      notes: String(body.notes || ''),
    };
    db.followUps.unshift(created);
    lead.activities.unshift({
      id: `act-${Date.now()}`,
      category: 'AGENT',
      title: `Follow-up Scheduled (${created.type})`,
      description: `${created.dueDate} at ${created.dueTime} GST — ${created.notes || 'Scheduled task'}`,
      actor: agent.name,
      timestamp: nowStamp(),
    });
    saveDb(db);
    return { followUp: created } as T;
  }

  const fuPatchMatch = path.match(/^\/api\/followups\/([^/]+)$/);
  if (fuPatchMatch && method === 'PATCH') {
    const idx = db.followUps.findIndex((f) => f.id === fuPatchMatch[1]);
    if (idx === -1) throw new Error('Follow-up not found.');
    const next: FollowUp = { ...db.followUps[idx], ...(body as Partial<FollowUp>) };
    if (body.status === 'COMPLETED' && !next.completedAt) {
      next.completedAt = nowStamp();
    }
    db.followUps[idx] = next;
    saveDb(db);
    return { followUp: next } as T;
  }

  // --- Agents ---
  if (path === '/api/agents' && method === 'GET') {
    return { agents: db.agents } as T;
  }

  if (path === '/api/agents' && method === 'POST') {
    if (!body.name || !body.email) {
      throw new Error('Agent name and email are required.');
    }
    const newAgent: Agent = {
      id: `ag-user-${Date.now()}`,
      name: String(body.name),
      email: String(body.email),
      phone: String(body.phone || '+971 50 000 0000'),
      role: (body.role as Agent['role']) || 'REAL_ESTATE_AGENT',
      team: String(body.team || 'Luxury Waterfront'),
      specialties: Array.isArray(body.specialties) ? (body.specialties as string[]) : ['Apartment'],
      areas: Array.isArray(body.areas) ? (body.areas as string[]) : ['Dubai Marina'],
      maxLeads: Number(body.maxLeads || 14),
      activeLeads: 0,
      conversionRate: 0,
      avgResponseTime: '—',
      status: 'ACTIVE',
      joinedAt: new Date().toISOString().slice(0, 10),
      reraNumber: String(body.reraNumber || 'BRN-PENDING'),
    };
    db.agents.push(newAgent);
    saveDb(db);
    return { agent: newAgent } as T;
  }

  const agentPatchMatch = path.match(/^\/api\/agents\/([^/]+)$/);
  if (agentPatchMatch && method === 'PATCH') {
    const idx = db.agents.findIndex((a) => a.id === agentPatchMatch[1]);
    if (idx === -1) throw new Error('Agent not found.');
    db.agents[idx] = { ...db.agents[idx], ...(body as Partial<Agent>) };
    saveDb(db);
    return { agent: db.agents[idx] } as T;
  }

  // --- Assignments ---
  if (path === '/api/assignments' && method === 'GET') {
    return { assignments: db.assignments } as T;
  }

  if (path === '/api/assignments/batch' && method === 'POST') {
    const pairs = Array.isArray(body.assignments)
      ? (body.assignments as Array<{ leadId: string; agentId: string }>)
      : [];
    const reason = String(body.reason || 'Batch assignment');
    const assignMethod = (body.method || 'MANUAL') as AssignmentRecord['method'];
    const now = nowStamp();
    for (const pair of pairs) {
      const lead = db.leads.find((l) => l.id === pair.leadId);
      const nextAgent = db.agents.find((a) => a.id === pair.agentId);
      if (!lead || !nextAgent) continue;
      const oldAgent = db.agents.find((a) => a.id === lead.agentId);
      if (oldAgent && oldAgent.activeLeads > 0) oldAgent.activeLeads -= 1;
      const prevName = lead.agentName || 'Unassigned';
      lead.agentId = nextAgent.id;
      lead.agentName = nextAgent.name;
      nextAgent.activeLeads += 1;
      db.assignments.unshift({
        id: `ASN-${Math.floor(110 + Math.random() * 880)}`,
        leadId: lead.id,
        leadName: lead.name,
        fromAgent: prevName,
        toAgent: nextAgent.name,
        assignedBy: actor?.name || 'Manager',
        method: assignMethod,
        reason,
        timestamp: now,
      });
    }
    saveDb(db);
    return { leads: db.leads, agents: db.agents, assignments: db.assignments } as T;
  }

  // --- Conversations & AI Chat ---
  if (path === '/api/conversations' && method === 'GET') {
    return { conversations: db.conversations } as T;
  }

  const convPatchMatch = path.match(/^\/api\/conversations\/([^/]+)$/);
  if (convPatchMatch && method === 'PATCH') {
    const idx = db.conversations.findIndex((c) => c.id === convPatchMatch[1]);
    if (idx === -1) throw new Error('Conversation not found.');
    db.conversations[idx] = { ...db.conversations[idx], ...(body as Partial<ChatbotConversation>) };
    saveDb(db);
    return { conversation: db.conversations[idx] } as T;
  }

  if (path === '/api/ai/chat' && method === 'POST') {
    const conversationId = String(body.conversationId || '');
    const userMessage = String(body.message || '').trim();
    const conv = db.conversations.find((c) => c.id === conversationId);
    if (!conv || !userMessage) {
      throw new Error('Valid conversationId and message are required.');
    }
    const nowTime = new Date().toTimeString().slice(0, 5);
    const aiResult = synthesizePrototypeAiReply(conv, userMessage, db.agencySettings);
    conv.messages.push(
      { id: `cm-${Date.now()}`, sender: 'USER', text: userMessage, timestamp: nowTime },
      { id: `cm-ai-${Date.now() + 1}`, sender: 'AI', text: aiResult.reply, timestamp: nowTime },
    );
    conv.lastMessageAt = 'Just now';
    conv.extracted = aiResult.extracted;
    conv.score = aiResult.qualificationScore;
    conv.status =
      conv.score >= db.agencySettings.chatbot.autoHandoffScore
        ? 'HANDOFF_REQUESTED'
        : 'AI_QUALIFYING';
    saveDb(db);
    return { conversation: conv } as T;
  }

  // --- Settings ---
  if (path === '/api/settings' && method === 'GET') {
    return { settings: db.agencySettings } as T;
  }

  if (path === '/api/settings' && method === 'PUT') {
    const next = body as Partial<AgencySettingsState>;
    if (next.qualification) {
      const sum =
        Number(next.qualification.weightBudget) +
        Number(next.qualification.weightTimeline) +
        Number(next.qualification.weightIntent) +
        Number(next.qualification.weightReadiness) +
        Number(next.qualification.weightProfile);
      if (sum !== 100) {
        throw new Error(`Qualification factor weights must sum to 100% (currently ${sum}%).`);
      }
    }
    db.agencySettings = {
      ...db.agencySettings,
      ...next,
      general: { ...db.agencySettings.general, ...(next.general || {}) },
      profile: { ...db.agencySettings.profile, ...(next.profile || {}) },
      team: { ...db.agencySettings.team, ...(next.team || {}) },
      leads: { ...db.agencySettings.leads, ...(next.leads || {}) },
      chatbot: { ...db.agencySettings.chatbot, ...(next.chatbot || {}) },
      qualification: { ...db.agencySettings.qualification, ...(next.qualification || {}) },
      assignment: { ...db.agencySettings.assignment, ...(next.assignment || {}) },
      notifications: { ...db.agencySettings.notifications, ...(next.notifications || {}) },
      integrations: { ...db.agencySettings.integrations, ...(next.integrations || {}) },
      security: { ...db.agencySettings.security, ...(next.security || {}) },
    };
    saveDb(db);
    return { settings: db.agencySettings } as T;
  }

  // --- Platform Admin ---
  if (path === '/api/platform/overview' && method === 'GET') {
    return {
      agencies: db.platformAgencies,
      users: db.platformUsers,
      auditLogs: db.auditLogs,
      healthServices: db.healthServices,
      alerts: db.platformAlerts,
    } as T;
  }

  if (path === '/api/platform/health-check' && method === 'POST') {
    db.healthServices = db.healthServices.map((svc) => ({
      ...svc,
      latencyMs:
        svc.id === 'svc-5'
          ? Math.floor(180 + Math.random() * 140)
          : Math.floor(35 + Math.random() * 130),
      status: svc.id === 'svc-5' ? 'OPERATIONAL' : svc.status,
      lastChecked: 'Just now',
    }));
    saveDb(db);
    return { healthServices: db.healthServices } as T;
  }

  const alertMatch = path.match(/^\/api\/platform\/alerts\/([^/]+)$/);
  if (alertMatch && method === 'PATCH') {
    const alert = db.platformAlerts.find((a) => a.id === alertMatch[1]);
    if (!alert) throw new Error('Alert not found.');
    alert.acknowledged = Boolean(body.acknowledged ?? true);
    saveDb(db);
    return { alert } as T;
  }

  if (path === '/api/platform/agencies' && method === 'POST') {
    if (!body.name || !body.adminEmail) {
      throw new Error('Agency name and admin email are required.');
    }
    const plan = (body.plan as PlatformAgency['plan']) || 'Growth';
    const created: PlatformAgency = {
      id: `ag-${String(db.platformAgencies.length + 1).padStart(2, '0')}`,
      name: String(body.name),
      plan,
      city: String(body.city || 'Dubai'),
      reraOrn: String(body.reraOrn || 'ORN-NEW'),
      status: (body.status as PlatformAgency['status']) || 'ACTIVE',
      agentsCount: Number(body.agentsCount || 5),
      leadsCount: 0,
      aiChatsMonth: 0,
      mrrAed: plan === 'Enterprise' ? 14500 : plan === 'Growth' ? 7900 : 3500,
      adminEmail: String(body.adminEmail),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.platformAgencies.unshift(created);
    db.auditLogs.unshift({
      id: `LOG-${Math.floor(910 + Math.random() * 80)}`,
      actor: actor?.name || 'Platform Admin',
      action: 'AGENCY_CREATED',
      target: `${created.name} (${created.id})`,
      category: 'AGENCY',
      severity: 'INFO',
      timestamp: `${nowStamp()} GST`,
      details: `Provisioned ${created.plan} plan tenant.`,
    });
    saveDb(db);
    return { agency: created } as T;
  }

  const agencyPatchMatch = path.match(/^\/api\/platform\/agencies\/([^/]+)$/);
  if (agencyPatchMatch && method === 'PATCH') {
    const idx = db.platformAgencies.findIndex((a) => a.id === agencyPatchMatch[1]);
    if (idx === -1) throw new Error('Agency not found.');
    const prev = db.platformAgencies[idx];
    const patch = body as Partial<PlatformAgency>;
    db.platformAgencies[idx] = { ...prev, ...patch };
    if (patch.status && patch.status !== prev.status) {
      db.auditLogs.unshift({
        id: `LOG-${Math.floor(910 + Math.random() * 80)}`,
        actor: actor?.name || 'Platform Admin',
        action: patch.status === 'SUSPENDED' ? 'AGENCY_SUSPENDED' : 'AGENCY_ACTIVATED',
        target: `${prev.name} (${prev.id})`,
        category: 'AGENCY',
        severity: patch.status === 'SUSPENDED' ? 'WARNING' : 'INFO',
        timestamp: `${nowStamp()} GST`,
        details: String(patch.suspensionReason || 'Status updated by Platform Admin.'),
      });
    }
    saveDb(db);
    return { agency: db.platformAgencies[idx] } as T;
  }

  if (path === '/api/platform/users' && method === 'POST') {
    if (!body.name || !body.email) {
      throw new Error('Name and email are required.');
    }
    const agency = db.platformAgencies.find((a) => a.id === body.agencyId);
    const created: PlatformUser = {
      id: `pu-${Date.now()}`,
      name: String(body.name),
      email: String(body.email),
      role: (body.role as PlatformUser['role']) || 'REAL_ESTATE_AGENT',
      agencyId: agency?.id || 'ag-01',
      agencyName: agency?.name || 'OMRAYA Prime Properties',
      status: (body.status as PlatformUser['status']) || 'ACTIVE',
      lastLogin: 'Never logged in',
      mfaEnabled: Boolean(body.mfaEnabled),
    };
    db.platformUsers.unshift(created);
    db.auditLogs.unshift({
      id: `LOG-${Math.floor(910 + Math.random() * 80)}`,
      actor: actor?.name || 'Platform Admin',
      action: 'USER_PROVISIONED',
      target: `${created.name} (${created.email})`,
      category: 'USER',
      severity: 'INFO',
      timestamp: `${nowStamp()} GST`,
      details: `Assigned role ${created.role} in ${created.agencyName}.`,
    });
    saveDb(db);
    return { user: created } as T;
  }

  const userPatchMatch = path.match(/^\/api\/platform\/users\/([^/]+)$/);
  if (userPatchMatch && method === 'PATCH') {
    const idx = db.platformUsers.findIndex((u) => u.id === userPatchMatch[1]);
    if (idx === -1) throw new Error('User not found.');
    const prev = db.platformUsers[idx];
    const patch = body as Partial<PlatformUser>;
    db.platformUsers[idx] = { ...prev, ...patch };
    if (patch.status && patch.status !== prev.status) {
      db.auditLogs.unshift({
        id: `LOG-${Math.floor(910 + Math.random() * 80)}`,
        actor: actor?.name || 'Platform Admin',
        action: `USER_${patch.status}`,
        target: `${prev.name} (${prev.email})`,
        category: 'SECURITY',
        severity: patch.status === 'SUSPENDED' ? 'CRITICAL' : 'INFO',
        timestamp: `${nowStamp()} GST`,
        details: String(patch.statusReason || 'Account status modified by Platform Admin.'),
      });
    }
    saveDb(db);
    return { user: db.platformUsers[idx] } as T;
  }

  throw new Error(`Unsupported browser prototype endpoint: ${method} ${path}`);
}
