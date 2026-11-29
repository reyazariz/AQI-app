# IRIS AI — Environmental Intelligence & Clean-Air Decision Platform

**Repository:** https://github.com/reyazariz/AQI-app  
**Stack:** Next.js 16 (App Router & Turbopack), React 19, TypeScript 5, Tailwind CSS v4, Framer Motion, Recharts.

---

## Executive Overview

**IRIS AI** is an environmental intelligence platform engineered to help households, communities, and commuters understand atmospheric conditions, calculate personal pollution exposure, optimize indoor environments, simulate policy or lifestyle scenarios, and take data-driven preventive actions.

The platform distinguishes itself by strictly separating:
1. **Measured Observations:** Live or cached physical sensor and atmospheric data.
2. **Regional Model Estimates:** Copernicus/CAMS atmospheric simulation curves from the Open-Meteo API.
3. **Engineering Calculations:** AHAM-standard Clean Air Delivery Rate (CADR) room calculations and EPA commute emission models.
4. **Hypothetical Simulations:** Parametric community "What-If" emission scenarios.
5. **AI Vision & Language Intelligence:** Gemini 2.5 Flash / Flash Lite models for contextual reasoning and room photo diagnostics via secure server-side proxies.

---

## Architecture & Core Modules

```
┌─────────────────────────────────────────────────────────────┐
│                     IRIS AI Web Client                      │
│      Liquid Glass UI • Theme Tokens • Accessible ARIA       │
└──────────────┬───────────────────────────────┬──────────────┘
               │                               │
        Client State (LocalStorage)            │ REST / SSE API
               │                               ▼
┌──────────────┴───────────────┐ ┌─────────────────────────────┐
│ - Household Profile Twin     │ │ /api/chat (SSE Server Proxy)│
│ - Family Participation Score │ │ /api/environment (Open-Met)│
│ - Moderated Community Reports│ │ /api/exposure (OSRM Engine) │
│ - Cached Environmental State │ │ /api/indoor (Vision/CADR)   │
└──────────────────────────────┘ │ /api/simulate (EPA Model)   │
                                 └──────────────┬──────────────┘
                                                │
                                                ▼
                                 ┌─────────────────────────────┐
                                 │ Upstream Providers:         │
                                 │ - Open-Meteo AQ & Weather   │
                                 │ - OpenStreetMap & OSRM      │
                                 │ - Google Gemini 2.5 Flash   │
                                 └─────────────────────────────┘
```

### 1. Live Environmental Overview (`OverviewDashboard.tsx`)
- Displays live composite AQI, PM2.5, PM10, NO2, O3, CO, ambient temperature, humidity, wind speed, and atmospheric trends.
- Clarifies that regional forecasts are derived from atmospheric dispersion models rather than speculative sensors.
- Interactive pollutant breakdown and 24-hour / 7-day trend charts powered by Recharts with high-contrast light-theme styling.

### 2. AI Clean Air Twin (`CleanAirTwin.tsx`)
- Dynamically generates between **4 and 8 proactive daily tasks** calibrated to real-time AQI thresholds, family profile (family size, home architecture, commute mode, and sensitive member flags).
- Recalculates dynamically when environmental thresholds transition across EPA air quality bands (e.g., from morning inversions to afternoon solar ventilation windows).

### 3. Personal Exposure Map & Commute Routing (`ExposureMap.tsx`, `LeafletExposureCanvas.tsx`)
- Interactive canvas map with smooth pan, zoom (levels 9–16), station inspection, and layer filtering (`All`, `Routes`, `Stations`, `Hotspots`).
- Uses real OpenStreetMap road networks and OSRM (Open Source Routing Machine) to calculate travel time, distance, and relative exposure indices across primary versus alternative low-smog routes.

### 4. Indoor Air Doctor & AI Vision (`IndoorAirDoctor.tsx`, `/api/indoor`)
- Room-level CADR (Clean Air Delivery Rate) calculator built on the AHAM / EPA 4–5 ACH (Air Changes per Hour) standard:  
  $$\text{CADR} \; (\text{m}^3/\text{h}) = \text{Room Volume} \; (\text{m}^3) \times \text{ACH}$$
- **Server-Side AI Vision Analysis:** Uploaded room photographs are validated, sanitized, and inspected by Google Gemini Vision server-side to detect dust reservoirs, blocked purifier intakes, and draft gaps.

### 5. What-If Scenario Engine (`WhatIfSimulator.tsx`, `/api/simulate`)
- Mathematical emissions reduction model based on EPA/IPCC reference vehicle fleet emission factors:
  - Car commute baseline: 0.192 kg CO2/km, 0.018 g PM2.5/km, 0.22 g NOx/km.
  - Vehicle idling factor: 0.031 kg CO2/min.
- Strictly bounds inputs (0–100% adoption, positive household counts) preventing NaN or infinite calculations. Results are clearly designated as direct tailpipe reductions rather than immediate 1:1 ambient AQI reductions.

### 6. Family Participation Tracker & Community Network (`FamilyDashboard.tsx`, `CommunityNetwork.tsx`)
- Tracks household verified clean-air actions across transport, energy, indoor hygiene, and community reporting.
- Persists user reports, challenges, and member scores reliably in browser local storage, backed by an optional PostgreSQL / Supabase migration schema (`supabase/schema.sql`).

---

## Security Hardening

- **Zero Client-Side Key Exposure:** All Google Gemini requests are handled strictly server-side (`/api/chat`, `/api/indoor`). Browser network calls never include API keys in query parameters, headers, or body payloads. No secrets are stored in `localStorage`.
- **Request Body Size Limits & Input Sanitization:** All API routes enforce maximum body size bounds (e.g. 128 KB for chat, 7 MB for photo vision payloads) and validate input shapes prior to processing.
- **Upstream Timeouts & Sanitized Error Responses:** Outbound calls to upstream providers (Gemini, Open-Meteo, OSRM) enforce strict AbortController timeouts (8–10s) and catch all exceptions, preventing internal traces and raw upstream errors from leaking to users.
- **In-Memory Rate Limiting:** `/api/chat` enforces single-instance IP-level rate limiting (30 requests/minute) to mitigate flood abuse. (Note: For distributed multi-region deployments, an external store like Redis is recommended).

---

## Testing & Quality Assurance

The repository includes a comprehensive, automated test suite:

```bash
# Run the automated unit and integration tests
npm run test
```

### Verified Test Suites (39 Automated Tests across 8 Suites):
1. `tests/api-security.test.mjs`: Stream-based byte counting, Content-Length limits, chunk cancellation, payload validation, spoofed IP header rejection, trusted proxy isolation, `BoundedRateLimiter` memory bounding, `createManagedStream` lifecycle timeouts, and runtime dataset sanitization.
2. `tests/aqi-utils.test.mjs`: EPA AQI category bands, high-contrast color token mapping, null/invalid value safety, and timestamp formatting.
3. `tests/environmental.test.mjs`: Preset city coordinate bounds, global lat/lng range validation, paired coordinate enforcement, fallback resolution, 24h & 7d trend structure, and transparent offline simulation disclosures.
4. `tests/simulator.test.mjs`: Parameter clamping, zero-adoption baselines, maximum adoption bounds, household scaling, non-overlapping displacement, and NaN/Infinity sanitization.
5. `tests/indoor-doctor.test.mjs`: Room volume sanitization, AHAM CADR calculation, smog-dependent ventilation rules, MIME type checks, and 7MB base64 size caps.
6. `tests/twin.test.mjs`: Dynamic schedule expansion, sensitive member protocol activation, and severe AQI response.
7. `tests/exposure.test.mjs`: Distinction between live atmospheric models and demo fallbacks; relative exposure index calculation.
8. `tests/chat-qa.test.mjs`: Offline zero-latency local question catalog verification and deterministic health safety checks.

---

## Local Setup & Development

### Prerequisites
- Node.js 18.17+ or 20+ (Node.js 22+ recommended)
- npm 9+

### Installation & Run
```bash
# Clone the repository
git clone https://github.com/reyazariz/AQI-app.git
cd AQI-app

# Install dependencies
npm install

# Run automated tests (39 tests)
npm run test

# Run ESLint
npm run lint

# Run development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build
```bash
npm run build
npm run start
```

---

## Environment Variables (Optional)

Create a `.env.local` file in the project root:

```env
# Optional: Server-side Google Gemini API Key for AI Assistant & Vision analysis
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Server-side OpenAI API Key
OPENAI_API_KEY=your_openai_api_key_here

# Optional: Set to true if deployed behind a trusted reverse proxy (e.g. Cloudflare, Vercel, AWS ALB)
TRUST_PROXY=true
```

*Note: IRIS AI operates completely out of the box with full functionality even without API keys via Open-Meteo live atmospheric modeling and built-in local clean-air intelligence.*
