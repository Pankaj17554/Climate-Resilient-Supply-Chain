import { store } from '../services/dataStore.js';
import { simulateSpoilageAndProfit } from '../services/spoilageSimulator.js';

export async function queryAssistant(req, res) {
  try {
    const query = String(req.body?.query || '').trim();
    const lang = String(req.body?.lang || 'en');
    const weather = req.body?.weather || { temperature_c: 29, humidity_pct: 66, rain_prob: 18 };
    const lower = query.toLowerCase();

    const [batches, alerts, quotes, advisories] = await Promise.all([
      store.listBatches(),
      store.listAlerts(),
      store.listQuotes(),
      store.listAdvisories(),
    ]);

    const myBatches =
      req.user?.role === 'farmer'
        ? batches.filter((b) => b.farmerUserId === req.user.userId)
        : batches;
    const sortedUrgent = [...myBatches].sort((a, b) => Number(b.spoilagePct || 0) - Number(a.spoilagePct || 0));
    const topRisk = sortedUrgent[0];
    const openAlerts = alerts.filter((a) => a.status !== 'supplied');
    const myPendingQuotes = quotes.filter((q) => ['pending', 'countered'].includes(q.status));

    if (/(urgent|sell first|spoil|risk|highest|which batch|कोणता माल|पहले बेच)/.test(lower) && topRisk) {
      const sim = simulateSpoilageAndProfit({
        crop: topRisk.itemId,
        storage: topRisk.storageType,
        storage_days: topRisk.storageDays,
        quantity_kg: topRisk.quantityKg,
        current_price: topRisk.pricePerKg,
        temperature_c: weather.temperature_c,
        humidity_pct: weather.humidity_pct,
        rain_prob: weather.rain_prob,
      });
      return res.json({
        reply: `Based on your live stock (${myBatches.length} active batches), **${topRisk.itemName}** (${topRisk.quantityKg} kg in ${topRisk.storageType}) is highest urgency at **${topRisk.spoilagePct}%** spoilage risk. Recommendation: **${sim.recommendation}**. Optimal split: Sell ${sim.optimal_split.sell_pct}% today / Store ${sim.optimal_split.store_pct}% (est. ₹${sim.optimal_split.total_net.toLocaleString('en-IN')}).`,
        grounded: true,
        lang,
      });
    }

    if (/(quote|offer|negotiation|pending|counter|भाव)/.test(lower)) {
      if (myPendingQuotes.length === 0) {
        return res.json({ reply: 'You have 0 pending or countered quotes right now.', grounded: true, lang });
      }
      const q = myPendingQuotes[0];
      return res.json({
        reply: `You have ${myPendingQuotes.length} active quote(s). Latest: **${q.itemName}** (${q.quantityKg} kg @ ₹${q.offeredPricePerKg}/kg, status: ${q.status}) with ${q.buyerName || q.farmerName}. You can accept, decline, or send a counter-offer right from the portal.`,
        grounded: true,
        lang,
      });
    }

    if (/(alert|demand|buyer|order|खरेदीदार|मागणी)/.test(lower) && openAlerts.length > 0) {
      const top = openAlerts.slice(0, 3).map((a) => `${a.itemName} ${a.quantityKg}kg @ ₹${a.targetPricePerKg}/kg (${a.buyerName})`).join('; ');
      return res.json({
        reply: `There are ${openAlerts.length} open buyer demand alerts right now: ${top}. Farmers can co-fulfill large alerts using Pooled Fulfillment.`,
        grounded: true,
        lang,
      });
    }

    if (/(advisory|warning|weather|rain|हवामान|पाऊस)/.test(lower)) {
      const latestAdv = advisories[0];
      const advLine = latestAdv ? ` Latest Admin Advisory: "${latestAdv.title}" — ${latestAdv.message}.` : '';
      return res.json({
        reply: `Live field weather: ${weather.temperature_c}°C, ${weather.humidity_pct}% RH, ${weather.rain_prob}% rain probability.${advLine}`,
        grounded: true,
        lang,
      });
    }

    if (topRisk) {
      return res.json({
        reply: `Account snapshot: ${myBatches.length} active lot(s), ${openAlerts.length} open demand alert(s), ${myPendingQuotes.length} active quote(s). Highest spoilage risk right now is ${topRisk.itemName} (${topRisk.spoilagePct}%). Ask "which batch is urgent?", "my pending quotes", or "open buyer alerts".`,
        grounded: true,
        lang,
      });
    }

    return res.json({ reply: null, grounded: false, lang });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
