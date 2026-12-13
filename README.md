# Climate-Resilient Post-Harvest Storage & Supply Chain Optimization

Monorepo starter structure:
- `frontend/` — React UI (Vite)
- `backend/` — Node.js + Express API
- `ml-service/` — Python ML API (FastAPI)

## Suggested MVP modules
1. Product/crop inventory and warehouse records
2. Storage condition monitoring (temperature and humidity; simulated initially)
3. Spoilage-risk prediction from crop, storage, and weather-related inputs
4. Alerts and climate-based storage recommendations
5. Dashboard showing inventory, risk levels, and alerts

The problem statement also mentions demand/price forecasting, route optimization and real-time tracking. Keep these as later modules unless your team has time and data.

## Prerequisites
- Node.js LTS and npm
- Python 3.10+
- VS Code

## Run locally

### 1. Python ML service
```bash
cd ml-service
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

### 2. Express backend
Open another terminal:
```bash
cd backend
npm install
npm run dev
```
Backend: http://localhost:5000

### 3. React frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Vite prints the frontend URL (usually http://localhost:5173).

## Environment variables
Copy each `.env.example` to `.env` and update values. Never commit real secrets.

## Integration flow
React frontend -> Express backend -> Python ML service.
The frontend should call only the Express API. Express validates requests and forwards prediction requests to FastAPI.

## Important
Start with simulated sensor readings and a clearly labelled sample dataset if physical IoT sensors or real datasets are unavailable. Do not present demo predictions as verified real-world accuracy.
