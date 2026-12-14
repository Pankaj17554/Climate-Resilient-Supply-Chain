# cropWise — Project Architecture, Tech Stack & Flow Guide

**cropWise** (*Post-Harvest Agri Marketplace & Decision Portal*) is a location-agnostic platform built
for any city, town, village, or GPS coordinate worldwide. It combines weather-driven spoilage
prediction, mandi vs. direct farm-gate profit math, a multilingual voice assistant (**Fasal Mitra**),
and a two-sided Farmer-to-Business marketplace with role-based access control and live Admin
transaction monitoring.

================================================================================
1. TECH STACK
================================================================================

| Layer             | Technologies & Libraries                                              | Purpose in Project                                                    |
| ----------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Frontend UI       | React, Vite (v8.4.2), Tailwind CSS v4, Lucide React                   | Responsive SPA with frosted-glass cards & split-card login UI         |
| Data Charts       | Recharts (AreaChart, BarChart, PieChart) + SVG Gauge                  | 14-day profit curves, batch comparisons, harvest mix & spoilage gauge |
| Typography        | Fraunces, Plus Jakarta Sans, Outfit, JetBrains Mono                   | Display headings, UI body, tabular numbers, and monospace IDs         |
| HTTP Client       | Axios (frontend/src/api/client.js)                                    | REST client with automatic JWT Bearer token interceptor               |
| Backend API       | Node.js (>=18), Express, CORS, dotenv                                 | REST server on port 5001 (avoids macOS AirPlay on port 5000)          |
| Auth & Security   | JWT (jsonwebtoken), Node crypto (scryptSync + timingSafeEqual)        | Salted password hashing, 24h JWT tokens, and RBAC route guards        |
| Database          | MongoDB + Mongoose (2dsphere index) + JSON Fallback Store             | Cloud/local DB with auto-fallback to backend/data/fallback-store.json |
| Spoilage Engine   | JS Simulation (spoilageSimulator.js) + optional Python FastAPI        | 47-crop decay model, weather/grade math, split optimizer & Plan B     |
| External APIs     | Open-Meteo (Geocoding & Forecast), Nominatim, Web Speech API          | Live weather, any-location search, GPS lookup, and voice assistant    |
| Hosting           | Vercel (frontend/vercel.json), Render (render.yaml)                   | Production SPA hosting on Vercel and Node API hosting on Render       |

================================================================================
2. PROJECT FOLDER STRUCTURE
================================================================================

Climate-Resilient-Supply-Chain/
├── render.yaml                            # Render Blueprint for backend web service
├── info.md                                # Architecture, tech stack & flow guide
├── README.md                              # Quick start & hosting instructions
├── .gitignore                             # Excludes .env, node_modules, dist, fallback JSON
│
├── backend/                               # Express API (:5001) — Render Root Directory
│   ├── .env                               # Local env variables (git-ignored)
│   ├── .env.example                       # Env template for Render / local setup
│   ├── package.json
│   └── src/
│       ├── server.js                      # Express app, CORS, route mounting & DB boot
│       ├── config/
│       │   └── database.js                # MongoDB connection + seedMongoIfEmpty()
│       ├── middleware/
│       │   └── authMiddleware.js          # signToken, requireAuth, requireRole
│       ├── models/                        # Mongoose Schemas
│       │   ├── User.js                    # Credentials, role, status & coordinates
│       │   ├── Batch.js                   # Harvest stock + 2dsphere coordinates index
│       │   ├── DemandAlert.js             # Buyer broadcast crop requests
│       │   ├── Quote.js                   # Direct farmer-to-buyer price offers
│       │   ├── PosOrder.js                # Buyer POS invoices & fee breakdowns
│       │   └── Transaction.js             # Unified audit ledger for Admin monitor
│       ├── controllers/
│       │   ├── authController.js          # Login, register, /me & demo accounts
│       │   ├── spoilageController.js      # POST /api/evaluate handler
│       │   ├── batchController.js         # Batch CRUD + Plan B rescue handler
│       │   ├── marketplaceController.js   # Alerts, quotes, POS checkout & my transactions
│       │   └── adminController.js         # KPI overview, user management & audit monitor
│       ├── routes/
│       │   ├── healthRoutes.js            # GET  /api/health
│       │   ├── authRoutes.js              # /api/auth/*
│       │   ├── batchRoutes.js             # /api/evaluate & /api/batches/*
│       │   ├── marketplaceRoutes.js       # /api/alerts, /quotes, /orders, /transactions/my
│       │   └── adminRoutes.js             # /api/admin/* (Admin role only)
│       └── services/
│           ├── dataStore.js               # Dual MongoDB / JSON store + Haversine distance
│           ├── passwordUtils.js           # scryptSync hash, timingSafeEqual & sanitizeUser
│           └── spoilageSimulator.js       # 47-crop simulation + optional FastAPI proxy
│
├── frontend/                              # React + Vite SPA — Vercel Root Directory
│   ├── .env                               # Local frontend env (git-ignored)
│   ├── .env.example                       # Env template for Vercel
│   ├── vercel.json                        # SPA rewrite rules
│   ├── vite.config.js                     # Vite + Tailwind v4 + /api proxy to :5001
│   ├── index.html                         # Google Fonts loader
│   └── src/
│       ├── App.jsx                        # Session restore, location/weather bar, role router
│       ├── main.jsx                       # React entry point
│       ├── api/
│       │   └── client.js                  # Axios client with JWT Bearer interceptor
│       ├── assets/
│       │   └── terrace-field.jpg          # Custom sunlit terraced farm illustration
│       ├── pages/
│       │   ├── LoginPage.jsx              # Split-card Login / Sign Up + Role & Demo picker
│       │   ├── FarmerDashboard.jsx        # Batches, gauge, charts, split math, alerts, buyers
│       │   ├── BuyerMarketplace.jsx       # Search/filters, POS cart, quotes & broadcast form
│       │   └── AdminDashboard.jsx         # Live counts, Transaction Monitor & User Directory
│       ├── components/
│       │   ├── FieldBackdrop.jsx          # Animated field + indigo-teal-coral aurora veil
│       │   └── VoiceAssistant.jsx         # Fasal Mitra multilingual voice & chat assistant
│       ├── data/
│       │   ├── cropCatalog.js             # 47 crops (26 veg, 12 fruits, 9 field) in 6 languages
│       │   └── locationService.js         # Open-Meteo Geocoding/Weather + local buyer generator
│       ├── locales/
│       │   ├── index.js                   # Language list & locale resolver
│       │   ├── en.js                      # English
│       │   ├── mr.js                      # Marathi
│       │   ├── hi.js                      # Hindi
│       │   ├── gu.js                      # Gujarati
│       │   ├── ta.js                      # Tamil
│       │   └── te.js                      # Telugu
│       └── styles/
│           └── globals.css                # Tailwind v4 @theme font tokens & glass animations
│
└── ml-service/                            # Optional FastAPI Service (:8000)
    ├── requirements.txt
    └── app/
        └── main.py                        # GET /health & POST /predict (47 crops + grade_mult)

================================================================================
3. OVERALL SYSTEM FLOW
================================================================================

  +------------------------+         Open-Meteo Geocoding / Forecast
  |  Browser / Mobile App  | ------------------------------------------> [Live Weather & GPS]
  |  (React + Vite :5173)  |
  +-----------+------------+
              |
              |  REST JSON + Authorization: Bearer <JWT>
              v
  +------------------------+
  | Express Backend :5001  |
  +-----------+------------+
              |
              v
  +------------------------+     401 / 403 if invalid token, wrong role,
  |    authMiddleware      |---> or suspended account
  +-----------+------------+
              |
              v
  +------------------------+     Optional Proxy     +-------------------------+
  |      Controllers       | ---------------------> | Python FastAPI (:8000)  |
  +-----------+------------+   (spoilageSimulator)  +-------------------------+
              |
              v
  +------------------------+
  |     dataStore.js       |
  +-----+------------+-----+
        |            |
   Connected      Offline
        |            |
        v            v
  [ MongoDB ]   [ JSON Store ]
  (2dsphere)    (fallback-store.json)

================================================================================
4. STEP-BY-STEP WORKFLOWS
================================================================================

4.1 Authentication & Role-Based Access Control (RBAC)
--------------------------------------------------------------------------------
  1. User opens LoginPage, selects Language + Location (GPS or City Search).
  2. User selects Role (Farmer/Seller, Buyer, or Admin) and enters Username + Password
     (or clicks "Sign Up" to create a new Farmer or Buyer account).
  3. Backend hashes/verifies password using scryptSync + timingSafeEqual.
  4. Backend checks:
       - Password matches stored salt:hash
       - Account role matches selected role
       - Account status is NOT "suspended"
  5. Backend issues a 24h JWT and strips passwordHash before sending user data.
  6. Protected routes enforce role rules via requireRole(...):
       - Farmer / Admin : Manage batches, rescue batches, supply demand alerts
       - Buyer  / Admin : Post demand alerts, checkout POS orders
       - Admin  only    : Overview KPIs, add/verify/suspend users, view all transactions

  Demo Accounts:
    * Farmer / Seller : ramesh / farmer123  (FARM-101) | sunita / farmer123 (FARM-102)
    * Buyer           : mehfil / buyer123   (BUY-201)  | dmart  / buyer123  (BUY-202)
    * Admin           : admin  / admin123   (ADM-001)

4.2 Universal Any-Location & Live Weather Flow
--------------------------------------------------------------------------------
  1. Tap GPS (navigator.geolocation + Nominatim reverse lookup) OR search any place
     via Open-Meteo Geocoding.
  2. Coordinates { lat, lon } trigger Open-Meteo Forecast to fetch live temperature_c,
     humidity_pct, and rain_prob.
  3. Batch distances (distanceKm) recalculate dynamically via Haversine formula, and
     localized Hotels, Malls, Restaurants & Societies are generated for that area.

4.3 Farmer Spoilage & Profit Decision Flow (FarmerDashboard)
--------------------------------------------------------------------------------
  1. Farmer selects or logs a harvest batch (from 47 crops) and picks storage type
     (Open 1.45x, Godown 0.92x, Cold Storage 0.34x), days (0–14), and freshness grade
     (Grade A 1.0x, Grade B 1.35x, Grade C 1.85x).
  2. POST /api/evaluate returns:
       - spoilage_pct & decision badge (SELL NOW / SELL 50% STORE 50% / STORE)
       - 0–14 day profit & spoilage curve (rendered in Recharts AreaChart)
       - Smart Split-Batch math (default 70% sell today / 30% store later)
       - Plan B Rescue alert when spoilage_pct >= 20% (value-add processing revenue)
  3. APMC Mandi vs. Direct Farm-Gate Calculator compares mandi fees (distance * ₹/km,
     APMC %, hamali) against zero-commission direct buyer sales.
  4. Farmer can tap "Supply Now" on live buyer alerts or "Send Direct Quote" to local buyers.

4.4 Buyer Marketplace, POS Billing & Admin Audit Flow
--------------------------------------------------------------------------------
  [Buyer] Search/Filter Batches --> Add to POS Cart --> Checkout (POST /api/orders)
             |                                                |
             v                                                v
    Subtotal + Delivery + ₹2/kg Crate + 1.5% Fee     Deducts Batch Stock
                                                              |
                                                              v
  [Admin] Live Transaction Monitor  <---  Logs TXN-... in Transaction Ledger
             ^
             |--- Also logs: Accepted Quotes (PATCH /api/quotes/:id)
             |--- Also logs: Alert Supplies  (POST  /api/alerts/:id/supply)
             +--- Also logs: Plan B Rescues  (POST  /api/batches/:id/rescue)

4.5 Multilingual UI & Fasal Mitra Voice Assistant
--------------------------------------------------------------------------------
  1. UI translates across 6 languages: English (en), Marathi (mr), Hindi (hi),
     Gujarati (gu), Tamil (ta), and Telugu (te).
  2. VoiceAssistant uses Web Speech API (SpeechRecognition) for voice input.
  3. Query language is auto-detected from Unicode script/keywords so replies match
     the spoken/typed question language regardless of UI language.
  4. Answers cover all 47 crops, crop comparisons, 70/30 splits, mandi transport
     charges, Plan B rescue, nearby buyers, and live weather via speechSynthesis.

================================================================================
5. API ENDPOINTS SUMMARY
================================================================================

| Method & Route                      | Access          | Description                                               |
| ----------------------------------- | --------------- | --------------------------------------------------------- |
| GET  /api/health                    | Public          | Backend service health check                              |
| POST /api/auth/login                | Public          | Username/UserID + Password + Role verification -> JWT     |
| POST /api/auth/register             | Public          | Self-registration for farmer and buyer roles -> JWT       |
| GET  /api/auth/me                   | Authenticated   | Restore active user session from JWT                      |
| POST /api/evaluate                  | Public          | Spoilage prediction, 0–14d curve, split & Plan B math     |
| GET  /api/batches                   | Public          | List batches with distance, search, category & delivery   |
| POST / PATCH / DELETE /api/batches  | farmer, admin   | Create, update, or remove harvest batches                 |
| POST /api/batches/:id/rescue        | farmer, admin   | Trigger Plan B processing rescue & log transaction        |
| GET / POST /api/alerts              | Auth / buyer    | View or broadcast crop quantity demand alerts             |
| POST /api/alerts/:id/supply         | farmer, admin   | Fulfill open buyer alert & log transaction                |
| GET / POST / PATCH /api/quotes      | Authenticated   | Send and accept/decline direct farm-to-buyer quotes       |
| GET / POST /api/orders              | Auth / buyer    | POS checkout (subtotal + delivery + ₹2/kg + 1.5% fee)     |
| GET  /api/transactions/my           | Authenticated   | Personal settled transactions for farmer or buyer         |
| GET  /api/admin/overview            | admin           | Live user, batch, quote, order & volume KPIs              |
| GET / POST / PATCH /api/admin/users | admin           | List, create, verify, or suspend user accounts            |
| GET  /api/admin/transactions        | admin           | Full filterable marketplace transaction audit monitor     |

================================================================================
6. LOCAL DEVELOPMENT & CLOUD HOSTING
================================================================================

Local Development:
  * Backend (:5001) : cd backend  && npm install && npm run dev
  * Frontend (:5173): cd frontend && npm install && npm run dev
  * Vite proxies /api requests to http://127.0.0.1:5001 via frontend/vite.config.js.

Hosting on Render (Backend) + Vercel (Frontend):
  * Render (Backend) :
      - Root Directory : backend
      - Build Command  : npm install
      - Start Command  : npm start
      - Health Check   : /api/health
      - Env Variables  : JWT_SECRET, CORS_ORIGIN (Vercel URL), MONGODB_URI (optional)
  * Vercel (Frontend):
      - Root Directory : frontend
      - Framework      : Vite
      - Build Command  : npm run build
      - Output Dir     : dist
      - Env Variables  : VITE_API_URL=https://<your-render-service>.onrender.com/api
