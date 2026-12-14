import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ShoppingCart,
  Truck,
  CheckCircle2,
  XCircle,
  Megaphone,
  Plus,
  Minus,
  Trash2,
  Receipt,
  MapPin,
} from 'lucide-react';
import api from '../api/client';
import { CATALOG_ITEMS, getCatalogItem, getItemLabel } from '../data/cropCatalog';

export default function BuyerPOS({ user, t, lang, locationState }) {
  const [batches, setBatches] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [deliveryOnly, setDeliveryOnly] = useState(false);
  const [cart, setCart] = useState([]);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [toast, setToast] = useState('');

  // Broadcast demand alert state
  const [alertItemId, setAlertItemId] = useState('tomato');
  const [alertQty, setAlertQty] = useState(200);
  const [alertPrice, setAlertPrice] = useState(30);

  const showNotice = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadMarketplace = async () => {
    try {
      const [bRes, qRes, aRes, oRes] = await Promise.all([
        api.get('/batches', {
          params: {
            lat: locationState.lat,
            lon: locationState.lon,
            search: search || undefined,
            category,
            deliveryOnly,
          },
        }),
        api.get('/quotes'),
        api.get('/alerts'),
        api.get('/orders'),
      ]);
      setBatches(bRes.data.batches || []);
      setQuotes(qRes.data.quotes || []);
      setAlerts(aRes.data.alerts || []);
      setOrders(oRes.data.orders || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadMarketplace();
  }, [locationState.lat, locationState.lon, search, category, deliveryOnly]);

  const addToCart = (batch) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.batchId === batch.batchId);
      if (existing) {
        return prev.map((c) =>
          c.batchId === batch.batchId
            ? { ...c, quantityKg: Math.min(batch.quantityKg, c.quantityKg + 25) }
            : c
        );
      }
      return [
        ...prev,
        {
          batchId: batch.batchId,
          farmerUserId: batch.farmerUserId,
          farmerName: batch.farmerName,
          itemId: batch.itemId,
          itemName: batch.itemName,
          pricePerKg: batch.pricePerKg,
          maxKg: batch.quantityKg,
          quantityKg: Math.min(50, batch.quantityKg),
          deliveryAvailable: batch.deliveryAvailable,
          deliverySelected: Boolean(batch.deliveryAvailable),
          deliveryFee: batch.deliveryFee || 0,
        },
      ];
    });
    showNotice(`Added ${getItemLabel(batch.itemId, lang)} from ${batch.farmerName} to POS cart`);
  };

  const updateCartQty = (batchId, qty) => {
    setCart((prev) =>
      prev.map((c) =>
        c.batchId === batchId ? { ...c, quantityKg: Math.max(1, Math.min(c.maxKg, Number(qty) || 1)) } : c
      )
    );
  };

  const toggleCartDelivery = (batchId) => {
    setCart((prev) =>
      prev.map((c) => (c.batchId === batchId ? { ...c, deliverySelected: !c.deliverySelected } : c))
    );
  };

  const removeFromCart = (batchId) => {
    setCart((prev) => prev.filter((c) => c.batchId !== batchId));
  };

  // POS Billing Math: subtotal, delivery, ₹2/kg packaging/crate fee, 1.5% handling fee
  const billing = useMemo(() => {
    const produceSubtotal = cart.reduce((s, c) => s + c.quantityKg * c.pricePerKg, 0);
    const deliveryCharges = cart.reduce((s, c) => s + (c.deliverySelected && c.deliveryAvailable ? c.deliveryFee : 0), 0);
    const totalKg = cart.reduce((s, c) => s + c.quantityKg, 0);
    const packagingFee = totalKg * 2;
    const handlingFee = Math.round(produceSubtotal * 0.015 * 100) / 100;
    const grandTotal = Math.round((produceSubtotal + deliveryCharges + packagingFee + handlingFee) * 100) / 100;
    return { produceSubtotal, deliveryCharges, packagingFee, handlingFee, grandTotal };
  }, [cart]);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    try {
      const res = await api.post('/orders', {
        items: cart.map((c) => ({
          batchId: c.batchId,
          quantityKg: c.quantityKg,
          deliverySelected: c.deliverySelected,
        })),
        locationName: locationState.locationName,
      });
      setLastReceipt(res.data.order);
      setCart([]);
      await loadMarketplace();
      showNotice(`POS Purchase ${res.data.order.orderId} completed!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'POS checkout failed');
    }
  };

  const handleQuoteResponse = async (quoteId, status) => {
    try {
      await api.patch(`/quotes/${quoteId}`, { status });
      await loadMarketplace();
      showNotice(`Quote ${quoteId} marked as ${status}.`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to update quote');
    }
  };

  const handleBroadcastAlert = async (e) => {
    e.preventDefault();
    const item = getCatalogItem(alertItemId);
    try {
      await api.post('/alerts', {
        itemId: item.id,
        itemName: item.names.en,
        quantityKg: alertQty,
        targetPricePerKg: alertPrice,
        locationName: locationState.locationName,
        coordinates: { lat: locationState.lat, lon: locationState.lon },
      });
      await loadMarketplace();
      showNotice(`Broadcast sent for ${alertQty} kg ${getItemLabel(item.id, lang)}!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to broadcast demand alert');
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-cyan-600 text-white px-4 py-3 rounded-2xl shadow-2xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div>
        <h2 className="font-display text-2xl md:text-3xl font-bold text-white">{t.buyer.portalTitle}</h2>
        <p className="text-sm text-slate-200/85 mt-0.5">{t.buyer.portalSub}</p>
      </div>

      {/* Search & Filter Bar */}
      <div className="glass-dark rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
        <div className="relative w-full sm:flex-1 sm:min-w-[230px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.buyer.searchPlaceholder}
            className="w-full bg-slate-900/75 border border-white/15 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-cyan-400"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="flex-1 sm:flex-none bg-slate-900/75 border border-white/15 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-white outline-none"
          >
            <option value="all">{t.buyer.allCategories}</option>
            <option value="vegetable">{t.buyer.vegetables}</option>
            <option value="fruit">{t.buyer.fruits}</option>
            <option value="field_crop">{t.buyer.fieldCrops}</option>
          </select>

          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-white cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={deliveryOnly}
              onChange={(e) => setDeliveryOnly(e.target.checked)}
              className="accent-cyan-400 w-4 h-4"
            />
            <Truck className="w-4 h-4 text-cyan-300" />
            <span>{t.buyer.deliveryOnly}</span>
          </label>
        </div>
      </div>

      {/* Main Grid: Farmer Batch Cards + POS Billing Counter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Farmer Batch Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
          {batches.map((b) => {
            const item = getCatalogItem(b.itemId);
            return (
              <div key={b.batchId} className="glass-dark hover-lift rounded-2xl p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-3xl">{item.emoji}</span>
                      <div>
                        <h3 className="font-black text-white text-base">{getItemLabel(b.itemId, lang)}</h3>
                        <div className="text-xs text-slate-300">
                          {b.farmerName} • <span className="font-mono text-cyan-300">{b.farmerUserId}</span>
                        </div>
                      </div>
                    </div>
                    <span className="font-numeric text-sm font-extrabold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-xl">
                      ₹{b.pricePerKg}/kg
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-200">
                    <div className="bg-white/5 rounded-xl p-2">
                      <span className="text-slate-400 block">Stock</span>
                      <strong>{b.quantityKg} kg</strong>
                    </div>
                    <div className="bg-white/5 rounded-xl p-2">
                      <span className="text-slate-400 block">Distance</span>
                      <strong className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-cyan-300" />
                        {b.distanceKm} km
                      </strong>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                      Grade {b.grade} • {b.storageType}
                    </span>
                    {b.deliveryAvailable ? (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200">
                        🚚 Delivery ₹{b.deliveryFee}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-300">
                        Farm-gate pickup
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => addToCart(b)}
                  className="w-full py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  {t.buyer.addToCart}
                </button>
              </div>
            );
          })}
          {batches.length === 0 && (
            <div className="sm:col-span-2 glass-dark rounded-2xl p-8 text-center text-slate-300 text-sm">
              No matching batches found. Try clearing filters or changing location.
            </div>
          )}
        </div>

        {/* Right: POS Billing Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-dark rounded-3xl p-5 space-y-4 border border-cyan-400/25">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-cyan-300" />
                <h3 className="font-display text-lg font-bold text-white">{t.buyer.posTitle}</h3>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-200">
                {cart.length} items
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="text-xs text-slate-300 py-6 text-center bg-white/5 rounded-2xl">
                Tap <strong>{t.buyer.addToCart}</strong> on any farmer batch to generate a live POS invoice.
              </div>
            ) : (
              <>
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {cart.map((c) => (
                    <div key={c.batchId} className="bg-white/5 rounded-2xl p-3 space-y-2 border border-white/10">
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-white">
                            {getItemLabel(c.itemId, lang)} ({c.farmerName})
                          </div>
                          <div className="text-slate-300">₹{c.pricePerKg}/kg • Max {c.maxKg} kg</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(c.batchId)}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(c.batchId, c.quantityKg - 10)}
                            className="w-6 h-6 rounded-lg bg-white/10 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            value={c.quantityKg}
                            onChange={(e) => updateCartQty(c.batchId, e.target.value)}
                            className="w-16 text-center bg-slate-900 border border-white/15 rounded-lg py-0.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => updateCartQty(c.batchId, c.quantityKg + 10)}
                            className="w-6 h-6 rounded-lg bg-white/10 text-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <span className="text-[11px] text-slate-300">kg</span>
                        </div>

                        {c.deliveryAvailable && (
                          <label className="flex items-center gap-1.5 text-[11px] text-cyan-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={c.deliverySelected}
                              onChange={() => toggleCartDelivery(c.batchId)}
                              className="accent-cyan-400"
                            />
                            Delivery (+₹{c.deliveryFee})
                          </label>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* POS Breakdown */}
                <div className="font-numeric border-t border-white/10 pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span>{t.buyer.produceSubtotal}</span>
                    <span>₹{billing.produceSubtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.buyer.deliveryCharges}</span>
                    <span>₹{billing.deliveryCharges.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.buyer.packagingFee}</span>
                    <span>₹{billing.packagingFee.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{t.buyer.handlingFee}</span>
                    <span>₹{billing.handlingFee.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-base font-black text-emerald-300 pt-2 border-t border-white/10">
                    <span>{t.buyer.grandTotal}</span>
                    <span>₹{billing.grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg cursor-pointer"
                >
                  {t.buyer.completeOrder}
                </button>
              </>
            )}

            {lastReceipt && (
              <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-2xl p-3 text-xs text-emerald-100 space-y-1">
                <div className="font-black">✅ Receipt {lastReceipt.orderId} Saved</div>
                <div>
                  Paid ₹{Number(lastReceipt.grandTotal).toLocaleString('en-IN')} for {lastReceipt.items?.length} lot(s).
                </div>
              </div>
            )}
          </div>

          {/* Broadcast Demand Alert Form */}
          <form onSubmit={handleBroadcastAlert} className="glass-dark rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Megaphone className="w-4 h-4 text-amber-300" />
              <span>{t.buyer.broadcastTitle}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={alertItemId}
                onChange={(e) => {
                  const item = getCatalogItem(e.target.value);
                  setAlertItemId(item.id);
                  setAlertPrice(item.defaultPrice);
                }}
                className="col-span-3 sm:col-span-1 bg-slate-900/80 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white"
              >
                {CATALOG_ITEMS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.emoji} {getItemLabel(item.id, lang)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="10"
                value={alertQty}
                onChange={(e) => setAlertQty(Number(e.target.value))}
                placeholder="Qty kg"
                className="bg-slate-900/80 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white"
              />
              <input
                type="number"
                min="1"
                value={alertPrice}
                onChange={(e) => setAlertPrice(Number(e.target.value))}
                placeholder="₹/kg"
                className="bg-slate-900/80 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              {t.buyer.postAlert}
            </button>
          </form>
        </div>
      </div>

      {/* Incoming Farmer Quotes + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-dark rounded-3xl p-5 space-y-3">
          <h3 className="text-base font-bold text-white">{t.buyer.incomingQuotes}</h3>
          <div className="space-y-2.5">
            {quotes.map((q) => (
              <div
                key={q.quoteId}
                className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-white text-sm">
                    {getCatalogItem(q.itemId).emoji} {getItemLabel(q.itemId, lang)} — {q.quantityKg} kg @ ₹{q.offeredPricePerKg}/kg
                  </div>
                  <div className="text-xs text-slate-300">
                    From {q.farmerName} ({q.farmerUserId}) • Total ₹{Number(q.totalAmount).toLocaleString('en-IN')}
                  </div>
                </div>

                {q.status === 'pending' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuoteResponse(q.quoteId, 'accepted')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {t.buyer.accept}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuoteResponse(q.quoteId, 'declined')}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> {t.buyer.decline}
                    </button>
                  </div>
                ) : (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      q.status === 'accepted' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {q.status}
                  </span>
                )}
              </div>
            ))}
            {quotes.length === 0 && <div className="text-xs text-slate-400">No incoming quotes yet.</div>}
          </div>
        </div>

        <div className="glass-dark rounded-3xl p-5 space-y-3">
          <h3 className="text-base font-bold text-white">Recent POS Orders & Active Broadcasts</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {orders.slice(0, 4).map((o) => (
              <div key={o.orderId} className="bg-white/5 rounded-xl p-3 text-xs flex justify-between items-center">
                <div>
                  <div className="font-bold text-cyan-300 font-mono">{o.orderId}</div>
                  <div className="text-slate-300">{o.items?.map((i) => `${i.itemName} (${i.quantityKg}kg)`).join(', ')}</div>
                </div>
                <div className="font-black text-white">₹{Number(o.grandTotal).toLocaleString('en-IN')}</div>
              </div>
            ))}
            {alerts.slice(0, 3).map((a) => (
              <div key={a.alertId} className="bg-amber-500/10 border border-amber-400/20 rounded-xl p-3 text-xs flex justify-between items-center">
                <div>
                  <div className="font-bold text-amber-200">
                    Alert {a.alertId}: {getItemLabel(a.itemId, lang)} ({a.quantityKg} kg)
                  </div>
                  <div className="text-slate-300">Target ₹{a.targetPricePerKg}/kg</div>
                </div>
                <span className="uppercase font-bold text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white">
                  {a.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
