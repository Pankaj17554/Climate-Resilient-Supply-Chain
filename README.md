# cropWise — Post-Harvest Agri Marketplace & Decision Portal

Location-agnostic post-harvest spoilage intelligence, mandi vs. direct farm-gate profit math, multilingual voice assistant (**Fasal Mitra**), and a two-sided Farmer-to-Business marketplace with Admin transaction monitoring.

## Project Folder Structure

```text
├── render.yaml                      # Render Blueprint for backend deployment
├── backend/                         # Express API + JWT Auth + Demo ML Simulation (Render root)
│   ├── .env                         # Local backend env (git-ignored)
│   ├── .env.example                 # Template env vars for Render / local dev
│   ├── package.json
│   └── src/
│       ├── server.js                # Express app (:5001)
│       ├── config/database.js       # MongoDB connection + fallback store seed
│       ├── middleware/authMiddleware.js # JWT verification + role authorization
│       ├── models/                  # User, Batch (2dsphere), DemandAlert, Quote, PosOrder, Transaction
│       ├── controllers/             # auth, spoilage, batch, marketplace, admin controllers
│       ├── routes/                  # healthRoutes, authRoutes, batchRoutes, marketplaceRoutes, adminRoutes
│       └── services/                # dataStore.js & spoilageSimulator.js (47-crop simulation)
├── frontend/                        # React + Vite + Tailwind CSS v4 (Vercel root)
│   ├── .env                         # Local frontend env (git-ignored)
│   ├── .env.example                 # Template env vars for Vercel / local dev
│   ├── vercel.json                  # SPA rewrite rules for Vercel
│   ├── vite.config.js               # Vite + /api proxy to :5001
│   └── src/
│       ├── App.jsx                  # Auth session, universal GPS/city weather bar, role router
│       ├── api/client.js            # Axios client with JWT interceptor
│       ├── pages/                   # LoginPage, FarmerDashboard, BuyerMarketplace, AdminDashboard
│       ├── components/              # FieldBackdrop, VoiceAssistant (Fasal Mitra)
│       ├── data/                    # cropCatalog.js (47 crops), locationService.js (Open-Meteo)
│       ├── locales/                 # en.js, mr.js, hi.js, gu.js, ta.js, te.js
│       └── styles/globals.css       # Tailwind + frosted glass & aurora backdrop styles
└── ml-service/                      # Optional FastAPI service (:8000)
```

## Demo Credentials (Username / Password)
- **Farmer / Seller:** `ramesh` / `farmer123` (`FARM-101`) or `sunita` / `farmer123` (`FARM-102`)
- **Buyer:** `mehfil` / `buyer123` (`BUY-201`) or `dmart` / `buyer123` (`BUY-202`)
- **Admin:** `admin` / `admin123` (`ADM-001`)

## Local Development

```bash
# Terminal 1: Backend (:5001)
cd backend
npm install
npm run dev

# Terminal 2: Frontend (:5173)
cd frontend
npm install
npm run dev
```

## Hosting on Render (Backend) & Vercel (Frontend)

### 1. Deploy Backend on Render
1. Push this repo to GitHub.
2. In Render, click **New + -> Blueprint** (uses `render.yaml`) or create a **Web Service** with:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Set Environment Variables on Render:
   - `JWT_SECRET`: strong random string
   - `MONGODB_URI`: MongoDB Atlas connection string *(optional; falls back to persistent store if omitted)*
   - `CORS_ORIGIN`: your Vercel frontend URL (e.g. `https://cropwise.vercel.app`)

### 2. Deploy Frontend on Vercel
1. In Vercel, import the same GitHub repository:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (`npm run build`, output `dist`)
2. Set Environment Variable on Vercel:
   - `VITE_API_URL`: `https://<your-render-backend>.onrender.com/api`
3. Deploy — `frontend/vercel.json` handles SPA rewrites automatically.
