# HandoffAI — Setup Guide

Voice-first ER nursing handoff tool powered by Gemini AI, with I-PASS/SBAR handoff briefs, ElevenLabs text-to-speech, and full shift audit tracking.

---

## Prerequisites

- **Node.js** 18+ and **pnpm** installed
- A **Supabase** project (free tier works)
- A **Google Cloud** project with OAuth credentials
- A **Gemini API** key (Google AI Studio)
- An **ElevenLabs** API key (free tier or Starter plan — optional, for audio briefs)

---

## 1. Clone and Install

```bash
git clone <your-repo-url> handoffAI
cd handoffAI
pnpm install
```

---

## 2. Set Up Supabase

### 2a. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your **Project URL** and **anon public key** from Settings > API
3. Note your **service_role key** from Settings > API (keep this secret)

### 2b. Run the Database Migration

Option A — Using Supabase CLI (recommended for local dev):

```bash
# Install Supabase CLI if you haven't
brew install supabase/tap/supabase

# Link to your project
supabase link --project-ref <your-project-ref>

# Push the migration
supabase db push
```

Option B — Using the Supabase SQL Editor:

1. Go to your Supabase dashboard > SQL Editor
2. Copy the contents of `supabase/migrations/20260302000000_handoffai_schema.sql`
3. Paste and run it

This creates 5 tables:

| Table | Purpose |
|---|---|
| `nurses` | Auto-populated from Google Auth on first login |
| `shifts` | Tracks shift start/end, unit, linked to nurse |
| `patients` | Patient records with Gemini-generated `card_data` JSONB |
| `patient_updates` | Append-only log of every patient update with nurse attribution |
| `handoff_logs` | Full audit trail: who gave/received handoff, patients, brief text, audio |

Plus triggers for auto-creating nurse profiles and auto-updating timestamps, indexes for performance, and Row-Level Security policies so nurses only see their own data.

---

## 3. Set Up Google OAuth

### 3a. Create Google Cloud Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or use existing)
3. Go to **APIs & Services > Credentials**
4. Click **Create Credentials > OAuth client ID**
5. Application type: **Web application**
6. Authorized redirect URIs — add both:
   - `http://localhost:54321/auth/v1/callback` (local Supabase)
   - `https://<your-project-ref>.supabase.co/auth/v1/callback` (production Supabase)
7. Copy the **Client ID** and **Client Secret**

### 3b. Enable Google Provider in Supabase

1. Go to your Supabase dashboard > Authentication > Providers
2. Enable **Google**
3. Paste your Client ID and Client Secret
4. Save

---

## 4. Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Create an API key
3. Copy it

---

## 5. Get an ElevenLabs API Key (Optional)

This is only needed for the "Listen to Brief" audio feature on the handoff page. The app works fine without it.

1. Go to [ElevenLabs](https://elevenlabs.io/) and create an account
2. Go to your profile > API Keys
3. Copy your API key

Free tier gives you 10,000 characters/month. Starter plan ($5/mo) gives more.

---

## 6. Create Environment Variables

Create a `.env.local` file in the project root:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-anon-key
SUPABASE_SERVICE_ROLE_KEY=eyJ...your-service-role-key

# Gemini AI
GEMINI_API_KEY=AI...your-gemini-key

# Google OAuth (also configured in Supabase dashboard)
GOOGLE_CLIENT_ID=123456789.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...

# ElevenLabs (optional — for audio handoff briefs)
ELEVENLABS_API_KEY=sk_...your-elevenlabs-key
```

---

## 7. Run the App

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). You'll be redirected to the login page.

---

## How It Works

### First-Time Login

1. Click **Sign in with Google** on the login page
2. A nurse profile is auto-created in the database from your Google account
3. You're redirected to the dashboard

### Starting a Shift

1. On the dashboard, a dialog prompts you to **Start Shift**
2. Enter your unit (e.g., "ER", "ICU") and click Start
3. The top bar shows a green dot with your shift info

### Adding Patients

1. Click **New Patient** in the dashboard or sidebar
2. Either **type** a free-form patient description or tap the **mic button** to speak it
3. Example: *"67 year old male, chest pain radiating to left arm, diaphoretic, BP 160/90, gave aspirin 325mg and nitro, EKG ordered, cardiology consult pending"*
4. Click **Generate Card** — Gemini processes the input in ~3 seconds
5. A structured patient card is created with:
   - ESI triage level (1-5) with rationale
   - Escalation alerts (STEMI, sepsis, stroke flags)
   - Medications with dose, route, time, interaction flags
   - Pending actions (labs, imaging, consults)
   - SBAR and I-PASS structured documentation
   - Cleaned-up nurse narrative

### Viewing and Updating Patients

- Click any patient card on the dashboard to see the full detail view
- Click **Update** to add new information (voice or text)
- Click **Discharge** or **Transfer** to change patient status
- All updates are logged with timestamps and nurse attribution

### Generating Handoff Briefs

1. Go to the **Handoff** page via the sidebar
2. Select which patients to include (all active patients are pre-selected)
3. Optionally select the **receiving nurse** from the dropdown
4. Click **Generate Handoff Brief** — Gemini creates I-PASS + SBAR narratives
5. For each patient you get: illness severity, summary, action items, watch-for items, and a full SBAR narrative
6. Actions available:
   - **Copy** — copies the brief text to clipboard
   - **Print** — opens print dialog (print-optimized CSS)
   - **Listen to Brief** — generates realistic audio via ElevenLabs (requires API key)
7. Complete the **Synthesis Confirmation** checklist (I-PASS "S")
8. Click **Complete Handoff** to log it to the audit trail

### Reviewing Shift History

- Go to the **Shifts** page via the sidebar
- See all past and current shifts with start/end times, duration, patient counts
- Expand any shift to see:
  - All patients seen during that shift
  - All handoffs given/received
  - Who gave the handoff, who received it, timestamps
  - Full brief text (expandable)
  - Audio playback (if generated)
  - Whether synthesis was confirmed

---

## Project Structure

```
src/
├── app/
│   ├── layout.tsx                    # Root layout (fonts, theme, toaster)
│   ├── login/page.tsx                # Google OAuth login
│   ├── auth/callback/route.ts        # OAuth callback handler
│   ├── (main)/
│   │   ├── layout.tsx                # Sidebar, header, auth guard, shift state
│   │   ├── dashboard/page.tsx        # Patient card grid
│   │   ├── patient/
│   │   │   ├── new/page.tsx          # Voice/text input for new patients
│   │   │   └── [id]/page.tsx         # Patient detail view
│   │   ├── handoff/page.tsx          # Handoff brief generator
│   │   └── shifts/page.tsx           # Shift history and audit trail
│   └── api/
│       ├── patient/create/route.ts   # Create patient via Gemini
│       ├── patient/update/route.ts   # Update patient via Gemini
│       ├── patients/route.ts         # List patients for shift
│       ├── handoff/generate/route.ts # Generate handoff brief via Gemini
│       ├── handoff/log/route.ts      # Log completed handoff
│       ├── shift/start/route.ts      # Start a shift
│       ├── shift/end/route.ts        # End a shift
│       ├── shift/history/route.ts    # Fetch shift history + handoffs
│       └── tts/route.ts              # ElevenLabs text-to-speech
├── components/
│   ├── app-sidebar.tsx               # Notion-style collapsible sidebar
│   ├── audio-player.tsx              # Inline audio player with speed controls
│   ├── esi-badge.tsx                 # Color-coded ESI level badge
│   ├── escalation-alert.tsx          # Clinical escalation alert banner
│   ├── mic-button.tsx                # Pulsing microphone button
│   ├── patient-card.tsx              # Dashboard patient card
│   ├── theme-toggle.tsx              # Dark/light mode toggle
│   └── ui/                           # shadcn/ui components (18 total)
├── hooks/
│   ├── use-shift.ts                  # Shift state management
│   ├── use-speech-recognition.ts     # Web Speech API wrapper
│   └── use-mobile.ts                 # Mobile detection
├── lib/
│   ├── supabase/
│   │   ├── client.ts                 # Browser Supabase client
│   │   ├── server.ts                 # Server Supabase client (cookies)
│   │   └── middleware.ts             # Auth session refresh middleware
│   └── utils.ts                      # cn() utility
├── types/
│   └── index.ts                      # PatientCard, SBAR, IPASS, ESI types
├── utils/
│   └── gemini.ts                     # Gemini extraction + handoff prompts
├── middleware.ts                      # Next.js auth middleware
└── styles/
    └── globals.css                    # Tailwind + shadcn theme variables

supabase/
├── config.toml                       # Supabase config with Google OAuth
├── migrations/
│   └── 20260302000000_handoffai_schema.sql  # Full database schema
└── seed.sql
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| UI | shadcn/ui (New York style), Tailwind CSS v4, Framer Motion |
| Database | Supabase (PostgreSQL) with Row-Level Security |
| Auth | Supabase Auth + Google OAuth |
| AI | Google Gemini 2.5 Flash |
| TTS | ElevenLabs REST API |
| Voice Input | Web Speech API (Chrome native) |
| Icons | Lucide React |
| Fonts | Geist Sans, Geist Mono |

---

## Troubleshooting

**"No active shift" on every page** — Click the dashboard, the Start Shift dialog should appear. If not, check your Supabase connection.

**Google sign-in redirect fails** — Make sure your redirect URI in Google Cloud Console matches exactly: `https://<ref>.supabase.co/auth/v1/callback`

**Gemini returns errors** — Verify your `GEMINI_API_KEY` is valid and has access to the `gemini-2.5-flash` model.

**Audio brief button shows error** — The `ELEVENLABS_API_KEY` is either missing or invalid. This feature is optional.

**Voice input not working** — Web Speech API only works in Chrome/Edge. Other browsers show text-only input.
