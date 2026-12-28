from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Optional

app = FastAPI(title="cropWise ML Service", version="0.3.0")

CROP_DECAY = {
    "tomato": 4.8, "onion": 1.1, "potato": 0.9, "brinjal": 3.9, "cabbage": 2.3,
    "cauliflower": 3.4, "okra": 5.1, "green_chili": 3.2, "capsicum": 3.5,
    "spinach": 7.4, "fenugreek": 7.1, "coriander": 7.8, "carrot": 1.8,
    "radish": 2.8, "beetroot": 1.5, "bitter_gourd": 3.8, "bottle_gourd": 2.9,
    "ridge_gourd": 4.4, "cucumber": 4.5, "pumpkin": 0.8, "french_beans": 4.6,
    "green_peas": 4.9, "drumstick": 3.1, "garlic": 0.6, "ginger": 0.9,
    "sweet_corn": 5.0, "mango": 4.2, "banana": 5.5, "grapes": 4.7,
    "pomegranate": 1.6, "orange": 1.9, "papaya": 5.2, "guava": 4.6,
    "watermelon": 3.1, "muskmelon": 4.0, "apple": 1.0, "sapota": 4.8,
    "custard_apple": 6.2, "wheat": 0.25, "rice": 0.22, "maize": 0.38,
    "soybean": 0.3, "cotton": 0.18, "sugarcane": 2.6, "tur_dal": 0.2,
    "chana": 0.22, "groundnut": 0.35,
}

STORAGE_MULT = {"Open": 1.45, "Godown": 0.92, "Cold Storage": 0.34}


class PredictRequest(BaseModel):
    crop: str = "tomato"
    storage: str = "Godown"
    temperature_c: float = 29.0
    humidity_pct: float = Field(68.0, ge=0, le=100)
    rain_prob: float = Field(20.0, ge=0, le=100)
    storage_days: int = Field(3, ge=0, le=14)
    quantity_kg: float = Field(500.0, gt=0)
    current_price: float = Field(30.0, gt=0)
    forecast_price: float = Field(35.0, gt=0)
    grade_mult: float = Field(1.0, gt=0)


class GradeScanRequest(BaseModel):
    filename: str = "crop.jpg"
    file_size_bytes: int = Field(120000, ge=0)
    crop: Optional[str] = "tomato"


@app.get("/health")
def health():
    return {"status": "ok", "service": "ml-service", "version": "0.3.0", "crops_supported": len(CROP_DECAY)}


@app.post("/predict")
def predict(payload: PredictRequest):
    base = CROP_DECAY.get(payload.crop.lower(), 3.0)
    s_mult = STORAGE_MULT.get(payload.storage, 0.92)
    weather_mult = 1.0 + max(0.0, payload.temperature_c - 22.0) * 0.025 + (payload.rain_prob / 100.0) * 0.2
    spoilage_pct = min(96.0, round(base * s_mult * payload.grade_mult * weather_mult * max(1, payload.storage_days) * 0.85, 1))
    sell_now_rev = round(payload.quantity_kg * payload.current_price)
    store_rev = max(0, round(payload.quantity_kg * (1 - spoilage_pct / 100.0) * payload.forecast_price))
    diff = store_rev - sell_now_rev
    rec = "SELL NOW" if spoilage_pct >= 18 or diff < 0 else ("STORE" if spoilage_pct < 10 else "SELL 50% / STORE 50%")
    return {
        "spoilage_pct": spoilage_pct,
        "confidence_low_pct": max(0.5, round(spoilage_pct * 0.82, 1)),
        "confidence_high_pct": min(98.0, round(spoilage_pct * 1.22, 1)),
        "sell_now_revenue": sell_now_rev,
        "store_revenue": store_rev,
        "net_difference": diff,
        "recommendation": rec,
    }


@app.post("/predict-grade")
def predict_grade(payload: GradeScanRequest):
    seed = (payload.file_size_bytes + len(payload.filename)) % 100
    if seed < 48:
        grade, ripeness, bruising, mult = "A", 88 + (seed % 9), round(1.5 + (seed % 3) * 0.7, 1), 1.0
    elif seed < 80:
        grade, ripeness, bruising, mult = "B", 68 + (seed % 14), round(5.5 + (seed % 5) * 1.1, 1), 1.35
    else:
        grade, ripeness, bruising, mult = "C", 45 + (seed % 16), round(13.0 + (seed % 7) * 1.3, 1), 1.85
    return {
        "crop": payload.crop,
        "grade": grade,
        "ripeness_score": ripeness,
        "bruising_pct": bruising,
        "grade_mult": mult,
        "confidence": round(0.84 + (seed % 13) * 0.01, 2),
        "model": "cropwise-vision-sim-v1",
    }
