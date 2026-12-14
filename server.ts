import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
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
} from './src/types.ts';

dotenv.config({ override: true });

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Password hashing helpers using scrypt + timingSafeEqual
function hashPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(derivedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// HMAC-signed stateless session token
function signToken(payload: AuthUser): string {
  const body = Buffer.from(
    JSON.stringify({
      user: payload,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      user: AuthUser;
      exp: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed.user;
  } catch {
    return null;
  }
}

interface StoredCredentialUser extends AuthUser {
  passwordHash: string;
  verified: boolean;
}

const initialSeedSecret = crypto.randomBytes(12).toString('hex');

const registeredUsers: StoredCredentialUser[] = [
  {
    id: 'usr-admin-01',
    name: 'Tariq Al Mansoori',
    email: 'tariq@omrayaprime.ae',
    role: 'AGENCY_ADMIN',
    agencyId: 'ag-01',
    agencyName: 'OMRAYA Prime Properties',
    initials: 'TM',
    passwordHash: hashPassword(initialSeedSecret),
    verified: true,
  },
  {
    id: 'usr-mgr-01',
    name: 'Layla Al Mansoori',
    email: 'layla@omrayaprime.ae',
    role: 'SALES_MANAGER',
    agencyId: 'ag-01',
    agencyName: 'OMRAYA Prime Properties',
    initials: 'LM',
    passwordHash: hashPassword(initialSeedSecret),
    verified: true,
  },
  {
    id: 'usr-agt-01',
    name: 'Ahmed Khan',
    email: 'ahmed@omrayaprime.ae',
    role: 'REAL_ESTATE_AGENT',
    agencyId: 'ag-01',
    agencyName: 'OMRAYA Prime Properties',
    initials: 'AK',
    passwordHash: hashPassword(initialSeedSecret),
    verified: true,
  },
  {
    id: 'usr-plat-01',
    name: 'Zayed Al Nahyan',
    email: 'zayed.platform@omraya.ai',
    role: 'PLATFORM_ADMIN',
    agencyId: 'platform',
    agencyName: 'OMRAYA Global Operations',
    initials: 'ZN',
    passwordHash: hashPassword(initialSeedSecret),
    verified: true,
  },
];

// In-Memory Domain Store Seeded with Dubai Brokerage Data
let agents: Agent[] = [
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
];

let leads: Lead[] = [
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
];

let followUps: FollowUp[] = [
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
];

let conversations: ChatbotConversation[] = [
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
];

let assignments: AssignmentRecord[] = [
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
];

let agencySettings: AgencySettingsState = {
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
};

let platformAgencies: PlatformAgency[] = [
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
];

let platformUsers: PlatformUser[] = [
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
];

let auditLogs: AuditLogEntry[] = [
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
];

let healthServices: HealthService[] = [
  { id: 'svc-1', name: 'Core API & Auth Gateway', status: 'OPERATIONAL', latencyMs: 42, uptime: '99.99%', lastChecked: 'Just now' },
  { id: 'svc-2', name: 'Gemini AI Qualification Engine', status: 'OPERATIONAL', latencyMs: 185, uptime: '99.96%', lastChecked: 'Just now' },
  { id: 'svc-3', name: 'WhatsApp Business Cloud Bridge', status: 'OPERATIONAL', latencyMs: 112, uptime: '99.94%', lastChecked: 'Just now' },
  { id: 'svc-4', name: 'Property Finder & Bayut Sync', status: 'OPERATIONAL', latencyMs: 95, uptime: '99.98%', lastChecked: 'Just now' },
  { id: 'svc-5', name: 'Dubizzle Webhook Ingestion', status: 'DEGRADED', latencyMs: 410, uptime: '98.85%', lastChecked: 'Just now' },
];

let platformAlerts: PlatformAlert[] = [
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
];

interface AuthedRequest extends Request {
  user?: AuthUser;
}

function authMiddleware(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }
  req.user = verified;
  next();
}

function requirePlatformAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'PLATFORM_ADMIN') {
    res.status(403).json({ error: 'Platform Administrator role required.' });
    return;
  }
  next();
}

function makeInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // --- Auth Endpoints ---
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const found = registeredUsers.find((u) => u.email.toLowerCase() === email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid work email or password.' });
      return;
    }
    const user: AuthUser = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
      agencyId: found.agencyId,
      agencyName: found.agencyName,
      initials: found.initials,
    };
    res.json({ token: signToken(user), user });
  });

  // One-click demo role sign-in (server-signed, no static passwords exposed in client JS)
  app.post('/api/auth/demo', (req, res) => {
    const requestedRole = String(req.body?.role || 'AGENCY_ADMIN') as UserRole;
    const matched =
      registeredUsers.find((u) => u.role === requestedRole) || registeredUsers[0];
    const user: AuthUser = {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      role: matched.role,
      agencyId: matched.agencyId,
      agencyName: matched.agencyName,
      initials: matched.initials,
    };
    res.json({ token: signToken(user), user });
  });

  app.post('/api/auth/register-agency', (req, res) => {
    const agencyName = String(req.body?.agencyName || '').trim();
    const fullName = String(req.body?.fullName || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const city = String(req.body?.city || 'Dubai').trim();
    const reraOrn = String(req.body?.reraOrn || 'ORN-PENDING').trim();

    if (!agencyName || !fullName || !email || password.length < 8) {
      res.status(400).json({
        error: 'Please fill all required agency and admin fields (password min 8 chars).',
      });
      return;
    }
    if (registeredUsers.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this work email already exists.' });
      return;
    }

    const newAgencyId = `ag-${String(platformAgencies.length + 1).padStart(2, '0')}`;
    const newUser: StoredCredentialUser = {
      id: `usr-${Date.now()}`,
      name: fullName,
      email,
      role: 'AGENCY_ADMIN',
      agencyId: newAgencyId,
      agencyName,
      initials: makeInitials(fullName),
      passwordHash: hashPassword(password),
      verified: false,
    };
    registeredUsers.push(newUser);

    platformAgencies.unshift({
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

    platformUsers.unshift({
      id: newUser.id,
      name: fullName,
      email,
      role: 'AGENCY_ADMIN',
      agencyId: newAgencyId,
      agencyName,
      status: 'ACTIVE',
      lastLogin: 'Pending Verification',
      mfaEnabled: false,
    });

    const publicUser: AuthUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      agencyId: newUser.agencyId,
      agencyName: newUser.agencyName,
      initials: newUser.initials,
    };

    res.status(201).json({
      message: 'Agency workspace provisioned. Verification email dispatched.',
      token: signToken(publicUser),
      user: publicUser,
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Please provide a valid work email address.' });
      return;
    }
    res.json({
      ok: true,
      message: `If an account exists for ${email}, a reset link has been sent.`,
    });
  });

  app.post('/api/auth/resend-verification', (req, res) => {
    const email = String(req.body?.email || '').trim();
    if (!email) {
      res.status(400).json({ error: 'Email is required.' });
      return;
    }
    res.json({ ok: true, message: `Verification email resent to ${email}.` });
  });

  app.get('/api/auth/session', authMiddleware, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // Demo booking from UI-00 Landing Page
  app.post('/api/demo-request', (req, res) => {
    const fullName = String(req.body?.fullName || '').trim();
    const email = String(req.body?.email || '').trim();
    const agencyName = String(req.body?.agencyName || '').trim();
    if (!fullName || !email || !agencyName) {
      res.status(400).json({ error: 'Name, work email, and brokerage name are required.' });
      return;
    }
    res.status(201).json({
      ok: true,
      message: `Demo scheduled for ${fullName} (${agencyName}). Confirmation sent to ${email}.`,
    });
  });

  // --- Leads API ---
  app.get('/api/leads', authMiddleware, (_req, res) => {
    res.json({ leads });
  });

  app.post('/api/leads', authMiddleware, (req: AuthedRequest, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    if (!name || (!phone && !email)) {
      res.status(400).json({ error: 'Lead name and either phone or email are required.' });
      return;
    }

    const score = Number.isFinite(Number(body.score)) ? Number(body.score) : 78;
    const assignedAgent = agents.find((a) => a.id === body.agentId);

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
      priority: body.priority || (score >= 85 ? 'HIGH' : score >= 65 ? 'MEDIUM' : 'LOW'),
      status: body.status || 'NEW',
      score,
      aiStatus: score >= agencySettings.qualification.autoQualifyThreshold ? 'QUALIFIED' : 'NEEDS_REVIEW',
      aiSummary:
        String(body.aiSummary || '') ||
        `Lead captured via ${body.source || 'CRM'} interested in ${body.bedrooms || '2 BR'} ${body.propertyType || 'Apartment'} in ${body.area || 'Dubai Marina'}.`,
      scoreBreakdown: body.scoreBreakdown || {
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
          description: `Captured via ${body.source || 'CRM'} by ${req.user?.name || 'System'}.`,
          actor: req.user?.name || 'OMRAYA AI',
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        },
      ],
      conversation: Array.isArray(body.conversation) ? body.conversation : [],
    };

    leads.unshift(newLead);
    if (assignedAgent) {
      assignedAgent.activeLeads += 1;
    }
    res.status(201).json({ lead: newLead });
  });

  app.patch('/api/leads/:id', authMiddleware, (req: AuthedRequest, res) => {
    const idx = leads.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }
    const existing = leads[idx];
    const patch = req.body || {};

    if (patch.agentId !== undefined && patch.agentId !== existing.agentId) {
      const oldAgent = agents.find((a) => a.id === existing.agentId);
      const newAgent = agents.find((a) => a.id === patch.agentId);
      if (oldAgent && oldAgent.activeLeads > 0) oldAgent.activeLeads -= 1;
      if (newAgent) newAgent.activeLeads += 1;
      patch.agentName = newAgent ? newAgent.name : 'Unassigned';

      assignments.unshift({
        id: `ASN-${Math.floor(110 + Math.random() * 880)}`,
        leadId: existing.id,
        leadName: existing.name,
        fromAgent: existing.agentName || 'Unassigned',
        toAgent: patch.agentName,
        assignedBy: req.user?.name || 'Manager',
        method: existing.agentId ? 'REASSIGN' : 'MANUAL',
        reason: String(patch.assignmentReason || 'Workspace assignment update'),
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      });
    }

    const updated: Lead = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    leads[idx] = updated;
    res.json({ lead: updated });
  });

  app.post('/api/leads/:id/notes', authMiddleware, (req: AuthedRequest, res) => {
    const lead = leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }
    const content = String(req.body?.content || '').trim();
    if (!content) {
      res.status(400).json({ error: 'Note text cannot be empty.' });
      return;
    }
    const note = {
      id: `note-${Date.now()}`,
      author: req.user?.name || 'Team Member',
      role: req.user?.role.replace(/_/g, ' ') || 'Agent',
      content,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    lead.notes.unshift(note);
    lead.activities.unshift({
      id: `act-${Date.now()}`,
      category: 'AGENT',
      title: 'Internal Note Added',
      description: content,
      actor: req.user?.name || 'Agent',
      timestamp: note.createdAt,
    });
    res.status(201).json({ lead });
  });

  // --- Follow-ups API ---
  app.get('/api/followups', authMiddleware, (_req, res) => {
    res.json({ followUps });
  });

  app.post('/api/followups', authMiddleware, (req, res) => {
    const b = req.body || {};
    const lead = leads.find((l) => l.id === b.leadId);
    const agent = agents.find((a) => a.id === b.agentId) || agents[0];
    if (!lead || !b.dueDate || !b.dueTime) {
      res.status(400).json({ error: 'Lead, due date, and time are required.' });
      return;
    }
    const created: FollowUp = {
      id: `FU-${Math.floor(310 + Math.random() * 680)}`,
      leadId: lead.id,
      leadName: lead.name,
      leadPhone: lead.phone,
      leadArea: lead.area,
      agentId: agent.id,
      agentName: agent.name,
      type: b.type || 'CALL',
      dueDate: String(b.dueDate),
      dueTime: String(b.dueTime),
      status: 'PENDING',
      priority: b.priority || lead.priority,
      notes: String(b.notes || ''),
    };
    followUps.unshift(created);
    lead.activities.unshift({
      id: `act-${Date.now()}`,
      category: 'AGENT',
      title: `Follow-up Scheduled (${created.type})`,
      description: `${created.dueDate} at ${created.dueTime} GST — ${created.notes || 'Scheduled task'}`,
      actor: agent.name,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    });
    res.status(201).json({ followUp: created });
  });

  app.patch('/api/followups/:id', authMiddleware, (req, res) => {
    const idx = followUps.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Follow-up not found.' });
      return;
    }
    const patch = req.body || {};
    const next: FollowUp = {
      ...followUps[idx],
      ...patch,
    };
    if (patch.status === 'COMPLETED' && !next.completedAt) {
      next.completedAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
    }
    followUps[idx] = next;
    res.json({ followUp: next });
  });

  // --- Agents API ---
  app.get('/api/agents', authMiddleware, (_req, res) => {
    res.json({ agents });
  });

  app.post('/api/agents', authMiddleware, (req, res) => {
    const b = req.body || {};
    if (!b.name || !b.email) {
      res.status(400).json({ error: 'Agent name and email are required.' });
      return;
    }
    const newAgent: Agent = {
      id: `ag-user-${Date.now()}`,
      name: String(b.name),
      email: String(b.email),
      phone: String(b.phone || '+971 50 000 0000'),
      role: b.role || 'REAL_ESTATE_AGENT',
      team: String(b.team || 'Luxury Waterfront'),
      specialties: Array.isArray(b.specialties) ? b.specialties : ['Apartment'],
      areas: Array.isArray(b.areas) ? b.areas : ['Dubai Marina'],
      maxLeads: Number(b.maxLeads || 14),
      activeLeads: 0,
      conversionRate: 0,
      avgResponseTime: '—',
      status: 'ACTIVE',
      joinedAt: new Date().toISOString().slice(0, 10),
      reraNumber: String(b.reraNumber || 'BRN-PENDING'),
    };
    agents.push(newAgent);
    res.status(201).json({ agent: newAgent });
  });

  app.patch('/api/agents/:id', authMiddleware, (req, res) => {
    const idx = agents.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Agent not found.' });
      return;
    }
    agents[idx] = { ...agents[idx], ...(req.body || {}) };
    res.json({ agent: agents[idx] });
  });

  // --- Assignments API ---
  app.get('/api/assignments', authMiddleware, (_req, res) => {
    res.json({ assignments });
  });

  app.post('/api/assignments/batch', authMiddleware, (req: AuthedRequest, res) => {
    const pairs = Array.isArray(req.body?.assignments) ? req.body.assignments : [];
    const reason = String(req.body?.reason || 'Batch assignment');
    const method = (req.body?.method || 'MANUAL') as AssignmentRecord['method'];
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');

    for (const pair of pairs) {
      const lead = leads.find((l) => l.id === pair.leadId);
      const nextAgent = agents.find((a) => a.id === pair.agentId);
      if (!lead || !nextAgent) continue;
      const oldAgent = agents.find((a) => a.id === lead.agentId);
      if (oldAgent && oldAgent.activeLeads > 0) oldAgent.activeLeads -= 1;
      const prevName = lead.agentName || 'Unassigned';
      lead.agentId = nextAgent.id;
      lead.agentName = nextAgent.name;
      nextAgent.activeLeads += 1;
      assignments.unshift({
        id: `ASN-${Math.floor(110 + Math.random() * 880)}`,
        leadId: lead.id,
        leadName: lead.name,
        fromAgent: prevName,
        toAgent: nextAgent.name,
        assignedBy: req.user?.name || 'Manager',
        method,
        reason,
        timestamp: now,
      });
    }
    res.json({ leads, agents, assignments });
  });

  // --- Conversations & Real Gemini AI Chat (UI-07) ---
  app.get('/api/conversations', authMiddleware, (_req, res) => {
    res.json({ conversations });
  });

  app.patch('/api/conversations/:id', authMiddleware, (req, res) => {
    const idx = conversations.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    conversations[idx] = { ...conversations[idx], ...(req.body || {}) };
    res.json({ conversation: conversations[idx] });
  });

  app.post('/api/ai/chat', authMiddleware, async (req, res) => {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      dotenv.config({ override: true });
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Add your Gemini API key in Secrets to power live AI lead qualification.',
      });
      return;
    }

    const conversationId = String(req.body?.conversationId || '');
    const userMessage = String(req.body?.message || '').trim();
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv || !userMessage) {
      res.status(400).json({ error: 'Valid conversationId and message are required.' });
      return;
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const pendingUserMsg = {
      id: `cm-${Date.now()}`,
      sender: 'USER' as const,
      text: userMessage,
      timestamp: nowTime,
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const historyText = [...conv.messages, pendingUserMsg]
        .slice(-10)
        .map((m) => `${m.sender}: ${m.text}`)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `You are ${agencySettings.chatbot.botName} for ${agencySettings.general.agencyName} in Dubai, UAE.
Respond warmly, concisely (2-3 sentences max), and ask one helpful qualifying question if any buyer criteria (location, property type, budget in AED, bedrooms, timeline, cash vs mortgage) is missing.
Also extract/update structured lead criteria from the conversation so far, and compute a realistic 0-100 qualification score.

Visitor Name: ${conv.visitorName}
Channel: ${conv.channel}
Current Extracted Info: ${JSON.stringify(conv.extracted)}
Conversation History:
${historyText}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              qualificationScore: { type: Type.INTEGER },
              extracted: {
                type: Type.OBJECT,
                properties: {
                  intent: { type: Type.STRING },
                  propertyType: { type: Type.STRING },
                  location: { type: Type.STRING },
                  budget: { type: Type.STRING },
                  bedrooms: { type: Type.STRING },
                  timeline: { type: Type.STRING },
                  paymentType: { type: Type.STRING },
                },
                required: [
                  'intent',
                  'propertyType',
                  'location',
                  'budget',
                  'bedrooms',
                  'timeline',
                  'paymentType',
                ],
              },
            },
            required: ['reply', 'qualificationScore', 'extracted'],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        throw new Error('Empty AI response.');
      }
      const parsed = JSON.parse(rawText) as {
        reply: string;
        qualificationScore: number;
        extracted?: Partial<ChatbotConversation['extracted']>;
      };

      const aiTime = new Date().toTimeString().slice(0, 5);
      conv.messages.push(pendingUserMsg, {
        id: `cm-ai-${Date.now()}`,
        sender: 'AI',
        text: parsed.reply,
        timestamp: aiTime,
      });
      conv.lastMessageAt = 'Just now';
      conv.extracted = {
        ...conv.extracted,
        ...(parsed.extracted || {}),
      };
      conv.score = Math.max(0, Math.min(100, Number(parsed.qualificationScore) || conv.score));
      if (conv.score >= agencySettings.chatbot.autoHandoffScore) {
        conv.status = 'HANDOFF_REQUESTED';
      } else {
        conv.status = 'AI_QUALIFYING';
      }

      res.json({ conversation: conv });
    } catch (err) {
      console.error('Gemini AI chat error:', err);
      res.status(502).json({
        error: 'Failed to generate AI qualification response. Please retry shortly.',
      });
    }
  });

  // --- Agency Settings API (UI-12) ---
  app.get('/api/settings', authMiddleware, (_req, res) => {
    res.json({ settings: agencySettings });
  });

  app.put('/api/settings', authMiddleware, (req, res) => {
    const next = req.body as Partial<AgencySettingsState>;
    if (!next) {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }
    if (next.qualification) {
      const sum =
        Number(next.qualification.weightBudget) +
        Number(next.qualification.weightTimeline) +
        Number(next.qualification.weightIntent) +
        Number(next.qualification.weightReadiness) +
        Number(next.qualification.weightProfile);
      if (sum !== 100) {
        res.status(400).json({
          error: `Qualification factor weights must sum to 100% (currently ${sum}%).`,
        });
        return;
      }
    }
    agencySettings = {
      ...agencySettings,
      ...next,
      general: { ...agencySettings.general, ...(next.general || {}) },
      profile: { ...agencySettings.profile, ...(next.profile || {}) },
      team: { ...agencySettings.team, ...(next.team || {}) },
      leads: { ...agencySettings.leads, ...(next.leads || {}) },
      chatbot: { ...agencySettings.chatbot, ...(next.chatbot || {}) },
      qualification: { ...agencySettings.qualification, ...(next.qualification || {}) },
      assignment: { ...agencySettings.assignment, ...(next.assignment || {}) },
      notifications: { ...agencySettings.notifications, ...(next.notifications || {}) },
      integrations: { ...agencySettings.integrations, ...(next.integrations || {}) },
      security: { ...agencySettings.security, ...(next.security || {}) },
    };
    res.json({ settings: agencySettings });
  });

  // --- Platform Admin API (UI-13, UI-14, UI-15) ---
  app.get('/api/platform/overview', authMiddleware, requirePlatformAdmin, (_req, res) => {
    res.json({
      agencies: platformAgencies,
      users: platformUsers,
      auditLogs,
      healthServices,
      alerts: platformAlerts,
    });
  });

  app.post('/api/platform/health-check', authMiddleware, requirePlatformAdmin, (_req, res) => {
    healthServices = healthServices.map((svc) => ({
      ...svc,
      latencyMs:
        svc.id === 'svc-5'
          ? Math.floor(180 + Math.random() * 140)
          : Math.floor(35 + Math.random() * 130),
      status: svc.id === 'svc-5' ? 'OPERATIONAL' : svc.status,
      lastChecked: 'Just now',
    }));
    res.json({ healthServices });
  });

  app.patch('/api/platform/alerts/:id', authMiddleware, requirePlatformAdmin, (req, res) => {
    const alert = platformAlerts.find((a) => a.id === req.params.id);
    if (!alert) {
      res.status(404).json({ error: 'Alert not found.' });
      return;
    }
    alert.acknowledged = Boolean(req.body?.acknowledged ?? true);
    res.json({ alert });
  });

  app.post('/api/platform/agencies', authMiddleware, requirePlatformAdmin, (req: AuthedRequest, res) => {
    const b = req.body || {};
    if (!b.name || !b.adminEmail) {
      res.status(400).json({ error: 'Agency name and admin email are required.' });
      return;
    }
    const created: PlatformAgency = {
      id: `ag-${String(platformAgencies.length + 1).padStart(2, '0')}`,
      name: String(b.name),
      plan: b.plan || 'Growth',
      city: String(b.city || 'Dubai'),
      reraOrn: String(b.reraOrn || 'ORN-NEW'),
      status: b.status || 'ACTIVE',
      agentsCount: Number(b.agentsCount || 5),
      leadsCount: 0,
      aiChatsMonth: 0,
      mrrAed: b.plan === 'Enterprise' ? 14500 : b.plan === 'Growth' ? 7900 : 3500,
      adminEmail: String(b.adminEmail),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    platformAgencies.unshift(created);
    auditLogs.unshift({
      id: `LOG-${Math.floor(910 + Math.random() * 80)}`,
      actor: req.user?.name || 'Platform Admin',
      action: 'AGENCY_CREATED',
      target: `${created.name} (${created.id})`,
      category: 'AGENCY',
      severity: 'INFO',
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' GST',
      details: `Provisioned ${created.plan} plan tenant.`,
    });
    res.status(201).json({ agency: created });
  });

  app.patch('/api/platform/agencies/:id', authMiddleware, requirePlatformAdmin, (req: AuthedRequest, res) => {
    const idx = platformAgencies.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Agency not found.' });
      return;
    }
    const prev = platformAgencies[idx];
    const patch = req.body || {};
    platformAgencies[idx] = { ...prev, ...patch };
    if (patch.status && patch.status !== prev.status) {
      auditLogs.unshift({
        id: `LOG-${Math.floor(910 + Math.random() * 80)}`,
        actor: req.user?.name || 'Platform Admin',
        action: patch.status === 'SUSPENDED' ? 'AGENCY_SUSPENDED' : 'AGENCY_ACTIVATED',
        target: `${prev.name} (${prev.id})`,
        category: 'AGENCY',
        severity: patch.status === 'SUSPENDED' ? 'WARNING' : 'INFO',
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' GST',
        details: String(patch.suspensionReason || 'Status updated by Platform Admin.'),
      });
    }
    res.json({ agency: platformAgencies[idx] });
  });

  app.post('/api/platform/users', authMiddleware, requirePlatformAdmin, (req: AuthedRequest, res) => {
    const b = req.body || {};
    if (!b.name || !b.email) {
      res.status(400).json({ error: 'Name and email are required.' });
      return;
    }
    const agency = platformAgencies.find((a) => a.id === b.agencyId);
    const created: PlatformUser = {
      id: `pu-${Date.now()}`,
      name: String(b.name),
      email: String(b.email),
      role: b.role || 'REAL_ESTATE_AGENT',
      agencyId: agency?.id || 'ag-01',
      agencyName: agency?.name || 'OMRAYA Prime Properties',
      status: b.status || 'ACTIVE',
      lastLogin: 'Never logged in',
      mfaEnabled: Boolean(b.mfaEnabled),
    };
    platformUsers.unshift(created);
    auditLogs.unshift({
      id: `LOG-${Math.floor(910 + Math.random() * 80)}`,
      actor: req.user?.name || 'Platform Admin',
      action: 'USER_PROVISIONED',
      target: `${created.name} (${created.email})`,
      category: 'USER',
      severity: 'INFO',
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' GST',
      details: `Assigned role ${created.role} in ${created.agencyName}.`,
    });
    res.status(201).json({ user: created });
  });

  app.patch('/api/platform/users/:id', authMiddleware, requirePlatformAdmin, (req: AuthedRequest, res) => {
    const idx = platformUsers.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const prev = platformUsers[idx];
    const patch = req.body || {};
    platformUsers[idx] = { ...prev, ...patch };
    if (patch.status && patch.status !== prev.status) {
      auditLogs.unshift({
        id: `LOG-${Math.floor(910 + Math.random() * 80)}`,
        actor: req.user?.name || 'Platform Admin',
        action: `USER_${patch.status}`,
        target: `${prev.name} (${prev.email})`,
        category: 'SECURITY',
        severity: patch.status === 'SUSPENDED' ? 'CRITICAL' : 'INFO',
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' GST',
        details: String(patch.statusReason || 'Account status modified by Platform Admin.'),
      });
    }
    res.json({ user: platformUsers[idx] });
  });

  // --- Vite Dev Middleware or Static Production Build ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Fallback check if dist missing in edge cases
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Unexpected server error.' });
    }
  });

  // Verify fs imported cleanly
  void fs.existsSync;

  const HOST = process.env.HOST;
  const onListen = () => {
    console.log(`OMRAYA server listening on http://localhost:${PORT}`);
  };

  if (HOST) {
    app.listen(PORT, HOST, onListen);
  } else {
    app.listen(PORT, onListen);
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
