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
  Package,
  IndianRupee,
  ArrowUpDown,
  Repeat,
  Leaf,
  Lock,
  MessageSquare,
  Route,
} from 'lucide-react';
import api from '../api/client';
import { CATALOG_ITEMS, getCatalogItem, getItemLabel } from '../data/cropCatalog';
import {
  KpiCard,
  EmptyState,
  SectionHeader,
  RefreshButton,
  KpiRowSkeleton,
  Skeleton,
} from '../components/ui/UiPrimitives';

export default function BuyerPOS({ user, t, lang, locationState, liveTick = 0 }) {
  const [batches, setBatches] = useState([]);
  const [routeBundle, setRouteBundle] = useState(null);
  const [quotes, setQuotes] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [deliveryOnly, setDeliveryOnly] = useState(false);
  const [maxDistanceKm, setMaxDistanceKm] = useState('');
  const [minGrade, setMinGrade] = useState('');
  const [sortBy, setSortBy] = useState('nearest');
  const [cart, setCart] = useState([]);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [toast, setToast] = useState('');

  // Negotiation Counter-Offer & Delivery OTP state
  const [counterDraft, setCounterDraft] = useState({});
  const [activeCounterId, setActiveCounterId] = useState('');
  const [otpInputs, setOtpInputs] = useState({});

  // Loading & Refresh UX states
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Broadcast demand alert state
  const [alertItemId, setAlertItemId] = useState('tomato');
  const [alertQty, setAlertQty] = useState(200);
  const [alertPrice, setAlertPrice] = useState(30);

  // Standing / Recurring order state
  const [subItemId, setSubItemId] = useState('onion');
  const [subQty, setSubQty] = useState(150);
  const [subMaxPrice, setSubMaxPrice] = useState(34);
  const [subCadence, setSubCadence] = useState('weekly');

  const showNotice = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadMarketplace = async ({ manual = false } = {}) => {
    if (manual || !initialLoading) setRefreshing(true);
    try {
      const [bRes, qRes, aRes, oRes, sRes, anRes] = await Promise.allSettled([
        api.get('/batches', {
          params: {
            lat: locationState.lat,
            lon: locationState.lon,
            search: search || undefined,
            category,
            deliveryOnly,
            maxDistanceKm: maxDistanceKm || undefined,
            minGrade: minGrade || undefined,
          },
        }),
        api.get('/quotes'),
        api.get('/alerts'),
        api.get('/orders'),
        api.get('/orders/recurring'),
        api.get('/buyer/analytics'),
      ]);
      if (bRes.status === 'fulfilled') {
        setBatches(bRes.value.data.batches || []);
        setRouteBundle(bRes.value.data.routeBundle || null);
      }
      if (qRes.status === 'fulfilled') setQuotes(qRes.value.data.quotes || []);
      if (aRes.status === 'fulfilled') setAlerts(aRes.value.data.alerts || []);
      if (oRes.status === 'fulfilled') setOrders(oRes.value.data.orders || []);
      if (sRes.status === 'fulfilled') setSubscriptions(sRes.value.data.subscriptions || []);
      if (anRes.status === 'fulfilled') setAnalytics(anRes.value.data);
    } catch (err) {
      console.error(err);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadMarketplace();
  }, [locationState.lat, locationState.lon, search, category, deliveryOnly, maxDistanceKm, minGrade, liveTick]);

  const addToCart = (batch) => {
    const unitPrice = batch.dynamicPricePerKg ?? batch.pricePerKg;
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
          pricePerKg: unitPrice,
          originalPricePerKg: batch.pricePerKg,
          discountPct: batch.discountPct || 0,
          maxKg: batch.quantityKg,
          quantityKg: Math.min(50, batch.quantityKg),
          deliveryAvailable: batch.deliveryAvailable,
          deliverySelected: Boolean(batch.deliveryAvailable),
          deliveryFee: batch.deliveryFee || 0,
        },
      ];
    });
    showNotice(
      `Added ${getItemLabel(batch.itemId, lang)} @ ₹${unitPrice}/kg${batch.discountPct ? ` (-${batch.discountPct}% freshness markdown)` : ''}`
    );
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
      await loadMarketplace({ manual: true });
      showNotice(`POS Order ${res.data.order.orderId} locked in escrow! OTP: ${res.data.order.deliveryOtp}`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'POS checkout failed (stock conflict)');
    }
  };

  const handleConfirmDelivery = async (order) => {
    try {
      await api.post(`/orders/${order.orderId}/confirm-delivery`, {
        otp: otpInputs[order.orderId] || order.deliveryOtp,
      });
      await loadMarketplace({ manual: true });
      showNotice(`Escrow released for ${order.orderId}!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'OTP verification failed');
    }
  };

  const handleQuoteResponse = async (quoteId, status, extra = {}) => {
    try {
      await api.patch(`/quotes/${quoteId}`, { status, ...extra });
      setActiveCounterId('');
      await loadMarketplace({ manual: true });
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
      await loadMarketplace({ manual: true });
      showNotice(`Broadcast sent for ${alertQty} kg ${getItemLabel(item.id, lang)}!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to broadcast demand alert');
    }
  };

  const handleCreateSubscription = async (e) => {
    e.preventDefault();
    const item = getCatalogItem(subItemId);
    try {
      await api.post('/orders/recurring', {
        itemId: item.id,
        itemName: item.names.en,
        quantityKg: subQty,
        maxPricePerKg: subMaxPrice,
        cadence: subCadence,
      });
      await loadMarketplace({ manual: true });
      showNotice(`Standing order scheduled for ${subQty} kg ${item.names.en} (${subCadence})!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to create standing order');
    }
  };

  const handleToggleSubscription = async (subId) => {
    try {
      await api.patch(`/orders/recurring/${subId}/toggle`);
      await loadMarketplace({ manual: true });
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to update subscription');
    }
  };

  const sortedBatches = useMemo(() => {
    return [...batches].sort((a, b) => {
      if (sortBy === 'price_asc') return (a.dynamicPricePerKg ?? a.pricePerKg) - (b.dynamicPricePerKg ?? b.pricePerKg);
      if (sortBy === 'stock_desc') return b.quantityKg - a.quantityKg;
      return (a.distanceKm || 0) - (b.distanceKm || 0);
    });
  }, [batches, sortBy]);

  if (initialLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading marketplace">
        <div className="cw-card rounded-2xl p-6 space-y-2.5">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <KpiRowSkeleton count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="cw-card rounded-2xl p-5 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
          <div className="lg:col-span-4 cw-card rounded-2xl p-5 space-y-3">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-[#0F1F16] text-white px-4 py-3 rounded-xl shadow-lg font-medium text-xs sm:text-sm flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      <section className="cw-card rounded-2xl p-5 sm:p-6">
        <SectionHeader
          eyebrow="Direct Procurement Terminal"
          title={t.buyer.portalTitle}
          subtitle={t.buyer.portalSub}
          action={<RefreshButton loading={refreshing} onClick={() => loadMarketplace({ manual: true })} />}
        />
      </section>

      {/* Procurement + Sustainability Analytics KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="POS Cart Total"
          value={`₹${billing.grandTotal.toLocaleString('en-IN')}`}
          hint={`${cart.length} lot(s) • Atomic lock`}
          icon={ShoppingCart}
          tone="lime"
        />
        <KpiCard
          label="Mandi Fees Saved"
          value={`₹${Number(analytics?.estMandiSavingsInr ?? 0).toLocaleString('en-IN')}`}
          hint={`Across ${analytics?.totalKgProcured ?? 0} kg sourced`}
          icon={IndianRupee}
          tone="emerald"
        />
        <KpiCard
          label="CO₂ Waste Saved"
          value={`${analytics?.co2SavedKg ?? 0} kg`}
          hint="Short-chain procurement impact"
          icon={Leaf}
          tone="cyan"
        />
        <KpiCard
          label="Escrow Held Orders"
          value={analytics?.escrowHeldCount ?? 0}
          hint={`${quotes.filter((q) => ['pending', 'countered'].includes(q.status)).length} active quote(s)`}
          icon={Lock}
          tone="amber"
        />
      </section>

      {/* Route-Clustered Multi-Farm Bundle Suggestion */}
      {routeBundle && (
        <div className="rounded-2xl bg-[#ECFDF3] border border-[#BBF7D0] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#166534]">
          <div className="inline-flex items-center gap-2 font-semibold">
            <Route className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            <span>{routeBundle.label}:</span>
            <span className="font-normal">
              {routeBundle.stops.map((s) => `${s.itemName} (${s.distanceKm} km)`).join(' → ')}
            </span>
          </div>
          <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-[#BBF7D0]">
            1-Truck Pickup
          </span>
        </div>
      )}

      {/* Search, Sort & SLA Filter Bar */}
      <section className="cw-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative w-full md:flex-1">
            <Search className="w-4 h-4 text-[#73857A] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.buyer.searchPlaceholder}
              aria-label={t.buyer.searchPlaceholder}
              className="focus-ring w-full cw-input rounded-xl pl-10 pr-4 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(e.target.value)}
              aria-label="Max distance filter"
              className="cw-input rounded-xl px-2.5 py-2 text-xs font-semibold"
            >
              <option value="">Any Distance</option>
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="20">Within 20 km</option>
            </select>

            <select
              value={minGrade}
              onChange={(e) => setMinGrade(e.target.value)}
              aria-label="Minimum grade filter"
              className="cw-input rounded-xl px-2.5 py-2 text-xs font-semibold"
            >
              <option value="">Any Grade</option>
              <option value="A">Grade A Only</option>
              <option value="B">Grade B+</option>
            </select>

            <div className="flex items-center gap-1.5 cw-input rounded-xl px-3 py-2">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#0284C7] shrink-0" aria-hidden="true" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort batches"
                className="bg-transparent text-xs font-semibold text-[#0F1F16] outline-none"
              >
                <option value="nearest">Nearest First</option>
                <option value="price_asc">Lowest Price (₹/kg)</option>
                <option value="stock_desc">Highest Stock (kg)</option>
              </select>
            </div>

            <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] text-xs font-semibold text-[#0F1F16] cursor-pointer shrink-0">
              <input type="checkbox" checked={deliveryOnly} onChange={(e) => setDeliveryOnly(e.target.checked)} className="accent-[#15803D] w-4 h-4" />
              <Truck className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <span>{t.buyer.deliveryOnly}</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by crop category">
          {[
            { id: 'all', label: t.buyer.allCategories },
            { id: 'vegetable', label: t.buyer.vegetables },
            { id: 'fruit', label: t.buyer.fruits },
            { id: 'field_crop', label: t.buyer.fieldCrops },
          ].map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat.id)}
                className={`focus-ring px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  active
                    ? 'bg-[#ECFDF3] text-[#166534] border-[#15803D]'
                    : 'bg-white text-[#52665A] border-[#E2E8E2] hover:border-[#CDD8CD]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Catalog Grid (8 cols) + Sticky POS Billing Counter (4 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
          {sortedBatches.map((b) => {
            const item = getCatalogItem(b.itemId);
            const effPrice = b.dynamicPricePerKg ?? b.pricePerKg;
            return (
              <article key={b.batchId} className="cw-card cw-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3.5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-11 h-11 rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] flex items-center justify-center text-2xl shrink-0" aria-hidden="true">
                        {item.emoji}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[#0F1F16] text-base leading-tight">
                          {getItemLabel(b.itemId, lang)}
                        </h3>
                        <div className="text-xs text-[#52665A] truncate">{b.farmerName}</div>
                        <div className="font-mono text-[10px] text-[#73857A]">
                          {b.farmerUserId} • {b.shelfDaysRemaining ?? 5}d shelf
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-numeric text-sm font-bold text-[#15803D] bg-[#ECFDF3] border border-[#BBF7D0] px-2.5 py-1 rounded-xl tabular-nums block">
                        ₹{effPrice}/kg
                      </span>
                      {b.discountPct > 0 && (
                        <span className="font-mono text-[10px] text-[#DC2626] font-bold block mt-0.5 line-through">
                          ₹{b.pricePerKg} (-{b.discountPct}%)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-numeric tabular-nums">
                    <div className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-2.5">
                      <span className="font-sans text-[10px] text-[#73857A] block">Available Stock</span>
                      <strong className="text-[#0F1F16]">{b.quantityKg} kg</strong>
                    </div>
                    <div className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-2.5">
                      <span className="font-sans text-[10px] text-[#73857A] block">Distance</span>
                      <strong className="inline-flex items-center gap-1 text-[#0F1F16]">
                        <MapPin className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                        {b.distanceKm} km
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-[#F1F5F1] text-[#52665A] font-medium">
                      Grade {b.grade} • {b.storageType}
                    </span>
                    {b.clearanceActive && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] font-semibold">
                        Clearance -{b.discountPct}%
                      </span>
                    )}
                    {b.deliveryAvailable ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#0284C7] font-semibold">
                        Delivery ₹{b.deliveryFee}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-[#F6F8F6] border border-[#E2E8E2] text-[#73857A]">
                        Farm-gate pickup
                      </span>
                    )}
                  </div>
                </div>

                <button type="button" onClick={() => addToCart(b)} className="focus-ring w-full py-2.5 rounded-xl cw-btn-primary text-xs flex items-center justify-center gap-1.5">
                  <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.buyer.addToCart}
                </button>
              </article>
            );
          })}
          {batches.length === 0 && (
            <div className="sm:col-span-2">
              <EmptyState icon={Package} title="No matching batches found" description="Try clearing SLA or search filters." />
            </div>
          )}
        </div>

        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <article className="cw-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#0F1F16]">{t.buyer.posTitle}</h2>
              </div>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button type="button" onClick={() => setCart([])} className="focus-ring text-[11px] font-semibold text-[#DC2626] hover:bg-[#FEE2E2] px-2 py-1 rounded-lg transition">
                    Clear
                  </button>
                )}
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#ECFDF3] text-[#166534]">
                  {cart.length} lots
                </span>
              </div>
            </div>

            {cart.length === 0 ? (
              <div className="text-xs text-[#73857A] py-8 px-4 text-center bg-[#F6F8F6] rounded-xl border border-dashed border-[#CDD8CD]">
                Tap <strong className="text-[#0F1F16]">{t.buyer.addToCart}</strong> on any batch to create an escrow-protected POS order.
              </div>
            ) : (
              <>
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 cw-scroll">
                  {cart.map((c) => (
                    <div key={c.batchId} className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-[#0F1F16] truncate">
                            {getItemLabel(c.itemId, lang)} ({c.farmerName})
                          </div>
                          <div className="font-mono text-[10px] text-[#73857A] tabular-nums">
                            ₹{c.pricePerKg}/kg{c.discountPct > 0 ? ` (-${c.discountPct}%)` : ''} • Max {c.maxKg} kg
                          </div>
                        </div>
                        <button type="button" onClick={() => removeFromCart(c.batchId)} className="focus-ring p-1 text-[#73857A] hover:text-[#DC2626] rounded" aria-label="Remove item">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => updateCartQty(c.batchId, c.quantityKg - 10)} className="focus-ring w-7 h-7 rounded-lg bg-white border border-[#E2E8E2] text-[#0F1F16] flex items-center justify-center">
                            <Minus className="w-3 h-3" />
                          </button>
                          <input type="number" value={c.quantityKg} onChange={(e) => updateCartQty(c.batchId, e.target.value)} className="w-16 text-center cw-input rounded-lg py-1 text-xs font-numeric tabular-nums" />
                          <button type="button" onClick={() => updateCartQty(c.batchId, c.quantityKg + 10)} className="focus-ring w-7 h-7 rounded-lg bg-white border border-[#E2E8E2] text-[#0F1F16] flex items-center justify-center">
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {c.deliveryAvailable && (
                          <label className="flex items-center gap-1.5 text-[11px] text-[#0284C7] font-medium cursor-pointer">
                            <input type="checkbox" checked={c.deliverySelected} onChange={() => toggleCartDelivery(c.batchId)} className="accent-[#0284C7]" />
                            Delivery (+₹{c.deliveryFee})
                          </label>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="font-numeric tabular-nums border-t border-[#E2E8E2] pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#52665A]"><span className="font-sans">{t.buyer.produceSubtotal}</span><span>₹{billing.produceSubtotal.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-[#52665A]"><span className="font-sans">{t.buyer.deliveryCharges}</span><span>₹{billing.deliveryCharges.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-[#52665A]"><span className="font-sans">{t.buyer.packagingFee}</span><span>₹{billing.packagingFee.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-[#52665A]"><span className="font-sans">{t.buyer.handlingFee}</span><span>₹{billing.handlingFee.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-base font-bold text-[#15803D] pt-2.5 border-t border-[#E2E8E2]">
                    <span className="font-sans text-[#0F1F16]">{t.buyer.grandTotal}</span>
                    <span>₹{billing.grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <button type="button" onClick={handleCheckout} className="focus-ring w-full py-2.5 rounded-xl cw-btn-primary text-sm">
                  {t.buyer.completeOrder}
                </button>
              </>
            )}

            {lastReceipt && (
              <div className="bg-[#ECFDF3] border border-[#BBF7D0] rounded-xl p-3 text-xs text-[#166534] space-y-1">
                <div className="font-bold">Receipt {lastReceipt.orderId} • Escrow Held</div>
                <div className="font-numeric tabular-nums">
                  Paid ₹{Number(lastReceipt.grandTotal).toLocaleString('en-IN')} • Delivery OTP: <strong>{lastReceipt.deliveryOtp}</strong>
                </div>
              </div>
            )}
          </article>

          <form onSubmit={handleBroadcastAlert} className="cw-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F1F16]">
              <Megaphone className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              <span>{t.buyer.broadcastTitle}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={alertItemId}
                onChange={(e) => {
                  const item = getCatalogItem(e.target.value);
                  setAlertItemId(item.id);
                  setAlertPrice(item.defaultPrice);
                }}
                className="col-span-2 cw-input rounded-xl px-3 py-2 text-xs"
              >
                {CATALOG_ITEMS.map((item) => (
                  <option key={item.id} value={item.id}>{item.emoji} {getItemLabel(item.id, lang)}</option>
                ))}
              </select>
              <input type="number" min="10" value={alertQty} onChange={(e) => setAlertQty(Number(e.target.value))} placeholder="Qty kg" className="cw-input rounded-xl px-3 py-2 text-xs font-numeric tabular-nums" />
              <input type="number" min="1" value={alertPrice} onChange={(e) => setAlertPrice(Number(e.target.value))} placeholder="₹/kg" className="cw-input rounded-xl px-3 py-2 text-xs font-numeric tabular-nums" />
            </div>
            <button type="submit" className="focus-ring w-full py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-xs transition">
              {t.buyer.postAlert}
            </button>
          </form>

          {/* Standing / Recurring Orders */}
          <form onSubmit={handleCreateSubscription} className="cw-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F1F16]">
              <Repeat className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
              <span>Recurring Standing Order</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={subItemId} onChange={(e) => setSubItemId(e.target.value)} className="col-span-2 cw-input rounded-xl px-3 py-2 text-xs">
                {CATALOG_ITEMS.map((item) => (
                  <option key={item.id} value={item.id}>{item.emoji} {getItemLabel(item.id, lang)}</option>
                ))}
              </select>
              <input type="number" min="10" value={subQty} onChange={(e) => setSubQty(Number(e.target.value))} className="cw-input rounded-xl px-3 py-2 text-xs font-numeric tabular-nums" />
              <input type="number" min="1" value={subMaxPrice} onChange={(e) => setSubMaxPrice(Number(e.target.value))} className="cw-input rounded-xl px-3 py-2 text-xs font-numeric tabular-nums" />
              <select value={subCadence} onChange={(e) => setSubCadence(e.target.value)} className="col-span-2 cw-input rounded-xl px-3 py-2 text-xs">
                <option value="weekly">Weekly Basket</option>
                <option value="biweekly">Bi-Weekly Basket</option>
                <option value="monthly">Monthly Bulk</option>
              </select>
            </div>
            <button type="submit" className="focus-ring w-full py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-xs transition">
              Schedule Standing Order
            </button>
            {subscriptions.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {subscriptions.slice(0, 3).map((s) => (
                  <div key={s.subId} className="rounded-lg bg-[#F6F8F6] border border-[#E2E8E2] px-2.5 py-2 text-[11px] flex items-center justify-between gap-2">
                    <span className="truncate text-[#0F1F16] font-medium">
                      {s.itemName} • {s.quantityKg} kg ({s.cadence})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleSubscription(s.subId)}
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        s.status === 'active' ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#F1F5F1] text-[#73857A]'
                      }`}
                    >
                      {s.status}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      </section>

      {/* Multi-Round Quotes & Escrow Orders */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <article className="lg:col-span-7 cw-card rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            <h3 className="text-base font-bold text-[#0F1F16]">{t.buyer.incomingQuotes} (Negotiation Engine)</h3>
          </div>
          <div className="space-y-3">
            {quotes.map((q) => {
              const isOpen = ['pending', 'countered'].includes(q.status);
              const draft = counterDraft[q.quoteId] || { price: q.offeredPricePerKg, qty: q.quantityKg, note: '' };
              return (
                <div key={q.quoteId} className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[#0F1F16] text-sm">
                        <span aria-hidden="true">{getCatalogItem(q.itemId).emoji}</span>{' '}
                        {getItemLabel(q.itemId, lang)} —{' '}
                        <span className="font-numeric tabular-nums">{q.quantityKg} kg @ ₹{q.offeredPricePerKg}/kg</span>
                      </div>
                      <div className="text-xs text-[#52665A] mt-0.5">
                        {q.farmerName} • Total{' '}
                        <strong className="text-[#15803D] font-numeric tabular-nums">
                          ₹{Number(q.totalAmount).toLocaleString('en-IN')}
                        </strong>{' '}
                        • Round {q.round || 1}
                      </div>
                    </div>

                    {isOpen ? (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button type="button" onClick={() => setActiveCounterId(activeCounterId === q.quoteId ? '' : q.quoteId)} className="focus-ring px-3 py-1.5 rounded-xl bg-[#FEF3C7] text-[#B45309] font-semibold text-xs">
                          Counter
                        </button>
                        <button type="button" onClick={() => handleQuoteResponse(q.quoteId, 'accepted')} className="focus-ring px-3 py-1.5 rounded-xl cw-btn-primary text-xs inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> {t.buyer.accept}
                        </button>
                        <button type="button" onClick={() => handleQuoteResponse(q.quoteId, 'declined')} className="focus-ring px-3 py-1.5 rounded-xl bg-[#FEE2E2] text-[#DC2626] font-semibold text-xs inline-flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" /> {t.buyer.decline}
                        </button>
                      </div>
                    ) : (
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${q.status === 'accepted' ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEE2E2] text-[#DC2626]'}`}>
                        {q.status}
                      </span>
                    )}
                  </div>

                  {activeCounterId === q.quoteId && (
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8E2]">
                      <input type="number" value={draft.price} onChange={(e) => setCounterDraft({ ...counterDraft, [q.quoteId]: { ...draft, price: e.target.value } })} placeholder="₹/kg" className="cw-input rounded-lg px-2.5 py-1.5 text-xs font-numeric" />
                      <input type="number" value={draft.qty} onChange={(e) => setCounterDraft({ ...counterDraft, [q.quoteId]: { ...draft, qty: e.target.value } })} placeholder="kg" className="cw-input rounded-lg px-2.5 py-1.5 text-xs font-numeric" />
                      <input type="text" value={draft.note} onChange={(e) => setCounterDraft({ ...counterDraft, [q.quoteId]: { ...draft, note: e.target.value } })} placeholder="Note..." className="cw-input rounded-lg px-2.5 py-1.5 text-xs" />
                      <button
                        type="button"
                        onClick={() => handleQuoteResponse(q.quoteId, 'countered', { counterPricePerKg: Number(draft.price), counterQtyKg: Number(draft.qty), note: draft.note })}
                        className="focus-ring px-3 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-xs"
                      >
                        Send Counter
                      </button>
                    </div>
                  )}

                  {Array.isArray(q.history) && q.history.length > 0 && (
                    <div className="text-[11px] text-[#73857A] border-t border-[#E2E8E2] pt-2 space-y-1">
                      {q.history.slice(-2).map((h, i) => (
                        <div key={i}>
                          <strong>R{h.round} ({h.byName}):</strong> ₹{h.pricePerKg}/kg × {h.quantityKg} kg — {h.note}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {quotes.length === 0 && (
              <div className="text-xs text-[#73857A] py-6 text-center bg-[#F6F8F6] rounded-xl">No incoming quotes yet.</div>
            )}
          </div>
        </article>

        <article className="lg:col-span-5 cw-card rounded-2xl p-5 space-y-3.5">
          <h3 className="text-base font-bold text-[#0F1F16]">Orders (Escrow Release) &amp; Broadcasts</h3>
          <div className="space-y-2.5 max-h-80 overflow-y-auto cw-scroll pr-1">
            {orders.slice(0, 5).map((o) => (
              <div key={o.orderId} className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-3 text-xs space-y-2">
                <div className="flex justify-between items-center gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-[#0284C7] font-mono">{o.orderId}</div>
                    <div className="text-[#52665A] truncate">
                      {o.items?.map((i) => `${i.itemName} (${i.quantityKg}kg)`).join(', ')}
                    </div>
                  </div>
                  <div className="font-numeric font-bold text-[#0F1F16] shrink-0 tabular-nums">
                    ₹{Number(o.grandTotal).toLocaleString('en-IN')}
                  </div>
                </div>
                {o.escrowStatus === 'held' ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={otpInputs[o.orderId] || ''}
                      onChange={(e) => setOtpInputs({ ...otpInputs, [o.orderId]: e.target.value })}
                      placeholder={o.deliveryOtp ? `OTP ${o.deliveryOtp}` : '4-digit OTP'}
                      className="flex-1 cw-input rounded-lg px-2 py-1 text-[11px] font-mono"
                    />
                    <button type="button" onClick={() => handleConfirmDelivery(o)} className="focus-ring px-2.5 py-1 rounded-lg cw-btn-primary text-[11px]">
                      Release Escrow
                    </button>
                  </div>
                ) : (
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] text-[10px] font-semibold">
                    Escrow {o.escrowStatus || 'completed'}
                  </span>
                )}
              </div>
            ))}
            {alerts.slice(0, 3).map((a) => (
              <div key={a.alertId} className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3 text-xs flex justify-between items-center gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#92400E] truncate">
                    Alert {a.alertId}: {getItemLabel(a.itemId, lang)} ({a.fulfilledKg || 0}/{a.quantityKg} kg)
                  </div>
                  <div className="text-[#52665A]">Target ₹{a.targetPricePerKg}/kg</div>
                </div>
                <span className="uppercase font-semibold text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#FDE68A] text-[#92400E] shrink-0">
                  {a.status}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
