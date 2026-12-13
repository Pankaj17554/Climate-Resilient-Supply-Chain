from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="Post-Harvest ML Service", version="0.1.0")

class SpoilageInput(BaseModel):
    crop: str
    temperature_c: float = Field(..., description="Storage temperature in Celsius")
    humidity_pct: float = Field(..., ge=0, le=100)
    storage_days: int = Field(..., ge=0)

@app.get("/health")
def health():
    return {"status": "ok", "service": "ml-service"}

@app.post("/predict/spoilage")
def predict_spoilage(payload: SpoilageInput):
    # Placeholder only: replace with a trained and evaluated ML model.
    # Never treat this illustrative rule as a scientifically validated prediction.
    risk = "high" if payload.temperature_c > 30 or payload.humidity_pct > 85 else "moderate"
    return {
        "crop": payload.crop,
        "risk_level": risk,
        "message": "Demo response only. Connect a trained model before real use."
    }
