// Upgraded Climate-Resilient ML Simulation + Optional Python FastAPI Proxy
// Features:
//  - Multi-day Open-Meteo forecast enrichment (14d) with graceful fallback
//  - Confidence intervals (best / expected / worst case spoilage curves)
//  - Optimal Split-Batch Solver (grid search 0%..100% step 5%)
//  - Dew-point condensation risk & shelf_days_remaining & optimal sell-by date
//  - Dynamic markdown pricing for at-risk batches
//  - Agro-processor rescue unit matching & distance-adjusted net payouts
//  - Mandi vs. Direct arbitrage engine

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

export const AGRO_PROCESSORS = [
  { id: 'PROC-01', name: 'Sahyadri Agro Foods', specialty: 'Puree, Pulp & Frozen IQF', baseDistKm: 7.2, bonusRatio: 0.04, capacityKg: 3500 },
  { id: 'PROC-02', name: 'Kisan Dehydration Hub', specialty: 'Flakes, Powder & Solar Drying', baseDistKm: 11.4, bonusRatio: 0.01, capacityKg: 2200 },
  { id: 'PROC-03', name: 'Deccan Mill & Extracts', specialty: 'Oils, Flour & Concentrate', baseDistKm: 14.8, bonusRatio: 0.03, capacityKg: 5000 },
];

export function matchProcessors(cropKey, qty, currentPrice, distSeed = 0) {
  const profile = CROP_DECAY[cropKey] || CROP_DECAY.tomato;
  return AGRO_PROCESSORS.map((p, idx) => {
    const distanceKm = Number((p.baseDistKm + ((distSeed + idx * 3) % 5) * 0.9).toFixed(1));
    const freightCost = Math.round(distanceKm * 22);
    const ratio = Math.min(0.92, profile.rescueRatio + p.bonusRatio);
    const grossPayout = Math.round(qty * currentPrice * ratio);
    const netPayout = Math.max(0, grossPayout - freightCost);
    return {
      processorId: p.id,
      name: p.name,
      specialty: p.specialty,
      product: profile.rescueProduct,
      distanceKm,
      capacityKg: p.capacityKg,
      freightCost,
      grossPayout,
      netPayout,
      recommended: false,
    };
  })
    .sort((a, b) => b.netPayout - a.netPayout)
    .map((p, idx) => ({ ...p, recommended: idx === 0 }));
}

export function computeDynamicMarkdown(batch) {
  const sp = Number(batch.spoilagePct ?? 0);
  let discountPct = 0;
  if (sp >= 28) discountPct = 18;
  else if (sp >= 20) discountPct = 12;
  else if (sp >= 14) discountPct = 7;

  const originalPricePerKg = Number(batch.pricePerKg ?? 0);
  const dynamicPricePerKg =
    discountPct > 0
      ? Math.max(1, Math.round(originalPricePerKg * (1 - discountPct / 100) * 10) / 10)
      : originalPricePerKg;

  const profile = CROP_DECAY[String(batch.itemId || 'tomato').toLowerCase()] || CROP_DECAY.tomato;
  const shelfDaysRemaining = Math.max(
    1,
    Math.round(profile.shelfDays * Math.max(0.15, 1 - sp / 100))
  );

  return {
    discountPct,
    dynamicPricePerKg,
    originalPricePerKg,
    shelfDaysRemaining,
    clearanceActive: discountPct > 0,
  };
}

export async function fetchMultiDayForecast(lat, lon) {
  if (lat === undefined || lon === undefined || Number.isNaN(Number(lat)) || Number.isNaN(Number(lon))) {
    return null;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1400);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${Number(lat).toFixed(3)}&longitude=${Number(lon).toFixed(3)}&daily=temperature_2m_max,precipitation_probability_max&forecast_days=14&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.daily?.temperature_2m_max) return null;
    return {
      source: 'Open-Meteo 14d Forecast',
      temps: data.daily.temperature_2m_max,
      rainProbs: data.daily.precipitation_probability_max || [],
    };
  } catch {
    return null;
  }
}

export function simulateSpoilageAndProfit(input, forecast = null) {
  const cropKey = String(input.crop || input.itemId || 'tomato').toLowerCase().replace(/\s+/g, '_');
  const profile = CROP_DECAY[cropKey] || CROP_DECAY.tomato;

  const qty = Math.max(1, Number(input.quantity_kg ?? input.quantityKg ?? 500));
  const currentPrice = Math.max(1, Number(input.current_price ?? input.pricePerKg ?? 30));
  const forecastPrice = Math.max(1, Number(input.forecast_price ?? currentPrice * 1.14));
  const storage = STORAGE_FACTOR[input.storage] ? input.storage : 'Godown';
  const storageDays = Math.min(14, Math.max(0, Number(input.storage_days ?? input.storageDays ?? 3)));
  const baseTemp = Number(input.temperature_c ?? 29);
  const humidity = Number(input.humidity_pct ?? 68);
  const baseRainProb = Number(input.rain_prob ?? 20);
  const gradeMult = Number(input.grade_mult ?? input.gradeMult ?? 1.0);
  const splitSellPct = Math.min(100, Math.max(0, Number(input.split_sell_pct ?? 70)));

  const storageFactor = STORAGE_FACTOR[storage] || 0.92;
  const storageCostPerKgPerDay = storage === 'Cold Storage' ? 0.55 : storage === 'Godown' ? 0.18 : 0.05;

  const rateForWeather = (t, rp) => {
    const tempExcess =
      storage === 'Cold Storage' ? Math.max(0, t - 20) * 0.015 : Math.max(0, t - profile.optTemp) * 0.045;
    const humDelta = storage === 'Cold Storage' ? 0 : Math.abs(humidity - profile.optHum) * 0.012;
    const rainRisk = storage === 'Open' ? (rp / 100) * 0.55 : (rp / 100) * 0.12;
    return profile.baseDailyDecay * storageFactor * gradeMult * (1 + tempExcess + humDelta + rainRisk);
  };

  const dailyRate = rateForWeather(baseTemp, baseRainProb);

  // Dew point approximation (Magnus simple) -> condensation risk
  const dewPointC = Math.round((baseTemp - (100 - humidity) / 5) * 10) / 10;
  const dewGap = baseTemp - dewPointC;
  const dewPointRisk =
    storage === 'Cold Storage' ? 'low' : dewGap <= 4 ? 'high' : dewGap <= 8 ? 'moderate' : 'low';

  const calcSpoilageForDay = (d, rateMult = 1.0) => {
    if (d <= 0) return Math.min(95, Math.round(dailyRate * rateMult * 0.35 * 10) / 10);
    let cumulative = 0;
    for (let i = 0; i < d; i++) {
      const fTemp = forecast?.temps?.[i] ?? baseTemp;
      const fRain = forecast?.rainProbs?.[i] ?? baseRainProb;
      cumulative += rateForWeather(fTemp, fRain) * rateMult;
    }
    const raw = 100 * (1 - Math.exp(-cumulative / 100));
    return Math.min(96, Math.max(0.5, Math.round(raw * 10) / 10));
  };

  const spoilagePct = calcSpoilageForDay(storageDays, 1.0);
  const spoilageBest = calcSpoilageForDay(storageDays, 0.8);
  const spoilageWorst = calcSpoilageForDay(storageDays, 1.25);

  const sellNowRevenue = Math.round(qty * currentPrice);
  const usableRatio = Math.max(0, 1 - spoilagePct / 100);
  const storageCostTotal = Math.round(qty * storageDays * storageCostPerKgPerDay);
  const storeGross = qty * usableRatio * forecastPrice;
  const storeRevenue = Math.max(0, Math.round(storeGross - storageCostTotal));
  const netDifference = storeRevenue - sellNowRevenue;

  let recommendation = 'SELL 50% / STORE 50%';
  let riskLevel = 'moderate';
  if (spoilagePct >= 18 || netDifference < -sellNowRevenue * 0.05) {
    recommendation = 'SELL NOW';
    riskLevel = 'high';
  } else if (spoilagePct < 10 && netDifference > sellNowRevenue * 0.05) {
    recommendation = 'STORE';
    riskLevel = 'low';
  }

  // Build 0-14 day profit & confidence curve
  const curve = [];
  let optimalDay = 0;
  let peakStoreNet = sellNowRevenue;

  for (let d = 0; d <= 14; d++) {
    const sp = calcSpoilageForDay(d, 1.0);
    const spLow = calcSpoilageForDay(d, 0.8);
    const spHigh = calcSpoilageForDay(d, 1.25);
    const dayPrice = currentPrice + ((forecastPrice - currentPrice) * Math.min(1, d / Math.max(1, storageDays || 7)));
    const stCost = qty * d * storageCostPerKgPerDay;
    const stNet = Math.max(0, Math.round(qty * (1 - sp / 100) * dayPrice - stCost));
    if (stNet > peakStoreNet) {
      peakStoreNet = stNet;
      optimalDay = d;
    }
    curve.push({
      day: `D${d}`,
      dayNum: d,
      spoilagePct: sp,
      spoilageBestPct: spLow,
      spoilageWorstPct: spHigh,
      sellTodayNet: sellNowRevenue,
      storeNet: stNet,
    });
  }

  const sellByDate = new Date(Date.now() + optimalDay * 86400000).toISOString().slice(0, 10);

  // Smart Split-Batch math
  const computeSplit = (pct) => {
    const sellNowQty = Math.round((qty * pct) / 100);
    const storeQty = qty - sellNowQty;
    const splitSellRev = Math.round(sellNowQty * currentPrice);
    const splitStoreRev = Math.max(
      0,
      Math.round(storeQty * usableRatio * forecastPrice - storeQty * storageDays * storageCostPerKgPerDay)
    );
    return {
      sell_pct: pct,
      store_pct: 100 - pct,
      sell_qty_kg: sellNowQty,
      store_qty_kg: storeQty,
      sell_revenue: splitSellRev,
      store_revenue: splitStoreRev,
      total_net: splitSellRev + splitStoreRev,
    };
  };

  const split = computeSplit(splitSellPct);

  // Optimal Split Solver (risk-adjusted utility grid search)
  let bestOpt = null;
  const worstUsable = Math.max(0, 1 - spoilageWorst / 100);
  for (let p = 0; p <= 100; p += 5) {
    const s = computeSplit(p);
    const worstStore = Math.max(
      0,
      Math.round(s.store_qty_kg * worstUsable * forecastPrice - s.store_qty_kg * storageDays * storageCostPerKgPerDay)
    );
    const worstTotal = s.sell_revenue + worstStore;
    // Balanced objective: 72% expected net + 28% downside protection
    const utility = s.total_net * 0.72 + worstTotal * 0.28;
    if (!bestOpt || utility > bestOpt.utility) {
      bestOpt = { ...s, worst_total: worstTotal, utility };
    }
  }

  const rescueTriggered = spoilagePct >= 20;
  const rescueRevenue = Math.round(qty * currentPrice * profile.rescueRatio);
  const processors = matchProcessors(cropKey, qty, currentPrice, Math.round(baseTemp));

  return {
    mode: forecast ? 'demo-ml+open-meteo-14d' : 'demo-ml-simulation',
    forecast_source: forecast?.source || 'Current Snapshot',
    crop: cropKey,
    storage,
    storage_days: storageDays,
    spoilage_pct: spoilagePct,
    confidence: {
      best_pct: spoilageBest,
      expected_pct: spoilagePct,
      worst_pct: spoilageWorst,
    },
    dew_point_c: dewPointC,
    dew_point_risk: dewPointRisk,
    optimal_sell_day: optimalDay,
    sell_by_date: sellByDate,
    risk_level: riskLevel,
    sell_now_revenue: sellNowRevenue,
    store_revenue: storeRevenue,
    storage_cost: storageCostTotal,
    net_difference: netDifference,
    recommendation,
    curve,
    split,
    optimal_split: {
      sell_pct: bestOpt.sell_pct,
      store_pct: bestOpt.store_pct,
      total_net: bestOpt.total_net,
      worst_case_net: bestOpt.worst_total,
      rationale:
        bestOpt.sell_pct >= 80
          ? 'High decay/volatility favors locking cash immediately.'
          : bestOpt.sell_pct <= 25
          ? 'Low spoilage & strong upside support holding most stock.'
          : `Balances immediate cash flow (${bestOpt.sell_pct}%) with forecast upside (${bestOpt.store_pct}%).`,
    },
    rescue_plan_b: {
      triggered: rescueTriggered,
      threshold_pct: 20,
      product: profile.rescueProduct,
      estimated_revenue: rescueRevenue,
      saved_loss_inr: Math.max(0, rescueRevenue - storeRevenue),
      processors,
    },
  };
}

export async function evaluateWithMlOrSim(payload) {
  const mlUrl = process.env.ML_SERVICE_URL;
  const forecast = await fetchMultiDayForecast(payload.lat, payload.lon);
  const sim = simulateSpoilageAndProfit(payload, forecast);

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
          mode: 'fastapi-ml+forecast-sim',
        };
      }
    } catch {
      // Fall back silently to built-in demo ML simulation
    }
  }

  return sim;
}
