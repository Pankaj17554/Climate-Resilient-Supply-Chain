import { store } from '../services/dataStore.js';
import { broadcastEvent } from '../services/eventBus.js';
import { computeDynamicMarkdown } from '../services/spoilageSimulator.js';

// --- DEMAND ALERTS ---
export async function listAlerts(_req, res) {
  try {
    const alerts = await store.listAlerts();
    const batches = await store.listBatches();

    const enriched = alerts.map((a) => {
      const fulfilledKg = Number(a.fulfilledKg || (a.status === 'supplied' ? a.quantityKg : 0));
      const fillPct = Math.min(100, Math.round((fulfilledKg / Math.max(1, Number(a.quantityKg))) * 100));
      const matchedFarmers = batches.filter((b) => b.itemId === a.itemId && b.status === 'active').length;
      return {
        ...a,
        fulfilledKg,
        remainingKg: Math.max(0, Number(a.quantityKg) - fulfilledKg),
        fillPct,
        matchedFarmers,
        contributions: Array.isArray(a.contributions) ? a.contributions : [],
      };
    });

    return res.json({ alerts: enriched });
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

    broadcastEvent('alert_created', {
      alertId: alert.alertId,
      itemName: alert.itemName,
      quantityKg: alert.quantityKg,
      buyerName: alert.buyerName,
    });
    return res.status(201).json({ alert });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// Supports both full fulfillment & multi-farmer pooled fulfillment (FPO aggregation)
export async function supplyAlert(req, res) {
  try {
    const alerts = await store.listAlerts();
    const target = alerts.find((a) => a.alertId === req.params.id);
    if (!target) return res.status(404).json({ error: 'Demand alert not found.' });
    if (target.status === 'supplied') {
      return res.status(400).json({ error: 'This buyer alert has already been completely fulfilled.' });
    }

    const requestedKg = req.body?.quantityKg ? Number(req.body.quantityKg) : null;
    const result = await store.supplyAlertPartial(req.params.id, req.user, requestedKg);
    if (!result) return res.status(404).json({ error: 'Demand alert not found.' });

    const { alert: updated, addedKg, isComplete } = result;
    const amountInr = Number(addedKg) * Number(target.targetPricePerKg);
    const transaction = await store.createTransaction({
      type: 'alert_supply',
      sellerUserId: req.user.userId,
      sellerName: req.user.name,
      buyerUserId: target.buyerUserId,
      buyerName: target.buyerName,
      itemName: target.itemName,
      quantityKg: addedKg,
      amountInr,
      status: 'completed',
      locationName: target.locationName,
      summary: `${isComplete ? 'Fulfilled' : 'Pooled partial supply'} (${addedKg} kg @ ₹${target.targetPricePerKg}/kg • ${updated.fulfilledKg}/${target.quantityKg} kg total)`,
    });

    broadcastEvent('alert_supplied', {
      alertId: updated.alertId,
      itemName: target.itemName,
      addedKg,
      status: updated.status,
    });
    return res.json({ alert: updated, transaction, addedKg });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// --- MULTI-ROUND NEGOTIATION QUOTES ---
export async function listQuotes(req, res) {
  try {
    let quotes = await store.listQuotes();
    if (req.user.role === 'farmer') {
      quotes = quotes.filter((q) => q.farmerUserId === req.user.userId);
    } else if (req.user.role === 'buyer') {
      quotes = quotes.filter((q) => q.buyerUserId === req.user.userId);
    }
    const now = Date.now();
    const enriched = quotes.map((q) => {
      const expired = q.expiresAt && new Date(q.expiresAt).getTime() < now && ['pending', 'countered'].includes(q.status);
      return {
        ...q,
        status: expired ? 'expired' : q.status,
        history: Array.isArray(q.history) ? q.history : [],
      };
    });
    return res.json({ quotes: enriched });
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

    const qty = Number(body.quantityKg);
    const rate = Number(body.offeredPricePerKg);
    const quote = await store.createQuote({
      batchId: body.batchId || '',
      farmerUserId: req.user.role === 'farmer' ? req.user.userId : body.farmerUserId,
      farmerName: req.user.role === 'farmer' ? req.user.name : body.farmerName,
      buyerUserId: req.user.role === 'buyer' ? req.user.userId : body.buyerUserId,
      buyerName: req.user.role === 'buyer' ? req.user.name : body.buyerName,
      itemId: body.itemId,
      itemName: body.itemName,
      quantityKg: qty,
      offeredPricePerKg: rate,
      deliveryRequested: body.deliveryRequested ?? true,
      deliveryFee: Number(body.deliveryFee ?? 150),
      initiatedBy: req.user.role === 'buyer' ? 'buyer' : 'farmer',
      locationName: body.locationName || req.user.locationName || '',
    });

    const expiresAt = new Date(Date.now() + 48 * 3600000).toISOString();
    const volumeTiers = [
      { minKg: Math.max(50, Math.round(qty * 0.5)), pricePerKg: rate },
      { minKg: qty, pricePerKg: Number((rate * 0.96).toFixed(1)) },
      { minKg: Math.round(qty * 2), pricePerKg: Number((rate * 0.91).toFixed(1)) },
    ];
    const history = [
      {
        round: 1,
        byRole: req.user.role,
        byName: req.user.name,
        pricePerKg: rate,
        quantityKg: qty,
        note: body.note || 'Initial offer',
        at: new Date().toISOString(),
      },
    ];
    const enriched = await store.updateQuoteStatus(quote.quoteId, 'pending', {
      expiresAt,
      history,
      volumeTiers,
      round: 1,
    });

    broadcastEvent('quote_created', { quoteId: quote.quoteId, itemName: quote.itemName, buyerName: quote.buyerName });
    return res.status(201).json({ quote: enriched || quote });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function respondQuote(req, res) {
  try {
    const { status, counterPricePerKg, counterQtyKg, note } = req.body || {};
    if (!['accepted', 'declined', 'countered'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "accepted", "declined", or "countered".' });
    }

    const existing = await store.getQuoteById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Quote not found.' });

    if (
      req.user.role !== 'admin' &&
      existing.buyerUserId !== req.user.userId &&
      existing.farmerUserId !== req.user.userId
    ) {
      return res.status(403).json({ error: 'Not authorized to update this quote.' });
    }

    const prevHistory = Array.isArray(existing.history) ? existing.history : [];
    const nextRound = Number(existing.round || prevHistory.length || 1) + 1;

    if (status === 'countered') {
      const nextPrice = Number(counterPricePerKg ?? existing.offeredPricePerKg);
      const nextQty = Number(counterQtyKg ?? existing.quantityKg);
      if (nextPrice <= 0 || nextQty <= 0) {
        return res.status(400).json({ error: 'Counter price and quantity must be positive.' });
      }
      const delFee = existing.deliveryRequested ? Number(existing.deliveryFee || 0) : 0;
      const newTotal = Math.round((nextQty * nextPrice + delFee) * 100) / 100;
      const newHistory = [
        ...prevHistory,
        {
          round: nextRound,
          byRole: req.user.role,
          byName: req.user.name,
          pricePerKg: nextPrice,
          quantityKg: nextQty,
          note: note || `Counter offer: ₹${nextPrice}/kg for ${nextQty} kg`,
          at: new Date().toISOString(),
        },
      ];
      const updated = await store.updateQuoteStatus(req.params.id, 'countered', {
        offeredPricePerKg: nextPrice,
        quantityKg: nextQty,
        totalAmount: newTotal,
        lastOfferBy: req.user.role,
        round: nextRound,
        history: newHistory,
        expiresAt: new Date(Date.now() + 48 * 3600000).toISOString(),
      });
      broadcastEvent('quote_updated', { quoteId: updated.quoteId, status: 'countered', by: req.user.name });
      return res.json({ quote: updated, transaction: null });
    }

    const updated = await store.updateQuoteStatus(req.params.id, status, {
      history: [
        ...prevHistory,
        {
          round: nextRound,
          byRole: req.user.role,
          byName: req.user.name,
          pricePerKg: existing.offeredPricePerKg,
          quantityKg: existing.quantityKg,
          note: note || `Quote ${status}`,
          at: new Date().toISOString(),
        },
      ],
    });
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
        summary: `Direct quote accepted after ${nextRound - 1} round(s) (${existing.quantityKg} kg @ ₹${existing.offeredPricePerKg}/kg)`,
      });
    }

    broadcastEvent('quote_updated', { quoteId: updated.quoteId, status });
    return res.json({ quote: updated, transaction });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// --- POS ORDERS (Atomic Stock Locking + Escrow + Delivery OTP) ---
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

    // Phase 1: Atomic stock validation (reject with 409 Conflict before mutating anything!)
    const validatedLines = [];
    for (const cartItem of items) {
      const batch = await store.getBatchById(cartItem.batchId);
      if (!batch || batch.status === 'sold') {
        return res.status(409).json({ error: `Batch ${cartItem.batchId} is no longer available (stock conflict).` });
      }
      const qty = Number(cartItem.quantityKg || 0);
      if (qty <= 0) {
        return res.status(400).json({ error: `Invalid quantity for ${batch.itemName}.` });
      }
      if (qty > Number(batch.quantityKg)) {
        return res.status(409).json({
          error: `Only ${batch.quantityKg} kg remaining for ${batch.itemName} (requested ${qty} kg). Please refresh your cart.`,
        });
      }
      validatedLines.push({ cartItem, batch, qty });
    }

    // Phase 2: Commit stock updates & compute totals (applying dynamic markdown price when active)
    let produceSubtotal = 0;
    let deliveryCharges = 0;
    let totalKg = 0;
    const processedItems = [];

    for (const { cartItem, batch, qty } of validatedLines) {
      const md = computeDynamicMarkdown(batch);
      const unitPrice = md.dynamicPricePerKg;
      const lineSubtotal = Math.round(qty * unitPrice * 100) / 100;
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
        pricePerKg: unitPrice,
        originalPricePerKg: batch.pricePerKg,
        discountPct: md.discountPct,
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

    const packagingFee = Math.round(totalKg * 2 * 100) / 100;
    const handlingFee = Math.round(produceSubtotal * 0.015 * 100) / 100;
    const grandTotal = Math.round((produceSubtotal + deliveryCharges + packagingFee + handlingFee) * 100) / 100;
    const deliveryOtp = String(Math.floor(1000 + Math.random() * 9000));

    const order = await store.createOrder({
      buyerUserId: req.user.userId,
      buyerName: req.user.name,
      items: processedItems,
      produceSubtotal,
      deliveryCharges,
      packagingFee,
      handlingFee,
      grandTotal,
      escrowStatus: 'held',
      deliveryOtp,
      locationName: locationName || req.user.locationName || '',
    });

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
        status: 'escrow_held',
        locationName: locationName || req.user.locationName || '',
        summary: `POS Order ${order.orderId} (${line.quantityKg} kg @ ₹${line.pricePerKg}/kg${
          line.discountPct > 0 ? ` [-${line.discountPct}% freshness markdown]` : ''
        }${line.deliverySelected ? ' + Delivery' : ''})`,
      });
      transactions.push(tx);
    }

    broadcastEvent('order_created', { orderId: order.orderId, buyerName: order.buyerName, grandTotal });
    return res.status(201).json({ order, transactions });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// Release Escrow via 4-digit Proof-of-Delivery OTP
export async function confirmOrderDelivery(req, res) {
  try {
    const order = await store.getOrderById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (req.user.role !== 'admin' && order.buyerUserId !== req.user.userId) {
      return res.status(403).json({ error: 'Only the ordering buyer or admin can release escrow.' });
    }
    if (order.escrowStatus === 'released') {
      return res.json({ order, message: 'Escrow already released.' });
    }
    const providedOtp = String(req.body?.otp || '').trim();
    if (order.deliveryOtp && providedOtp && providedOtp !== String(order.deliveryOtp)) {
      return res.status(400).json({ error: 'Invalid delivery OTP code.' });
    }
    const updated = await store.updateOrder(req.params.id, {
      escrowStatus: 'released',
      deliveredAt: new Date().toISOString(),
    });
    broadcastEvent('order_updated', { orderId: order.orderId, escrowStatus: 'released' });
    return res.json({ order: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// --- RECURRING STANDING ORDERS ---
export async function listRecurringOrders(req, res) {
  try {
    let subs = await store.listRecurringOrders();
    if (req.user.role === 'buyer') {
      subs = subs.filter((s) => s.buyerUserId === req.user.userId);
    }
    return res.json({ subscriptions: subs });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function createRecurringOrder(req, res) {
  try {
    const { itemId, itemName, quantityKg, maxPricePerKg, cadence } = req.body || {};
    if (!itemId || !itemName || !quantityKg || !maxPricePerKg) {
      return res.status(400).json({ error: 'itemId, itemName, quantityKg, and maxPricePerKg are required.' });
    }
    const sub = await store.createRecurringOrder({
      buyerUserId: req.user.userId,
      buyerName: req.user.name,
      itemId,
      itemName,
      quantityKg,
      maxPricePerKg,
      cadence: cadence || 'weekly',
    });
    return res.status(201).json({ subscription: sub });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function toggleRecurringOrder(req, res) {
  try {
    const subs = await store.listRecurringOrders();
    const target = subs.find((s) => s.subId === req.params.id);
    if (!target) return res.status(404).json({ error: 'Standing order not found.' });
    const nextStatus = target.status === 'active' ? 'paused' : 'active';
    const updated = await store.updateRecurringOrder(req.params.id, { status: nextStatus });
    return res.json({ subscription: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// --- BUYER PROCUREMENT & CO2 ANALYTICS ---
export async function getBuyerAnalytics(req, res) {
  try {
    let orders = await store.listOrders();
    let txs = await store.listTransactions();
    if (req.user.role === 'buyer') {
      orders = orders.filter((o) => o.buyerUserId === req.user.userId);
      txs = txs.filter((t) => t.buyerUserId === req.user.userId);
    }
    const totalSpendInr = Math.round(txs.reduce((s, t) => s + Number(t.amountInr || 0), 0));
    const totalKgProcured = Math.round(txs.reduce((s, t) => s + Number(t.quantityKg || 0), 0));
    const avgPricePerKg = totalKgProcured > 0 ? Number((totalSpendInr / totalKgProcured).toFixed(1)) : 0;
    const estMandiSavingsInr = Math.round(totalSpendInr * 0.085); // ~8.5% middleman commission avoided
    const co2SavedKg = Math.round(totalKgProcured * 0.62); // short-chain + waste avoided factor
    const escrowHeldCount = orders.filter((o) => o.escrowStatus === 'held').length;

    return res.json({
      totalSpendInr,
      totalKgProcured,
      avgPricePerKg,
      estMandiSavingsInr,
      co2SavedKg,
      orderCount: orders.length,
      escrowHeldCount,
    });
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
