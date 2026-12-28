import crypto from 'crypto';
import { store, isMongoReady } from '../services/dataStore.js';
import { hashPassword, sanitizeUser } from '../services/passwordUtils.js';
import { broadcastEvent, getActiveSseClientCount } from '../services/eventBus.js';
import { CROP_DECAY } from '../services/spoilageSimulator.js';

function computeTrustScore(user, txs) {
  const userTxs = txs.filter(
    (t) => t.sellerUserId === user.userId || t.buyerUserId === user.userId
  );
  const disputes = userTxs.filter((t) => t.dispute && t.dispute.status !== 'dismissed').length;
  let score = user.status === 'verified' ? 84 : user.status === 'pending' ? 62 : 25;
  score += Math.min(14, userTxs.length * 2);
  score -= disputes * 12;
  return Math.min(100, Math.max(0, Math.round(score)));
}

function chainAuditHashes(transactions) {
  let prev = 'GENESIS';
  return [...transactions].reverse().map((tx) => {
    const raw = `${prev}|${tx.txId}|${tx.amountInr}|${tx.sellerUserId}|${tx.buyerUserId}|${tx.createdAt}`;
    const auditHash = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12).toUpperCase();
    prev = auditHash;
    return { ...tx, auditHash };
  }).reverse();
}

export async function getAdminOverview(req, res) {
  try {
    const range = String(req.query.range || '30d');
    const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
    const cutoff = Date.now() - days * 86400000;

    const [users, batches, quotes, alerts, orders, transactions, advisories] = await Promise.all([
      store.listUsers(),
      store.listBatches(),
      store.listQuotes(),
      store.listAlerts(),
      store.listOrders(),
      store.listTransactions(),
      store.listAdvisories(),
    ]);

    const rangedTxs = transactions.filter((t) => new Date(t.createdAt || Date.now()).getTime() >= cutoff);
    const totalVolumeInr =
      Math.round(transactions.reduce((sum, tx) => sum + Number(tx.amountInr || 0), 0) * 100) / 100;

    const rescuedTxs = transactions.filter((t) => t.type === 'rescue_plan_b');
    const spoilagePreventedKg = Math.round(rescuedTxs.reduce((s, t) => s + Number(t.quantityKg || 0), 0));
    const spoilagePreventedInr = Math.round(rescuedTxs.reduce((s, t) => s + Number(t.amountInr || 0), 0));
    const openDisputes = transactions.filter((t) => t.dispute && ['open', 'investigating'].includes(t.dispute.status)).length;
    const co2SavedKg = Math.round(transactions.reduce((s, t) => s + Number(t.quantityKg || 0), 0) * 0.55);

    // Time-series GMV trend (last 7 buckets)
    const buckets = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const dayKey = d.toISOString().slice(0, 10);
      const volume = Math.round(
        rangedTxs
          .filter((t) => {
            if (!t.createdAt) return false;
            const iso = t.createdAt instanceof Date ? t.createdAt.toISOString() : new Date(t.createdAt).toISOString();
            return iso.slice(0, 10) === dayKey;
          })
          .reduce((s, t) => s + Number(t.amountInr || 0), 0)
      );
      buckets.push({ date: label, volume });
    }

    // Automated Anomaly Detection
    const anomalies = [];
    const highRiskBatches = batches.filter((b) => Number(b.spoilagePct || 0) >= 25);
    if (highRiskBatches.length > 0) {
      anomalies.push({
        id: 'ANM-SPOIL',
        severity: 'warning',
        title: `${highRiskBatches.length} batch(es) above 25% spoilage risk`,
        detail: highRiskBatches.map((b) => `${b.itemName} (${b.spoilagePct}%)`).slice(0, 3).join(', '),
      });
    }
    const largeTxs = transactions.filter((t) => Number(t.amountInr || 0) > 25000);
    if (largeTxs.length > 0) {
      anomalies.push({
        id: 'ANM-VOL',
        severity: 'info',
        title: `${largeTxs.length} high-value settlement(s) (>₹25k)`,
        detail: `Largest: ₹${Math.round(Math.max(...largeTxs.map((t) => Number(t.amountInr || 0)))).toLocaleString('en-IN')}`,
      });
    }
    if (openDisputes > 0) {
      anomalies.push({
        id: 'ANM-DSP',
        severity: 'danger',
        title: `${openDisputes} open dispute(s) pending arbitration`,
        detail: 'Review evidence notes in Live Transaction Monitor below.',
      });
    }

    return res.json({
      range,
      counts: {
        users: users.length,
        verifiedUsers: users.filter((u) => u.status === 'verified').length,
        suspendedUsers: users.filter((u) => u.status === 'suspended').length,
        activeBatches: batches.filter((b) => b.status === 'active').length,
        quotes: quotes.length,
        openAlerts: alerts.filter((a) => a.status !== 'supplied').length,
        posOrders: orders.length,
        transactions: transactions.length,
        totalVolumeInr,
        spoilagePreventedKg,
        spoilagePreventedInr,
        co2SavedKg,
        openDisputes,
        advisoriesCount: advisories.length,
      },
      dailyVolume: buckets,
      anomalies,
      databaseMode: isMongoReady() ? 'MongoDB (2dsphere)' : 'Local Persistent Store',
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function listUsers(_req, res) {
  try {
    const [users, txs] = await Promise.all([store.listUsers(), store.listTransactions()]);
    const enriched = users.map((u) => ({
      ...sanitizeUser(u),
      trustScore: computeTrustScore(u, txs),
      kycStage: u.kycStage || (u.status === 'verified' ? 'verified' : u.status === 'pending' ? 'docs_submitted' : 'unverified'),
    }));
    return res.json({ users: enriched });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function addUser(req, res) {
  try {
    const { name, username, password, userId, role, buyerType, locationName, phone } = req.body || {};
    if (!name || !username || !password || !['farmer', 'buyer', 'admin'].includes(role)) {
      return res.status(400).json({
        error: 'Valid name, username, password, and role (farmer/buyer/admin) are required.',
      });
    }
    if (String(password).length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });
    }
    const user = await store.createUser({
      name,
      username,
      passwordHash: hashPassword(password),
      userId,
      role,
      buyerType,
      locationName,
      phone,
      status: 'verified',
    });
    broadcastEvent('user_updated', { userId: user.userId, action: 'created' });
    return res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

export async function updateUserStatus(req, res) {
  try {
    const { status } = req.body || {};
    if (!['verified', 'pending', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Use verified, pending, or suspended.' });
    }
    if (req.params.userId.toUpperCase() === req.user.userId && status === 'suspended') {
      return res.status(400).json({ error: 'You cannot suspend your own active Admin account.' });
    }
    const updated = await store.updateUserStatus(req.params.userId, status);
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    broadcastEvent('user_updated', { userId: updated.userId, status });
    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function listAllTransactions(req, res) {
  try {
    const typeFilter = String(req.query.type || 'all');
    const search = String(req.query.search || '').trim().toLowerCase();
    let transactions = chainAuditHashes(await store.listTransactions());

    if (typeFilter !== 'all') {
      transactions = transactions.filter((t) => t.type === typeFilter);
    }
    if (search) {
      transactions = transactions.filter(
        (t) =>
          t.txId.toLowerCase().includes(search) ||
          t.sellerName.toLowerCase().includes(search) ||
          t.sellerUserId.toLowerCase().includes(search) ||
          t.buyerName.toLowerCase().includes(search) ||
          t.buyerUserId.toLowerCase().includes(search) ||
          t.itemName.toLowerCase().includes(search) ||
          (t.locationName || '').toLowerCase().includes(search)
      );
    }

    return res.json({ transactions });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// Dispute Resolution & Escrow Arbitration
export async function updateTransactionDispute(req, res) {
  try {
    const { status, reason, refundInr } = req.body || {};
    if (!['open', 'investigating', 'refunded', 'dismissed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid dispute status.' });
    }
    const existing = await store.getTransactionById(req.params.txId);
    if (!existing) return res.status(404).json({ error: 'Transaction not found.' });

    const dispute = {
      status,
      reason: String(reason || existing.dispute?.reason || 'Quality / grade review').slice(0, 240),
      refundInr: Number(refundInr ?? existing.dispute?.refundInr ?? 0),
      updatedBy: req.user.userId,
      updatedAt: new Date().toISOString(),
    };

    const nextTxStatus =
      status === 'refunded'
        ? 'refunded'
        : status === 'open' || status === 'investigating'
        ? 'disputed'
        : 'settled';

    const updated = await store.updateTransaction(req.params.txId, {
      dispute,
      status: nextTxStatus,
    });

    broadcastEvent('dispute_updated', { txId: existing.txId, disputeStatus: status });
    return res.json({ transaction: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// CSV Regulatory Export with SHA-256 ledger checksum
export async function exportTransactionsCsv(_req, res) {
  try {
    const txs = chainAuditHashes(await store.listTransactions());
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = [
      'TxID',
      'AuditHash',
      'Type',
      'SellerID',
      'SellerName',
      'BuyerID',
      'BuyerName',
      'Crop',
      'QtyKg',
      'AmountINR',
      'Status',
      'Dispute',
      'Location',
      'Timestamp',
    ].join(',');
    const rows = txs.map((t) =>
      [
        t.txId,
        t.auditHash,
        t.type,
        t.sellerUserId,
        t.sellerName,
        t.buyerUserId,
        t.buyerName,
        t.itemName,
        t.quantityKg,
        t.amountInr,
        t.status,
        t.dispute?.status || 'none',
        t.locationName,
        t.createdAt,
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csv = [header, ...rows].join('\n');
    const checksum = crypto.createHash('sha256').update(csv).digest('hex');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cropwise-ledger.csv"');
    res.setHeader('X-Ledger-SHA256', checksum);
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// Climate Risk Early-Warning Broadcasts
export async function listAdvisories(_req, res) {
  try {
    const advisories = await store.listAdvisories();
    return res.json({ advisories });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function broadcastAdvisory(req, res) {
  try {
    const { title, message, severity, region } = req.body || {};
    if (!title || !message) {
      return res.status(400).json({ error: 'Title and message are required.' });
    }
    const advisory = await store.createAdvisory({
      title: String(title).trim(),
      message: String(message).trim(),
      severity: ['info', 'warning', 'critical'].includes(severity) ? severity : 'warning',
      region: String(region || 'All Regions').trim(),
      createdBy: req.user.userId,
    });
    broadcastEvent('advisory_broadcast', { advisory });
    return res.status(201).json({ advisory });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// System Health & ML Drift Monitor
export async function getSystemHealth(_req, res) {
  try {
    const batches = await store.listBatches();
    const avgSpoilage = batches.length
      ? Number((batches.reduce((s, b) => s + Number(b.spoilagePct || 0), 0) / batches.length).toFixed(1))
      : 0;
    return res.json({
      uptimeSec: Math.round(process.uptime()),
      databaseMode: isMongoReady() ? 'MongoDB (2dsphere)' : 'Local Persistent Store',
      activeSseClients: getActiveSseClientCount(),
      cropsTracked: Object.keys(CROP_DECAY).length,
      mlModel: {
        version: 'cropwise-sim-v0.3',
        estimatedMaePct: 2.1,
        avgPredictedSpoilagePct: avgSpoilage,
        driftStatus: avgSpoilage > 30 ? 'watch' : 'healthy',
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
