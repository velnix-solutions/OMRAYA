# OMRAYA

**AI Lead Intelligence & Real Estate Brokerage CRM Platform for Dubai Brokerages**

OMRAYA is a full-stack, multi-role real estate CRM and AI lead-qualification platform built for Dubai brokerages and platform operators. It combines an automated Gemini-powered lead qualification chatbot, structured buyer-intent scoring, agent routing, follow-up workflows, and a platform-wide administration console behind an Express + React + TypeScript application.

---

## Key Capabilities

### Public & Authentication
- **Marketing Landing Page** with interactive demo request flow
- **Role-Based Authentication** with `scrypt` password hashing, HMAC-signed session tokens, agency registration, verification resend, and password recovery
- **Four User Roles**: `PLATFORM_ADMIN`, `AGENCY_ADMIN`, `SALES_MANAGER`, and `REAL_ESTATE_AGENT`

### Agency Workspace
- **Agency Dashboard**: Real-time pipeline KPIs, priority lead queues, and conversion summaries
- **Lead Management & Lead Details**: Full lead lifecycle (`NEW` → `QUALIFIED` → `CONTACTED` → `VIEWING_SCHEDULED` → `NEGOTIATION` → `WON` / `LOST` / `ARCHIVED`), notes, activity timeline, and 5-dimension score breakdown (budget, timeline, intent, readiness, profile)
- **AI Qualification Chatbot (`/api/ai/chat`)**: Server-side Gemini integration using structured JSON schema output to converse with prospective buyers, extract criteria (intent, property type, Dubai area, budget in AED, bedrooms, timeline, cash vs. mortgage), and compute a `0–100` qualification score
- **Lead Assignment & Agent Management**: Batch assignment workflows, agent capacity/status tracking, and assignment audit records
- **Follow-Up Management**: Scheduled calls, viewings, WhatsApp, and email follow-ups with status tracking
- **Reports, Analytics & Agency Settings**: Pipeline performance reporting and configurable agency/chatbot preferences

### Platform Admin Console
- **Platform Overview & Analytics**: Cross-agency growth, revenue/usage insights, and operational KPIs
- **Agency & User Management**: Tenant provisioning, plan/status governance, and platform user administration
- **AI Usage Monitoring & Integrations**: Token/model usage tracking and third-party integration oversight
- **System Health, Activity Logs, Support & Notifications**: Service health checks, platform alert resolution, audit log inspection, support ticket handling, and admin profile management

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Lucide React |
| **Backend** | Node.js, Express 4, `tsx`, `@google/genai`, `dotenv` |
| **Auth & Security** | Node `crypto` (`scryptSync` + `timingSafeEqual`), HMAC-SHA256 stateless session tokens |
| **Typography & Icons** | Albert Sans, Commissioner, Spline Sans Mono, Material Symbols Outlined |

---

## Project Structure

```text
OMRAYA/
├── design_omraya/                  # Static UI design references (ui_00 .. ui_24)
├── src/
│   ├── animations/                 # Motion presets, transitions, variants, and utilities
│   ├── components/
│   │   ├── Shell/                  # AgencyShell and PlatformAdminShell layouts
│   │   ├── motion/                 # AnimatedCard, AnimatedDrawer, AnimatedModal, etc.
│   │   └── BrandLogo.tsx
│   ├── context/
│   │   └── AppContext.tsx          # Client state, auth session, routing, and API actions
│   ├── pages/
│   │   ├── public/                 # LandingPage/
│   │   ├── auth/                   # LoginPage/, RegisterAgencyPage/, ForgotPasswordPage/
│   │   ├── agency/                 # AgencyDashboardPage/, LeadManagementPage/, ...
│   │   └── platform/               # PlatformAdminDashboardPage/, PlatformAgenciesPage/, ...
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── types.ts                    # Shared domain and API TypeScript types
├── server.ts                       # Express API server + Vite dev / static prod serving
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- **Node.js** `22+` and **npm**
- A **Gemini API key** (required for live `/api/ai/chat` responses)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and set your values:

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
# Optional overrides used by server.ts:
# PORT=3000
# SESSION_SECRET="replace_with_a_strong_random_secret"
```

### 3. Run in Development
Starts the Express API server with integrated Vite middleware on `http://0.0.0.0:3000`:

```bash
npm run dev
```

### 4. Typecheck & Production Build
```bash
npm run lint
npm run build
```

To serve the built application (`dist/`) in production mode (`NODE_ENV=production`):

```bash
npm start
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts `server.ts` via `tsx` with Vite dev middleware |
| `npm run build` | Builds the client bundle into `dist/` with Vite |
| `npm run preview` | Previews the production Vite build locally |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm start` | Runs `server.ts` with Node.js |
| `npm run clean` | Removes `dist` and `server.js` |

---

## API Overview

All application routes are served from [server.ts](./server.ts):

- **Health & Public**: `GET /api/health`, `POST /api/demo-request`
- **Authentication**: `POST /api/auth/login`, `POST /api/auth/demo`, `POST /api/auth/register-agency`, `POST /api/auth/forgot-password`, `POST /api/auth/resend-verification`, `GET /api/auth/session`, `POST /api/auth/logout`
- **Leads & Follow-ups**: `GET /api/leads`, `POST /api/leads`, `PATCH /api/leads/:id`, `POST /api/leads/:id/notes`, `GET /api/followups`, `POST /api/followups`, `PATCH /api/followups/:id`
- **Agents & Assignments**: `GET /api/agents`, `POST /api/agents`, `PATCH /api/agents/:id`, `GET /api/assignments`, `POST /api/assignments/batch`
- **AI Chatbot & Settings**: `GET /api/conversations`, `PATCH /api/conversations/:id`, `POST /api/ai/chat`, `GET /api/settings`, `PUT /api/settings`
- **Platform Admin (`PLATFORM_ADMIN` only)**: `GET /api/platform/overview`, `POST /api/platform/health-check`, `PATCH /api/platform/alerts/:id`, `POST /api/platform/agencies`, `PATCH /api/platform/agencies/:id`, `POST /api/platform/users`, `PATCH /api/platform/users/:id`

---

## Project Initiation & Planning

| Phase | Documentation |
| --- | --- |
| Business Analysis | [Business Analysis](https://app.notion.com/p/BUSINESS-ANALYSIS-43538280296480c4b0f5d21f3c080cf2?pvs=21) |
| Product Requirements | [Product Requirements](https://app.notion.com/p/RODUCT-REQUIREMENTS-435382802964809cacc3f6a2edb98bbf?pvs=21) |
| UI/UX Design | [UI/UX Design](https://app.notion.com/p/UI-UX-DESIGN-43538280296480dc8699c89632d907f4?pvs=21) |
| Software Architecture | [Software Architecture](https://app.notion.com/p/SOFTWARE-ARCHITECTURE-4353828029648052824fc026db7ca1da?pvs=21) |
| Development | [Development](https://app.notion.com/p/DEVELOPMENT-43538280296480098feac21e019ebee0?pvs=21) |
| Testing & QA | [Testing & QA](https://app.notion.com/p/TESTING-QA-43538280296480729329fe0367932d2e?pvs=21) |
| Operations & Maintenance | [Operations & Maintenance](https://app.notion.com/p/OPERATIONS-MAINTENANCE-435382802964803781afd10707a0d734?pvs=21) |
| Project Closure | [Project Closure](https://app.notion.com/p/PROJECT-CLOSURE-43538280296480deae9cf39144ed7804?pvs=21) |

