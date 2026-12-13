import { store } from '../services/dataStore.js';

// --- DEMAND ALERTS ---
export async function listAlerts(_req, res) {
  try {
    const alerts = await store.listAlerts();
    return res.json({ alerts });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function createAlert(req, res) {
  try {
    const { itemId, itemName, quantityKg, targetPricePerKg, locationName, coordinates } = req.body || {};
    if (!itemId || !itemName || !quantityKg || !targetPricePerKg) {
      return res.status(400).json({ error: 'itemId, itemName, quantityKg, and targetPricePerKg are required.' });
    }

    const alert = await store.createAlert({
      buyerUserId: req.user.userId,
      buyerName: req.user.name,
      buyerType: req.user.buyerType || 'Business Buyer',
      itemId,
      itemName,
      quantityKg: Number(quantityKg),
      targetPricePerKg: Number(targetPricePerKg),
      locationName: locationName || req.user.locationName || 'Local Area',
      coordinates: coordinates || req.user.coordinates,
    });

    return res.status(201).json({ alert });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function supplyAlert(req, res) {
  try {
    const alerts = await store.listAlerts();
    const target = alerts.find((a) => a.alertId === req.params.id);
    if (!target) return res.status(404).json({ error: 'Demand alert not found.' });
    if (target.status !== 'open') {
      return res.status(400).json({ error: 'This buyer alert has already been fulfilled.' });
    }

    const updated = await store.supplyAlert(req.params.id, req.user);

    const amountInr = Number(target.quantityKg) * Number(target.targetPricePerKg);
    const transaction = await store.createTransaction({
      type: 'alert_supply',
      sellerUserId: req.user.userId,
      sellerName: req.user.name,
      buyerUserId: target.buyerUserId,
      buyerName: target.buyerName,
      itemName: target.itemName,
      quantityKg: target.quantityKg,
      amountInr,
      status: 'completed',
      locationName: target.locationName,
      summary: `Farmer fulfilled broadcast demand alert (${target.quantityKg} kg @ ₹${target.targetPricePerKg}/kg)`,
    });

    return res.json({ alert: updated, transaction });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// --- QUOTES ---
export async function listQuotes(req, res) {
  try {
    let quotes = await store.listQuotes();
    if (req.user.role === 'farmer') {
      quotes = quotes.filter((q) => q.farmerUserId === req.user.userId);
    } else if (req.user.role === 'buyer') {
      quotes = quotes.filter((q) => q.buyerUserId === req.user.userId);
    }
    return res.json({ quotes });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function createQuote(req, res) {
  try {
    const body = req.body || {};
    if (!body.itemId || !body.itemName || !body.quantityKg || !body.offeredPricePerKg) {
      return res.status(400).json({ error: 'Missing required quote fields.' });
    }

    const quote = await store.createQuote({
      batchId: body.batchId || '',
      farmerUserId: req.user.role === 'farmer' ? req.user.userId : body.farmerUserId,
      farmerName: req.user.role === 'farmer' ? req.user.name : body.farmerName,
      buyerUserId: req.user.role === 'buyer' ? req.user.userId : body.buyerUserId,
      buyerName: req.user.role === 'buyer' ? req.user.name : body.buyerName,
      itemId: body.itemId,
      itemName: body.itemName,
      quantityKg: Number(body.quantityKg),
      offeredPricePerKg: Number(body.offeredPricePerKg),
      deliveryRequested: body.deliveryRequested ?? true,
      deliveryFee: Number(body.deliveryFee ?? 150),
      initiatedBy: req.user.role === 'buyer' ? 'buyer' : 'farmer',
      locationName: body.locationName || req.user.locationName || '',
    });

    return res.status(201).json({ quote });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function respondQuote(req, res) {
  try {
    const { status } = req.body || {};
    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "accepted" or "declined".' });
    }

    const quotes = await store.listQuotes();
    const existing = quotes.find((q) => q.quoteId === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Quote not found.' });

    if (
      req.user.role !== 'admin' &&
      existing.buyerUserId !== req.user.userId &&
      existing.farmerUserId !== req.user.userId
    ) {
      return res.status(403).json({ error: 'Not authorized to update this quote.' });
    }

    const updated = await store.updateQuoteStatus(req.params.id, status);
    let transaction = null;

    if (status === 'accepted') {
      if (existing.batchId) {
        const batch = await store.getBatchById(existing.batchId);
        if (batch) {
          const remaining = Math.max(0, Number(batch.quantityKg) - Number(existing.quantityKg));
          await store.updateBatch(batch.batchId, {
            quantityKg: remaining,
            status: remaining <= 0 ? 'sold' : 'active',
          });
        }
      }

      transaction = await store.createTransaction({
        type: 'quote_accepted',
        sellerUserId: existing.farmerUserId,
        sellerName: existing.farmerName,
        buyerUserId: existing.buyerUserId,
        buyerName: existing.buyerName,
        itemName: existing.itemName,
        quantityKg: existing.quantityKg,
        amountInr: existing.totalAmount,
        status: 'settled',
        locationName: existing.locationName,
        summary: `Direct quote accepted (${existing.quantityKg} kg @ ₹${existing.offeredPricePerKg}/kg)`,
      });
    }

    return res.json({ quote: updated, transaction });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// --- POS ORDERS ---
export async function listOrders(req, res) {
  try {
    let orders = await store.listOrders();
    if (req.user.role === 'buyer') {
      orders = orders.filter((o) => o.buyerUserId === req.user.userId);
    } else if (req.user.role === 'farmer') {
      orders = orders.filter((o) => o.items?.some((it) => it.farmerUserId === req.user.userId));
    }
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function createPosOrder(req, res) {
  try {
    const { items, locationName } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    let produceSubtotal = 0;
    let deliveryCharges = 0;
    let totalKg = 0;
    const processedItems = [];

    for (const cartItem of items) {
      const batch = await store.getBatchById(cartItem.batchId);
      if (!batch || batch.status === 'sold') {
        return res.status(400).json({ error: `Batch ${cartItem.batchId} is no longer available.` });
      }
      const qty = Math.min(Number(cartItem.quantityKg || 0), Number(batch.quantityKg));
      if (qty <= 0) {
        return res.status(400).json({ error: `Invalid quantity for ${batch.itemName}.` });
      }
      const lineSubtotal = Math.round(qty * Number(batch.pricePerKg) * 100) / 100;
      const deliverySelected = Boolean(cartItem.deliverySelected && batch.deliveryAvailable);
      const delFee = deliverySelected ? Number(batch.deliveryFee || 0) : 0;

      produceSubtotal += lineSubtotal;
      deliveryCharges += delFee;
      totalKg += qty;

      processedItems.push({
        batchId: batch.batchId,
        farmerUserId: batch.farmerUserId,
        farmerName: batch.farmerName,
        itemId: batch.itemId,
        itemName: batch.itemName,
        quantityKg: qty,
        pricePerKg: batch.pricePerKg,
        deliverySelected,
        deliveryFee: delFee,
        lineSubtotal,
      });

      const remaining = Math.max(0, Number(batch.quantityKg) - qty);
      await store.updateBatch(batch.batchId, {
        quantityKg: remaining,
        status: remaining <= 0 ? 'sold' : 'active',
      });
    }

    const packagingFee = Math.round(totalKg * 2 * 100) / 100; // ₹2/kg crate fee
    const handlingFee = Math.round(produceSubtotal * 0.015 * 100) / 100; // 1.5% handling fee
    const grandTotal = Math.round((produceSubtotal + deliveryCharges + packagingFee + handlingFee) * 100) / 100;

    const order = await store.createOrder({
      buyerUserId: req.user.userId,
      buyerName: req.user.name,
      items: processedItems,
      produceSubtotal,
      deliveryCharges,
      packagingFee,
      handlingFee,
      grandTotal,
      locationName: locationName || req.user.locationName || '',
    });

    // Log a transaction per seller/batch line so Admin sees exact farm-to-buyer settlement
    const transactions = [];
    for (const line of processedItems) {
      const shareRatio = produceSubtotal > 0 ? line.lineSubtotal / produceSubtotal : 1 / processedItems.length;
      const txAmount =
        line.lineSubtotal +
        line.deliveryFee +
        Math.round((line.quantityKg * 2 + handlingFee * shareRatio) * 100) / 100;

      const tx = await store.createTransaction({
        type: 'pos_order',
        sellerUserId: line.farmerUserId,
        sellerName: line.farmerName,
        buyerUserId: req.user.userId,
        buyerName: req.user.name,
        itemName: line.itemName,
        quantityKg: line.quantityKg,
        amountInr: txAmount,
        status: 'completed',
        locationName: locationName || req.user.locationName || '',
        summary: `POS Order ${order.orderId} (${line.quantityKg} kg @ ₹${line.pricePerKg}/kg${
          line.deliverySelected ? ' + Delivery' : ''
        })`,
      });
      transactions.push(tx);
    }

    return res.status(201).json({ order, transactions });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// Farmer/Buyer personal transactions view
export async function listMyTransactions(req, res) {
  try {
    let txs = await store.listTransactions();
    if (req.user.role === 'farmer') {
      txs = txs.filter((t) => t.sellerUserId === req.user.userId);
    } else if (req.user.role === 'buyer') {
      txs = txs.filter((t) => t.buyerUserId === req.user.userId);
    }
    return res.json({ transactions: txs });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
