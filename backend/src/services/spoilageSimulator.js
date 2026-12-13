// Temporary Demo ML Simulation + Optional Python FastAPI Proxy
// Covers all 47 catalog crops, weather impact, storage type, freshness grade multiplier,
// 0-14 day sell-vs-store forecast, split-batch optimizer, and Plan B rescue.

export const CROP_DECAY = {
  // 26 Vegetables
  tomato: { baseDailyDecay: 4.8, optTemp: 13, optHum: 88, shelfDays: 7, rescueProduct: 'Tomato Puree / Ketchup Base', rescueRatio: 0.58 },
  onion: { baseDailyDecay: 1.1, optTemp: 24, optHum: 65, shelfDays: 45, rescueProduct: 'Dehydrated Onion Flakes', rescueRatio: 0.72 },
  potato: { baseDailyDecay: 0.9, optTemp: 10, optHum: 85, shelfDays: 60, rescueProduct: 'Potato Starch / Chips Grade', rescueRatio: 0.68 },
  brinjal: { baseDailyDecay: 3.9, optTemp: 12, optHum: 90, shelfDays: 9, rescueProduct: 'Roasted Pulp / Pickling Mix', rescueRatio: 0.52 },
  cabbage: { baseDailyDecay: 2.3, optTemp: 4, optHum: 92, shelfDays: 18, rescueProduct: 'Shredded Slaw / Fermented Pack', rescueRatio: 0.55 },
  cauliflower: { baseDailyDecay: 3.4, optTemp: 4, optHum: 92, shelfDays: 12, rescueProduct: 'Blanched Frozen Florets', rescueRatio: 0.62 },
  okra: { baseDailyDecay: 5.1, optTemp: 10, optHum: 90, shelfDays: 6, rescueProduct: 'Solar-Dried Okra Slices', rescueRatio: 0.54 },
  green_chili: { baseDailyDecay: 3.2, optTemp: 10, optHum: 88, shelfDays: 14, rescueProduct: 'Red/Green Chili Paste & Powder', rescueRatio: 0.75 },
  capsicum: { baseDailyDecay: 3.5, optTemp: 8, optHum: 90, shelfDays: 12, rescueProduct: 'Diced Frozen Bell Pepper', rescueRatio: 0.6 },
  spinach: { baseDailyDecay: 7.4, optTemp: 2, optHum: 95, shelfDays: 4, rescueProduct: 'Dehydrated Palak Powder', rescueRatio: 0.56 },
  fenugreek: { baseDailyDecay: 7.1, optTemp: 2, optHum: 94, shelfDays: 4, rescueProduct: 'Kasuri Methi (Dried Leaves)', rescueRatio: 0.78 },
  coriander: { baseDailyDecay: 7.8, optTemp: 2, optHum: 95, shelfDays: 3, rescueProduct: 'Coriander Paste / Dried Herb', rescueRatio: 0.64 },
  carrot: { baseDailyDecay: 1.8, optTemp: 4, optHum: 92, shelfDays: 25, rescueProduct: 'Carrot Juice / Halwa Concentrate', rescueRatio: 0.63 },
  radish: { baseDailyDecay: 2.8, optTemp: 4, optHum: 92, shelfDays: 14, rescueProduct: 'Pickled / Shredded Dry Mix', rescueRatio: 0.5 },
  beetroot: { baseDailyDecay: 1.5, optTemp: 4, optHum: 92, shelfDays: 30, rescueProduct: 'Natural Beetroot Powder', rescueRatio: 0.7 },
  bitter_gourd: { baseDailyDecay: 3.8, optTemp: 12, optHum: 88, shelfDays: 10, rescueProduct: 'Karela Juice / Diabetic Chips', rescueRatio: 0.66 },
  bottle_gourd: { baseDailyDecay: 2.9, optTemp: 12, optHum: 88, shelfDays: 14, rescueProduct: 'Lauki Juice / Candy Base', rescueRatio: 0.54 },
  ridge_gourd: { baseDailyDecay: 4.4, optTemp: 12, optHum: 90, shelfDays: 8, rescueProduct: 'Dried Vegetable Medley', rescueRatio: 0.48 },
  cucumber: { baseDailyDecay: 4.5, optTemp: 12, optHum: 90, shelfDays: 8, rescueProduct: 'Brined Gherkin Pickles', rescueRatio: 0.57 },
  pumpkin: { baseDailyDecay: 0.8, optTemp: 15, optHum: 70, shelfDays: 50, rescueProduct: 'Pumpkin Puree & Seed Oil', rescueRatio: 0.68 },
  french_beans: { baseDailyDecay: 4.6, optTemp: 6, optHum: 92, shelfDays: 8, rescueProduct: 'IQF Frozen Cut Beans', rescueRatio: 0.64 },
  green_peas: { baseDailyDecay: 4.9, optTemp: 2, optHum: 94, shelfDays: 7, rescueProduct: 'IQF Frozen Green Peas', rescueRatio: 0.74 },
  drumstick: { baseDailyDecay: 3.1, optTemp: 10, optHum: 85, shelfDays: 14, rescueProduct: 'Moringa Pulp / Dry Powder', rescueRatio: 0.69 },
  garlic: { baseDailyDecay: 0.6, optTemp: 20, optHum: 60, shelfDays: 90, rescueProduct: 'Garlic Paste & Granules', rescueRatio: 0.8 },
  ginger: { baseDailyDecay: 0.9, optTemp: 14, optHum: 75, shelfDays: 60, rescueProduct: 'Dry Ginger (Sonth) & Paste', rescueRatio: 0.79 },
  sweet_corn: { baseDailyDecay: 5.0, optTemp: 2, optHum: 92, shelfDays: 6, rescueProduct: 'Frozen / Canned Corn Kernels', rescueRatio: 0.71 },

  // 12 Fruits
  mango: { baseDailyDecay: 4.2, optTemp: 13, optHum: 88, shelfDays: 10, rescueProduct: 'Aamras Pulp / Mango Leather', rescueRatio: 0.73 },
  banana: { baseDailyDecay: 5.5, optTemp: 14, optHum: 88, shelfDays: 7, rescueProduct: 'Banana Chips & Flour', rescueRatio: 0.67 },
  grapes: { baseDailyDecay: 4.7, optTemp: 2, optHum: 92, shelfDays: 10, rescueProduct: 'Raisins (Kishmish) Drying', rescueRatio: 0.77 },
  pomegranate: { baseDailyDecay: 1.6, optTemp: 7, optHum: 90, shelfDays: 30, rescueProduct: 'Anardana / Cold-Pressed Juice', rescueRatio: 0.72 },
  orange: { baseDailyDecay: 1.9, optTemp: 8, optHum: 88, shelfDays: 25, rescueProduct: 'Citrus Concentrate & Marmalade', rescueRatio: 0.66 },
  papaya: { baseDailyDecay: 5.2, optTemp: 12, optHum: 88, shelfDays: 7, rescueProduct: 'Tutti-Frutti / Papain Extract', rescueRatio: 0.62 },
  guava: { baseDailyDecay: 4.6, optTemp: 10, optHum: 88, shelfDays: 8, rescueProduct: 'Guava Nectar / Jelly Pulp', rescueRatio: 0.65 },
  watermelon: { baseDailyDecay: 3.1, optTemp: 12, optHum: 85, shelfDays: 14, rescueProduct: 'Cold-Pressed Melon Juice', rescueRatio: 0.52 },
  muskmelon: { baseDailyDecay: 4.0, optTemp: 10, optHum: 88, shelfDays: 10, rescueProduct: 'Melon Smoothie Base & Seeds', rescueRatio: 0.56 },
  apple: { baseDailyDecay: 1.0, optTemp: 4, optHum: 90, shelfDays: 45, rescueProduct: 'Apple Cider / Jam Concentrate', rescueRatio: 0.7 },
  sapota: { baseDailyDecay: 4.8, optTemp: 14, optHum: 88, shelfDays: 7, rescueProduct: 'Chikoo Milkshake Powder', rescueRatio: 0.63 },
  custard_apple: { baseDailyDecay: 6.2, optTemp: 14, optHum: 88, shelfDays: 5, rescueProduct: 'Frozen Sitaphal Cream Pulp', rescueRatio: 0.76 },

  // 9 Field / Cash Crops
  wheat: { baseDailyDecay: 0.25, optTemp: 22, optHum: 55, shelfDays: 180, rescueProduct: 'Atta / Semolina Milling', rescueRatio: 0.85 },
  rice: { baseDailyDecay: 0.22, optTemp: 22, optHum: 55, shelfDays: 180, rescueProduct: 'Poha / Rice Flour Processing', rescueRatio: 0.84 },
  maize: { baseDailyDecay: 0.38, optTemp: 20, optHum: 60, shelfDays: 120, rescueProduct: 'Cornmeal / Silage Feed', rescueRatio: 0.78 },
  soybean: { baseDailyDecay: 0.3, optTemp: 20, optHum: 58, shelfDays: 150, rescueProduct: 'Soy Oil & DOC Meal Extraction', rescueRatio: 0.86 },
  cotton: { baseDailyDecay: 0.18, optTemp: 25, optHum: 50, shelfDays: 200, rescueProduct: 'Ginning & Cottonseed Cake', rescueRatio: 0.88 },
  sugarcane: { baseDailyDecay: 2.6, optTemp: 20, optHum: 75, shelfDays: 10, rescueProduct: 'Organic Jaggery (Gud) Unit', rescueRatio: 0.81 },
  tur_dal: { baseDailyDecay: 0.2, optTemp: 22, optHum: 55, shelfDays: 180, rescueProduct: 'Split Dal Mill Processing', rescueRatio: 0.87 },
  chana: { baseDailyDecay: 0.22, optTemp: 22, optHum: 55, shelfDays: 180, rescueProduct: 'Besan Flour Milling', rescueRatio: 0.86 },
  groundnut: { baseDailyDecay: 0.35, optTemp: 20, optHum: 58, shelfDays: 120, rescueProduct: 'Cold-Pressed Peanut Oil & Cake', rescueRatio: 0.85 },
};

const STORAGE_FACTOR = {
  Open: 1.45,
  Godown: 0.92,
  'Cold Storage': 0.34,
};

export function simulateSpoilageAndProfit(input) {
  const cropKey = String(input.crop || input.itemId || 'tomato').toLowerCase().replace(/\s+/g, '_');
  const profile = CROP_DECAY[cropKey] || CROP_DECAY.tomato;

  const qty = Math.max(1, Number(input.quantity_kg ?? input.quantityKg ?? 500));
  const currentPrice = Math.max(1, Number(input.current_price ?? input.pricePerKg ?? 30));
  const forecastPrice = Math.max(1, Number(input.forecast_price ?? currentPrice * 1.14));
  const storage = STORAGE_FACTOR[input.storage] ? input.storage : 'Godown';
  const storageDays = Math.min(14, Math.max(0, Number(input.storage_days ?? input.storageDays ?? 3)));
  const temp = Number(input.temperature_c ?? 29);
  const humidity = Number(input.humidity_pct ?? 68);
  const rainProb = Number(input.rain_prob ?? 20);
  const gradeMult = Number(input.grade_mult ?? input.gradeMult ?? 1.0);
  const splitSellPct = Math.min(100, Math.max(0, Number(input.split_sell_pct ?? 70)));

  // Weather & Storage penalty simulation
  const storageFactor = STORAGE_FACTOR[storage] || 0.92;
  const tempExcess = storage === 'Cold Storage' ? Math.max(0, temp - 20) * 0.015 : Math.max(0, temp - profile.optTemp) * 0.045;
  const humDelta = storage === 'Cold Storage' ? 0 : Math.abs(humidity - profile.optHum) * 0.012;
  const rainRisk = storage === 'Open' ? (rainProb / 100) * 0.55 : (rainProb / 100) * 0.12;

  const dailyRate = profile.baseDailyDecay * storageFactor * gradeMult * (1 + tempExcess + humDelta + rainRisk);

  const calcSpoilageForDay = (d) => {
    if (d <= 0) return Math.min(95, Math.round(dailyRate * 0.35 * 10) / 10);
    const raw = 100 * (1 - Math.exp((-dailyRate * d) / 100));
    return Math.min(96, Math.max(0.5, Math.round(raw * 10) / 10));
  };

  const spoilagePct = calcSpoilageForDay(storageDays);
  const storageCostPerKgPerDay = storage === 'Cold Storage' ? 0.55 : storage === 'Godown' ? 0.18 : 0.05;

  const sellNowRevenue = Math.round(qty * currentPrice);
  const usableRatio = Math.max(0, 1 - spoilagePct / 100);
  const storageCostTotal = Math.round(qty * storageDays * storageCostPerKgPerDay);
  const storeGross = qty * usableRatio * forecastPrice;
  const storeRevenue = Math.max(0, Math.round(storeGross - storageCostTotal));
  const netDifference = storeRevenue - sellNowRevenue;

  // Decision logic aligned with spec (SELL NOW green, SELL 50% / STORE 50% yellow, STORE red/action)
  let recommendation = 'SELL 50% / STORE 50%';
  let riskLevel = 'moderate';
  if (spoilagePct >= 18 || netDifference < -sellNowRevenue * 0.05) {
    recommendation = 'SELL NOW';
    riskLevel = 'high';
  } else if (spoilagePct < 10 && netDifference > sellNowRevenue * 0.05) {
    recommendation = 'STORE';
    riskLevel = 'low';
  }

  // Build 0-14 day profit & spoilage curve for Recharts AreaChart
  const curve = [];
  for (let d = 0; d <= 14; d++) {
    const sp = calcSpoilageForDay(d);
    const dayPrice = currentPrice + ((forecastPrice - currentPrice) * Math.min(1, d / Math.max(1, storageDays || 7)));
    const stCost = qty * d * storageCostPerKgPerDay;
    const stNet = Math.max(0, Math.round(qty * (1 - sp / 100) * dayPrice - stCost));
    curve.push({
      day: `D${d}`,
      dayNum: d,
      spoilagePct: sp,
      sellTodayNet: sellNowRevenue,
      storeNet: stNet,
    });
  }

  // Smart Split-Batch math
  const sellNowQty = Math.round((qty * splitSellPct) / 100);
  const storeQty = qty - sellNowQty;
  const splitSellRev = Math.round(sellNowQty * currentPrice);
  const splitStoreRev = Math.max(
    0,
    Math.round(storeQty * usableRatio * forecastPrice - storeQty * storageDays * storageCostPerKgPerDay)
  );
  const splitTotalNet = splitSellRev + splitStoreRev;

  // Plan B Processing Rescue (triggered at >= 20% spoilage)
  const rescueTriggered = spoilagePct >= 20;
  const rescueRevenue = Math.round(qty * currentPrice * profile.rescueRatio);

  return {
    mode: 'demo-ml-simulation',
    crop: cropKey,
    storage,
    storage_days: storageDays,
    spoilage_pct: spoilagePct,
    risk_level: riskLevel,
    sell_now_revenue: sellNowRevenue,
    store_revenue: storeRevenue,
    storage_cost: storageCostTotal,
    net_difference: netDifference,
    recommendation,
    curve,
    split: {
      sell_pct: splitSellPct,
      sell_qty_kg: sellNowQty,
      store_qty_kg: storeQty,
      sell_revenue: splitSellRev,
      store_revenue: splitStoreRev,
      total_net: splitTotalNet,
    },
    rescue_plan_b: {
      triggered: rescueTriggered,
      threshold_pct: 20,
      product: profile.rescueProduct,
      estimated_revenue: rescueRevenue,
      saved_loss_inr: Math.max(0, rescueRevenue - storeRevenue),
    },
  };
}

export async function evaluateWithMlOrSim(payload) {
  const mlUrl = process.env.ML_SERVICE_URL;
  // Always compute full curve/split simulation so UI gets all fields cleanly,
  // and optionally enrich with FastAPI /predict if configured and running.
  const sim = simulateSpoilageAndProfit(payload);

  if (mlUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1200);
      const res = await fetch(`${mlUrl}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop: sim.crop,
          storage: sim.storage,
          temperature_c: Number(payload.temperature_c ?? 29),
          humidity_pct: Number(payload.humidity_pct ?? 68),
          rain_prob: Number(payload.rain_prob ?? 20),
          storage_days: sim.storage_days,
          quantity_kg: Number(payload.quantity_kg ?? 500),
          current_price: Number(payload.current_price ?? 30),
          forecast_price: Number(payload.forecast_price ?? 34),
          grade_mult: Number(payload.grade_mult ?? 1.0),
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const mlData = await res.json();
        return {
          ...sim,
          ...mlData,
          mode: 'fastapi-ml+simulation',
        };
      }
    } catch {
      // Fall back silently to built-in demo ML simulation
    }
  }

  return sim;
}
