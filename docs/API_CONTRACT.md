# API contract (initial)

## Express API
- `GET /api/health` — backend health check
- Add crop, warehouse, inventory, sensor, alert and prediction routes here.

## Python ML API
- `GET /health`
- `POST /predict/spoilage`

Example request:
```json
{
  "crop": "tomato",
  "temperature_c": 28,
  "humidity_pct": 80,
  "storage_days": 4
}
```

The current prediction endpoint is a placeholder response, not a trained ML model.
