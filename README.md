# IRIS AI — Personal Clean Air Intelligence Platform

> **"Don't just monitor the air. Make every breath count."**

IRIS AI is an AI-powered personal and community clean-air intelligence web platform designed to help families, professionals, and vulnerable individuals navigate winter smog, poor indoor air quality, and urban air pollution. 

Instead of merely displaying numbers, IRIS AI provides actionable context: what is happening, what to do differently today, how to optimize indoor environments, and how individual habits aggregate into community emissions reductions.

---

## 🌟 Key Features

1. **Live Air Quality Overview Dashboard**
   - Real-time verified multi-pollutant monitoring: AQI, PM2.5, PM10, NO2, O3, CO, temperature, humidity, and wind speed.
   - Interactive pollutant cards with biological context, WHO guideline comparisons, and 24-hour/7-day trend visualizations.
   - Live GPS geolocation button & instant worldwide city search via OpenStreetMap Nominatim.

2. **AI Clean Air Twin**
   - Personalized digital twin adapting daily morning-to-night schedules based on household demographics, commute styles, purifier availability, and hourly forecast smog curves.
   - Interactive status toggles (*Completed*, *Skipped*, *Irrelevant*) to track habit adaptation.

3. **Personal Pollution Exposure Map**
   - Interactive OpenStreetMap and OSRM multi-route engine.
   - Compares commute routes side-by-side, analyzing relative pollution exposure and recommending cleaner transit choices.

4. **Indoor Air Doctor**
   - Interactive diagnostic engine computing exact room cubic volumes and required **CADR (Clean Air Delivery Rate)** in m³/h for True HEPA (H13) filtration.
   - Room-by-room dust management and indoor pollutant source checklist.

5. **What-If Community Simulator**
   - Interactive neighbourhood environmental simulation quantifying weekly reductions in vehicle exhaust PM2.5 (g/week), avoided NOₓ, and CO₂ savings based on adoption of carpooling, zero engine idling, and transit switches.

6. **Clean Air Knowledge Base & Categorized Q&A**
   - **0ms Instant Local Answers**: Instant safety answers (*"Is it safe to go outside?"*, *"Can I jog?"*, *"Should I open windows?"*) evaluated directly from live local sensor data without external API delays.
   - **Custom AI Inquiry**: Integrated with Google Gemini (Flash / Flash Lite) with streaming SSE responses, instant abort/cancellation, and zero-thinking budget for rapid conversational answers.

7. **Family Sustainability Tracker & Dashboard**
   - Household gamified clean air scoring out of 100 with customizable member names, roles, and verified action logging.

8. **Insights, Analytics & Reports**
   - Interactive multi-layer charts (AreaChart, BarChart, PM2.5 vs PM10 comparison, and category radar graphs) with one-click printable clean-air audit summaries.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Turbopack, React 19)
- **Language**: TypeScript (Strict typing)
- **Styling**: Tailwind CSS, Selective Glassmorphism, Responsive Mobile/Desktop design
- **Data Visualizations**: Recharts
- **Animations & Micro-interactions**: Framer Motion, dynamic cursor glow follower, card hover elevations
- **Mapping & Geocoding**: OpenStreetMap Tiles, Leaflet Canvas Renderer, OSRM Routing API, Nominatim Geocoding API
- **Environmental Data**: Open-Meteo Air Quality & Weather API (no mandatory upstream keys required)
- **Generative AI**: Google Gemini API (`gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-3.8-flash`) / OpenAI fallback
- **Icons**: Lucide React

---

## 🚀 Quick Start / Local Setup (For Judges)

### 1. Prerequisites
- **Node.js**: v18.18+ (tested on Node v20+ / v22+)
- **Package Manager**: npm (or pnpm / yarn)

### 2. Clone and Install Dependencies
```bash
git clone <YOUR_REPOSITORY_URL>
cd AQIapp
npm install
```

### 3. Run the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Note on Environmental Data**: The application connects to live regional air quality data from Open-Meteo out of the box — **no API keys or setup required to explore all features, live data, maps, and local intelligence**.

### 4. (Optional) Connect AI Key for Custom Inquiries
To use the open-ended AI conversation in the Q&A Assistant:
1. Click the **Q&A Guide** button in the top bar or floating assistant icon.
2. Click **Connect Key** / **API Key**.
3. Paste a Google Gemini API Key (obtainable for free at [aistudio.google.com](https://aistudio.google.com/apikey)).
4. Keys are stored locally in your browser's `localStorage` and never committed or stored remotely.

### 5. Production Build Verification
To verify production build and type checking:
```bash
npm run build
npm start
```

---

## 📁 Repository Structure

```
AQIapp/
├── public/                 # Static assets & icons
├── src/
│   ├── app/
│   │   ├── api/            # Serverless API routes (chat, environment, exposure, geocode, etc.)
│   │   ├── globals.css     # Dark navy & charcoal aesthetic, interaction system
│   │   ├── layout.tsx      # Root layout & cursor glow script
│   │   └── page.tsx        # Main view controller & tab management
│   ├── components/
│   │   ├── assistant/      # Categorized Q&A & Gemini streaming assistant drawer
│   │   ├── community/      # Community alerts & verification network
│   │   ├── dashboard/      # Live AQI hero & environmental summary
│   │   ├── family/         # Household tracker & interactive AQI gauge
│   │   ├── indoor/         # Indoor Air Doctor CADR diagnostics
│   │   ├── insights/       # Analytics charts & reporting
│   │   ├── layout/         # Responsive navigation shell & city search
│   │   ├── map/            # Exposure map & OSRM route comparison
│   │   ├── settings/       # Household profile & API preferences
│   │   ├── simulator/      # What-If environmental impact modeler
│   │   └── twin/           # Clean Air Twin morning-to-night routine
│   ├── lib/
│   │   ├── services/       # Open-Meteo, OSRM routing, chat, instant answers
│   │   ├── store/          # Initial seed datasets & profile defaults
│   │   └── utils/          # AQI thresholds & color token utilities
│   └── types/              # Comprehensive TypeScript interfaces
├── supabase/
│   └── schema.sql          # Optional relational schema for persistent multi-user setup
├── .env.example            # Environment variable template
├── .gitignore              # Repository exclusions (ignores node_modules, .next, etc.)
└── package.json            # Scripts & project metadata
```

---

## 🛡️ Data Integrity & Safety Philosophy
- Never fabricates readings: Real-world measurements from verified regional monitoring grids are always labeled with sources and timestamps.
- Zero-hallucination indoor advice: Enforces physical clean-air rules (e.g. keeping windows closed when AQI > 100).
