import { store } from '../services/dataStore.js';
import { simulateSpoilageAndProfit } from '../services/spoilageSimulator.js';

export async function listBatches(req, res) {
  try {
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lon = req.query.lon !== undefined ? Number(req.query.lon) : undefined;
    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || 'all').toLowerCase();
    const deliveryOnly = req.query.deliveryOnly === 'true';
    const farmerUserId = req.query.farmerUserId ? String(req.query.farmerUserId).toUpperCase() : null;

    let batches = await store.listBatches({ lat, lon });

    if (farmerUserId) {
      batches = batches.filter((b) => b.farmerUserId.toUpperCase() === farmerUserId);
    }
    if (category && category !== 'all') {
      batches = batches.filter((b) => b.category === category);
    }
    if (deliveryOnly) {
      batches = batches.filter((b) => Boolean(b.deliveryAvailable));
    }
    if (search) {
      batches = batches.filter(
        (b) =>
          b.itemName.toLowerCase().includes(search) ||
          b.itemId.toLowerCase().includes(search) ||
          b.farmerUserId.toLowerCase().includes(search) ||
          b.farmerName.toLowerCase().includes(search) ||
          (b.locationName || '').toLowerCase().includes(search)
      );
    }

    // Sort by urgency (higher spoilagePct first)
    batches.sort((a, b) => (b.spoilagePct || 0) - (a.spoilagePct || 0));

    return res.json({ batches });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function createBatch(req, res) {
  try {
    const body = req.body || {};
    if (!body.itemId || !body.itemName || !body.quantityKg || !body.pricePerKg) {
      return res.status(400).json({ error: 'itemId, itemName, quantityKg, and pricePerKg are required.' });
    }

    const sim = simulateSpoilageAndProfit({
      crop: body.itemId,
      storage: body.storageType || 'Godown',
      storage_days: body.storageDays ?? 3,
      quantity_kg: body.quantityKg,
      current_price: body.pricePerKg,
      forecast_price: body.forecastPrice ?? Number(body.pricePerKg) * 1.15,
      temperature_c: body.temperatureC ?? 29,
      humidity_pct: body.humidityPct ?? 68,
      rain_prob: body.rainProb ?? 20,
      grade_mult: body.gradeMult ?? 1.0,
    });

    const batch = await store.createBatch({
      farmerUserId: req.user.role === 'admin' && body.farmerUserId ? body.farmerUserId : req.user.userId,
      farmerName: req.user.role === 'admin' && body.farmerName ? body.farmerName : req.user.name,
      itemId: body.itemId,
      itemName: body.itemName,
      category: body.category || 'vegetable',
      quantityKg: Number(body.quantityKg),
      pricePerKg: Number(body.pricePerKg),
      storageType: body.storageType || 'Godown',
      storageDays: Number(body.storageDays ?? 3),
      grade: body.grade || 'A',
      gradeMult: Number(body.gradeMult ?? 1.0),
      deliveryAvailable: body.deliveryAvailable ?? true,
      deliveryFee: Number(body.deliveryFee ?? 150),
      locationName: body.locationName || req.user.locationName || 'Local Farm',
      lat: body.lat ?? req.user.coordinates?.lat ?? 19.9975,
      lon: body.lon ?? req.user.coordinates?.lon ?? 73.7898,
      spoilagePct: sim.spoilage_pct,
      recommendation: sim.recommendation,
    });

    return res.status(201).json({ batch, evaluation: sim });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function updateBatch(req, res) {
  try {
    const existing = await store.getBatchById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Batch not found.' });
    if (req.user.role !== 'admin' && existing.farmerUserId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only update your own harvest batches.' });
    }

    const updated = await store.updateBatch(req.params.id, req.body || {});
    return res.json({ batch: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function rescueBatch(req, res) {
  try {
    const existing = await store.getBatchById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Batch not found.' });
    if (req.user.role !== 'admin' && existing.farmerUserId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only rescue your own harvest batches.' });
    }

    const sim = simulateSpoilageAndProfit({
      crop: existing.itemId,
      storage: existing.storageType,
      storage_days: existing.storageDays,
      quantity_kg: existing.quantityKg,
      current_price: existing.pricePerKg,
      grade_mult: existing.gradeMult,
    });

    const updated = await store.updateBatch(req.params.id, {
      status: 'rescued',
      recommendation: 'PLAN B RESCUED',
    });

    const tx = await store.createTransaction({
      type: 'rescue_plan_b',
      sellerUserId: existing.farmerUserId,
      sellerName: existing.farmerName,
      buyerUserId: 'PROC-HUB',
      buyerName: 'Agro Processing Rescue Unit',
      itemName: existing.itemName,
      quantityKg: existing.quantityKg,
      amountInr: sim.rescue_plan_b.estimated_revenue,
      status: 'settled',
      locationName: existing.locationName,
      summary: `Plan B Rescue: converted to ${sim.rescue_plan_b.product}`,
    });

    return res.json({ batch: updated, transaction: tx });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function deleteBatch(req, res) {
  try {
    const existing = await store.getBatchById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Batch not found.' });
    if (req.user.role !== 'admin' && existing.farmerUserId !== req.user.userId) {
      return res.status(403).json({ error: 'You can only remove your own harvest batches.' });
    }
    await store.deleteBatch(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
