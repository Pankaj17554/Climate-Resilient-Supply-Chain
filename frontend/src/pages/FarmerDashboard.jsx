import React, { useEffect, useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Plus,
  AlertTriangle,
  Truck,
  Camera,
  CheckCircle2,
  Building2,
  Send,
  Sparkles,
  Trash2,
  IndianRupee,
  BellRing,
  PackageCheck,
} from 'lucide-react';
import api from '../api/client';
import { CATALOG_ITEMS, getCatalogItem, getItemLabel } from '../data/cropCatalog';
import { generateLocalBuyers } from '../data/locationService';

const PIE_COLORS = ['#10b981', '#06b6d4', '#f59e0b', '#f43f5e', '#8b5cf6', '#3b82f6'];

function SpoilageGauge({ pct = 0, label }) {
  const clamped = Math.min(100, Math.max(0, Number(pct)));
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const strokeColor = clamped >= 20 ? '#fb7185' : clamped >= 10 ? '#fbbf24' : '#34d399';

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-32 h-32">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="11" />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-numeric text-2xl font-extrabold text-white">{clamped.toFixed(1)}%</span>
          <span className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">{label}</span>
        </div>
      </div>
    </div>
  );
}

export default function FarmerPortal({ user, t, lang, locationState, weather }) {
  const [batches, setBatches] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [myTransactions, setMyTransactions] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [evalResult, setEvalResult] = useState(null);
  const [toast, setToast] = useState('');

  // Workbench interactive controls
  const [storageDays, setStorageDays] = useState(4);
  const [storageType, setStorageType] = useState('Godown');
  const [forecastPrice, setForecastPrice] = useState(36);
  const [splitPct, setSplitPct] = useState(70);
  const [grade, setGrade] = useState('A');
  const [photoPreview, setPhotoPreview] = useState(null);

  // Transport & Mandi calculator controls
  const [mandiDistKm, setMandiDistKm] = useState(18);
  const [ratePerKm, setRatePerKm] = useState(28);
  const [apmcCommissionPct, setApmcCommissionPct] = useState(6);
  const [hamaliFee, setHamaliFee] = useState(250);

  // Add batch modal/drawer
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBatch, setNewBatch] = useState({
    itemId: 'tomato',
    quantityKg: 500,
    pricePerKg: 28,
    storageType: 'Godown',
    storageDays: 3,
    grade: 'A',
    deliveryAvailable: true,
    deliveryFee: 160,
  });

  const showNotice = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadData = async () => {
    try {
      const [bRes, aRes, txRes] = await Promise.all([
        api.get('/batches', {
          params: {
            lat: locationState.lat,
            lon: locationState.lon,
            farmerUserId: user.role === 'farmer' ? user.userId : undefined,
          },
        }),
        api.get('/alerts'),
        api.get('/transactions/my'),
      ]);
      const list = bRes.data.batches || [];
      setBatches(list);
      setAlerts(aRes.data.alerts || []);
      setMyTransactions(txRes.data.transactions || []);
      if (list.length > 0 && !selectedBatchId) {
        const first = list[0];
        setSelectedBatchId(first.batchId);
        setStorageDays(first.storageDays ?? 3);
        setStorageType(first.storageType || 'Godown');
        setGrade(first.grade || 'A');
        setForecastPrice(Math.round(first.pricePerKg * 1.18));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [locationState.lat, locationState.lon, user.userId]);

  const selectedBatch = useMemo(
    () => batches.find((b) => b.batchId === selectedBatchId) || batches[0] || null,
    [batches, selectedBatchId]
  );

  // Sync workbench controls when user picks a different batch
  const handleSelectBatch = (b) => {
    setSelectedBatchId(b.batchId);
    setStorageDays(b.storageDays ?? 3);
    setStorageType(b.storageType || 'Godown');
    setGrade(b.grade || 'A');
    setForecastPrice(Math.round(b.pricePerKg * 1.18));
  };

  const gradeMultiplier = grade === 'C' ? 1.85 : grade === 'B' ? 1.35 : 1.0;

  // Live evaluation via Express /api/evaluate
  useEffect(() => {
    if (!selectedBatch) return;
    let cancelled = false;
    const runEval = async () => {
      try {
        const res = await api.post('/evaluate', {
          crop: selectedBatch.itemId,
          storage: storageType,
          storage_days: storageDays,
          quantity_kg: selectedBatch.quantityKg,
          current_price: selectedBatch.pricePerKg,
          forecast_price: forecastPrice,
          temperature_c: weather.temperature_c,
          humidity_pct: weather.humidity_pct,
          rain_prob: weather.rain_prob,
          grade_mult: gradeMultiplier,
          split_sell_pct: splitPct,
        });
        if (!cancelled) setEvalResult(res.data);
      } catch (err) {
        console.error('Evaluation error:', err);
      }
    };
    runEval();
    return () => {
      cancelled = true;
    };
  }, [
    selectedBatch?.batchId,
    selectedBatch?.quantityKg,
    selectedBatch?.pricePerKg,
    storageType,
    storageDays,
    forecastPrice,
    gradeMultiplier,
    splitPct,
    weather.temperature_c,
    weather.humidity_pct,
    weather.rain_prob,
  ]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoPreview(url);
    // Simulate visual freshness analysis from filename/size
    const score = file.size % 3;
    const detected = score === 0 ? 'A' : score === 1 ? 'B' : 'C';
    setGrade(detected);
    showNotice(`Photo Freshness Scanner: Detected Grade ${detected} (${detected === 'A' ? '1.0x' : detected === 'B' ? '1.35x' : '1.85x'} spoilage factor)`);
  };

  const handleAddBatch = async (e) => {
    e.preventDefault();
    const item = getCatalogItem(newBatch.itemId);
    try {
      const res = await api.post('/batches', {
        ...newBatch,
        itemName: item.names.en,
        category: item.category,
        gradeMult: newBatch.grade === 'C' ? 1.85 : newBatch.grade === 'B' ? 1.35 : 1.0,
        locationName: locationState.locationName,
        lat: locationState.lat,
        lon: locationState.lon,
        temperatureC: weather.temperature_c,
        humidityPct: weather.humidity_pct,
        rainProb: weather.rain_prob,
      });
      setShowAddForm(false);
      await loadData();
      if (res.data.batch) {
        handleSelectBatch(res.data.batch);
      }
      showNotice(`Added ${item.names.en} batch (${newBatch.quantityKg} kg) to your inventory!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Could not save batch');
    }
  };

  const handleDeleteBatch = async (batchId, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/batches/${batchId}`);
      await loadData();
      showNotice('Batch removed from active stock.');
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to delete batch');
    }
  };

  const handleSupplyAlert = async (alert) => {
    try {
      await api.post(`/alerts/${alert.alertId}/supply`);
      await loadData();
      showNotice(`Supplied ${alert.quantityKg} kg ${getItemLabel(alert.itemId, lang)} to ${alert.buyerName}!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Could not fulfill alert');
    }
  };

  const handleRescueBatch = async () => {
    if (!selectedBatch) return;
    try {
      await api.post(`/batches/${selectedBatch.batchId}/rescue`);
      await loadData();
      showNotice(`Plan B Rescue activated for ${getItemLabel(selectedBatch.itemId, lang)}!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Could not activate Plan B rescue');
    }
  };

  const localBuyers = useMemo(
    () => generateLocalBuyers(locationState.locationName, locationState.lat, locationState.lon),
    [locationState.locationName, locationState.lat, locationState.lon]
  );

  const handleSendQuote = async (buyer) => {
    if (!selectedBatch) return;
    const qty = Math.min(selectedBatch.quantityKg, buyer.dailyVolumeKg || 200);
    try {
      await api.post('/quotes', {
        batchId: selectedBatch.batchId,
        buyerUserId: buyer.buyerUserId,
        buyerName: buyer.name,
        itemId: selectedBatch.itemId,
        itemName: selectedBatch.itemName,
        quantityKg: qty,
        offeredPricePerKg: selectedBatch.pricePerKg,
        deliveryRequested: selectedBatch.deliveryAvailable,
        deliveryFee: selectedBatch.deliveryFee,
        locationName: locationState.locationName,
      });
      showNotice(`Direct quote sent to ${buyer.name} for ${qty} kg @ ₹${selectedBatch.pricePerKg}/kg!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to send quote');
    }
  };

  // Summary metrics
  const totalValueToday = batches.reduce((s, b) => s + b.quantityKg * b.pricePerKg, 0);
  const avgSpoilage = batches.length
    ? batches.reduce((s, b) => s + (b.spoilagePct || 0), 0) / batches.length
    : 0;

  // Transport & Mandi vs Direct Farm-Gate Math
  const grossSale = selectedBatch ? selectedBatch.quantityKg * selectedBatch.pricePerKg : 0;
  const transportCost = mandiDistKm * ratePerKm;
  const apmcCommission = Math.round((grossSale * apmcCommissionPct) / 100);
  const mandiNet = Math.max(0, Math.round(grossSale - transportCost - apmcCommission - hamaliFee));
  const directNet = Math.round(grossSale);
  const extraProfitSaved = Math.max(0, directNet - mandiNet);

  // Charts data
  const barData = batches.slice(0, 6).map((b) => {
    const sellToday = Math.round(b.quantityKg * b.pricePerKg);
    const estStore = Math.round(b.quantityKg * b.pricePerKg * 1.14 * (1 - (b.spoilagePct || 8) / 100));
    return {
      name: getItemLabel(b.itemId, lang),
      sellToday,
      storeNet: estStore,
    };
  });

  const pieData = useMemo(() => {
    const map = {};
    batches.forEach((b) => {
      const label = getItemLabel(b.itemId, lang);
      map[label] = (map[label] || 0) + b.quantityKg;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [batches, lang]);

  const decisionBadgeStyle = (rec) => {
    if (rec === 'SELL NOW') return 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50';
    if (rec === 'STORE') return 'bg-rose-500/20 text-rose-200 border-rose-400/50';
    return 'bg-amber-500/20 text-amber-200 border-amber-400/50';
  };

  const decisionText = (rec) => {
    if (rec === 'SELL NOW') return t.farmer.sellNow;
    if (rec === 'STORE') return t.farmer.storeAction;
    return t.farmer.splitAction;
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-2xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 border border-emerald-300/40">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header + Add Batch CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl md:text-3xl font-bold text-white">{t.farmer.portalTitle}</h2>
          <p className="text-sm text-slate-200/85 mt-0.5">{t.farmer.portalSub}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.farmer.addBatch}
        </button>
      </div>

      {/* Add Harvest Batch Drawer */}
      {showAddForm && (
        <form
          onSubmit={handleAddBatch}
          className="glass-dark rounded-3xl p-5 md:p-6 border border-emerald-400/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Crop / Vegetable / Fruit (47)</label>
            <select
              value={newBatch.itemId}
              onChange={(e) => {
                const item = getCatalogItem(e.target.value);
                setNewBatch({ ...newBatch, itemId: item.id, pricePerKg: item.defaultPrice });
              }}
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
            >
              {CATALOG_ITEMS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.emoji} {getItemLabel(item.id, lang)} ({item.names.en})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Quantity (kg)</label>
            <input
              type="number"
              min="10"
              value={newBatch.quantityKg}
              onChange={(e) => setNewBatch({ ...newBatch, quantityKg: Number(e.target.value) })}
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Today's Price (₹/kg)</label>
            <input
              type="number"
              min="1"
              step="0.5"
              value={newBatch.pricePerKg}
              onChange={(e) => setNewBatch({ ...newBatch, pricePerKg: Number(e.target.value) })}
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Storage Type</label>
            <select
              value={newBatch.storageType}
              onChange={(e) => setNewBatch({ ...newBatch, storageType: e.target.value })}
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
            >
              <option value="Open">{t.farmer.storageTypes.Open}</option>
              <option value="Godown">{t.farmer.storageTypes.Godown}</option>
              <option value="Cold Storage">{t.farmer.storageTypes['Cold Storage']}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Planned Storage Days (0–14)</label>
            <input
              type="number"
              min="0"
              max="14"
              value={newBatch.storageDays}
              onChange={(e) => setNewBatch({ ...newBatch, storageDays: Number(e.target.value) })}
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Freshness Grade</label>
            <select
              value={newBatch.grade}
              onChange={(e) => setNewBatch({ ...newBatch, grade: e.target.value })}
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
            >
              <option value="A">{t.farmer.gradeA}</option>
              <option value="B">{t.farmer.gradeB}</option>
              <option value="C">{t.farmer.gradeC}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Delivery Fee (₹) if offered</label>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={newBatch.deliveryAvailable}
                onChange={(e) => setNewBatch({ ...newBatch, deliveryAvailable: e.target.checked })}
                className="w-4 h-4 accent-emerald-500"
              />
              <input
                type="number"
                min="0"
                disabled={!newBatch.deliveryAvailable}
                value={newBatch.deliveryFee}
                onChange={(e) => setNewBatch({ ...newBatch, deliveryFee: Number(e.target.value) })}
                className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Save Harvest Batch
            </button>
          </div>
        </form>
      )}

      {/* 4 Farmer-Friendly Top Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-dark hover-lift rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-300">{t.farmer.totalValue}</div>
          <div className="font-numeric text-2xl font-extrabold text-emerald-300 mt-1 flex items-center gap-1">
            <IndianRupee className="w-5 h-5" />
            {totalValueToday.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Across {batches.length} active batches</div>
        </div>

        <div className="glass-dark hover-lift rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-300">{t.farmer.bestAction}</div>
          <div className="text-lg font-black text-white mt-1">
            {evalResult ? decisionText(evalResult.recommendation) : t.farmer.sellNow}
          </div>
          <div className="text-[11px] text-emerald-300 mt-1">
            {selectedBatch ? `${getItemLabel(selectedBatch.itemId, lang)} • ${selectedBatch.quantityKg} kg` : 'Select a batch'}
          </div>
        </div>

        <div className="glass-dark hover-lift rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-300">{t.farmer.avgSpoilage}</div>
          <div className={`font-numeric text-2xl font-extrabold mt-1 ${avgSpoilage >= 20 ? 'text-rose-300' : 'text-amber-300'}`}>
            {avgSpoilage.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Live weather: {weather.temperature_c}°C • {weather.humidity_pct}% RH
          </div>
        </div>

        <div className="glass-dark hover-lift rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-300">{t.farmer.activeBatches}</div>
          <div className="font-numeric text-2xl font-extrabold text-cyan-300 mt-1">{batches.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {myTransactions.length} completed direct settlements
          </div>
        </div>
      </div>

      {/* Main Split Grid: Urgency Batches + Decision Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Urgency-Sorted Harvest Batches */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Urgency-Sorted Harvest Batches</h3>
            <span className="text-xs text-slate-300">Highest spoilage risk first</span>
          </div>

          <div className="space-y-3 lg:max-h-[680px] lg:overflow-y-auto lg:pr-1">
            {batches.map((b) => {
              const item = getCatalogItem(b.itemId);
              const isSelected = selectedBatch?.batchId === b.batchId;
              return (
                <div
                  key={b.batchId}
                  onClick={() => handleSelectBatch(b)}
                  className={`glass-dark hover-lift rounded-2xl p-4 cursor-pointer border transition ${
                    isSelected ? 'border-emerald-400 ring-2 ring-emerald-400/30' : 'border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="text-3xl">{item.emoji}</div>
                      <div>
                        <div className="font-bold text-white flex items-center gap-2">
                          <span>{getItemLabel(b.itemId, lang)}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                            {t.farmer.storageTypes[b.storageType] || b.storageType}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 mt-0.5">
                          {b.quantityKg} kg • ₹{b.pricePerKg}/kg • Grade {b.grade}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${decisionBadgeStyle(
                          b.recommendation
                        )}`}
                      >
                        {decisionText(b.recommendation)}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-rose-300">{b.spoilagePct}% risk</span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteBatch(b.batchId, e)}
                          title="Remove batch"
                          className="text-slate-400 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Live Decision Workbench */}
        <div className="lg:col-span-7 space-y-5">
          {selectedBatch && evalResult && (
            <>
              {/* Decision Card + Circular Spoilage Gauge + Controls */}
              <div className="glass-dark rounded-3xl p-5 md:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${decisionBadgeStyle(
                        evalResult.recommendation
                      )}`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {decisionText(evalResult.recommendation)}
                    </span>
                    <h3 className="font-display text-xl font-bold text-white mt-2">
                      {getCatalogItem(selectedBatch.itemId).emoji} {getItemLabel(selectedBatch.itemId, lang)} —{' '}
                      <span className="font-numeric">{selectedBatch.quantityKg} kg</span>
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Sell Today: <strong className="text-emerald-300">₹{evalResult.sell_now_revenue.toLocaleString('en-IN')}</strong> vs. Store {storageDays}d Net:{' '}
                      <strong className="text-cyan-300">₹{evalResult.store_revenue.toLocaleString('en-IN')}</strong>
                    </p>
                  </div>

                  <SpoilageGauge pct={evalResult.spoilage_pct} label={t.farmer.spoilageGauge} />
                </div>

                {/* Easy Farmer Controls: Storage Days, Storage Type, Expected Price */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-white/10">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-200 mb-1">
                      <span>Store Duration</span>
                      <span className="text-emerald-300">{storageDays} days</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="14"
                      value={storageDays}
                      onChange={(e) => setStorageDays(Number(e.target.value))}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">Storage Method</label>
                    <select
                      value={storageType}
                      onChange={(e) => setStorageType(e.target.value)}
                      className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none"
                    >
                      <option value="Open">{t.farmer.storageTypes.Open}</option>
                      <option value="Godown">{t.farmer.storageTypes.Godown}</option>
                      <option value="Cold Storage">{t.farmer.storageTypes['Cold Storage']}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-200 mb-1">Forecast Price (₹/kg)</label>
                    <input
                      type="number"
                      min="1"
                      value={forecastPrice}
                      onChange={(e) => setForecastPrice(Number(e.target.value))}
                      className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none"
                    />
                  </div>
                </div>

                {/* Smart Split-Batch Optimizer (0%-100%, default 70%/30%) */}
                <div className="bg-white/5 rounded-2xl p-4 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white">{t.farmer.splitOptimizer}</span>
                    <span className="text-amber-300">
                      {t.farmer.sellTodayPct}: {splitPct}% | {t.farmer.storeLaterPct}: {100 - splitPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={splitPct}
                    onChange={(e) => setSplitPct(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                  {evalResult.split && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
                      <div className="bg-emerald-500/10 rounded-xl p-2">
                        <div className="text-slate-300">Sell Now ({evalResult.split.sell_qty_kg} kg)</div>
                        <div className="font-black text-emerald-300">₹{evalResult.split.sell_revenue.toLocaleString('en-IN')}</div>
                      </div>
                      <div className="bg-cyan-500/10 rounded-xl p-2">
                        <div className="text-slate-300">Store ({evalResult.split.store_qty_kg} kg)</div>
                        <div className="font-black text-cyan-300">₹{evalResult.split.store_revenue.toLocaleString('en-IN')}</div>
                      </div>
                      <div className="bg-amber-500/15 rounded-xl p-2">
                        <div className="text-slate-200">Combined Net</div>
                        <div className="font-black text-amber-300">₹{evalResult.split.total_net.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Plan B Rescue Alert (triggered >= 20% spoilage) */}
                {evalResult.rescue_plan_b?.triggered && (
                  <div className="bg-rose-500/15 border border-rose-400/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-6 h-6 text-rose-300 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-black text-rose-200">
                          {t.farmer.planBRescue}: {evalResult.rescue_plan_b.product}
                        </div>
                        <p className="text-xs text-rose-100/85 mt-0.5">
                          Spoilage risk is {evalResult.spoilage_pct}% (≥ 20%). Convert to value-add processing for an estimated{' '}
                          <strong>₹{evalResult.rescue_plan_b.estimated_revenue.toLocaleString('en-IN')}</strong>!
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRescueBatch}
                      className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs shadow cursor-pointer"
                    >
                      {t.farmer.rescueButton}
                    </button>
                  </div>
                )}
              </div>

              {/* Photo Freshness Scanner + Transport & Mandi Net Calculator */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Photo Freshness Scanner */}
                <div className="glass-dark rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Camera className="w-4 h-4 text-cyan-300" />
                    <span>{t.farmer.freshnessScanner}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { g: 'A', label: t.farmer.gradeA },
                      { g: 'B', label: t.farmer.gradeB },
                      { g: 'C', label: t.farmer.gradeC },
                    ].map((opt) => (
                      <button
                        key={opt.g}
                        type="button"
                        onClick={() => setGrade(opt.g)}
                        className={`px-2 py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                          grade === opt.g
                            ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                            : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center justify-center gap-2 border border-dashed border-white/25 rounded-xl p-3 text-xs text-slate-200 hover:bg-white/5 cursor-pointer">
                    <Camera className="w-4 h-4 text-emerald-300" />
                    <span>Upload Crop Photo to Scan Freshness</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  {photoPreview && (
                    <img src={photoPreview} alt="Crop scan" className="w-full h-24 object-cover rounded-xl border border-white/15" />
                  )}
                </div>

                {/* Transport & Mandi vs Direct Farm-Gate Net */}
                <div className="glass-dark rounded-2xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Truck className="w-4 h-4 text-amber-300" />
                    <span>{t.farmer.mandiVsDirect}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-300">Mandi Dist (km)</span>
                      <input
                        type="number"
                        value={mandiDistKm}
                        onChange={(e) => setMandiDistKm(Number(e.target.value))}
                        className="w-full mt-0.5 bg-slate-900/80 border border-white/15 rounded-lg px-2.5 py-1 text-white"
                      />
                    </div>
                    <div>
                      <span className="text-slate-300">Rate (₹/km)</span>
                      <input
                        type="number"
                        value={ratePerKm}
                        onChange={(e) => setRatePerKm(Number(e.target.value))}
                        className="w-full mt-0.5 bg-slate-900/80 border border-white/15 rounded-lg px-2.5 py-1 text-white"
                      />
                    </div>
                    <div>
                      <span className="text-slate-300">APMC Fee (%)</span>
                      <input
                        type="number"
                        value={apmcCommissionPct}
                        onChange={(e) => setApmcCommissionPct(Number(e.target.value))}
                        className="w-full mt-0.5 bg-slate-900/80 border border-white/15 rounded-lg px-2.5 py-1 text-white"
                      />
                    </div>
                    <div>
                      <span className="text-slate-300">Hamali / Load (₹)</span>
                      <input
                        type="number"
                        value={hamaliFee}
                        onChange={(e) => setHamaliFee(Number(e.target.value))}
                        className="w-full mt-0.5 bg-slate-900/80 border border-white/15 rounded-lg px-2.5 py-1 text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
                    <div className="bg-white/5 rounded-xl p-2">
                      <div className="text-slate-400">{t.farmer.mandiNet}</div>
                      <div className="font-bold text-slate-200">₹{mandiNet.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="bg-emerald-500/15 rounded-xl p-2">
                      <div className="text-emerald-200">{t.farmer.directNet}</div>
                      <div className="font-black text-emerald-300">₹{directNet.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="bg-amber-500/15 rounded-xl p-2">
                      <div className="text-amber-200">{t.farmer.extraProfit}</div>
                      <div className="font-black text-amber-300">+₹{extraProfitSaved.toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3 Recharts Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart 1: 14-day profit AreaChart */}
        <div className="glass-dark rounded-2xl p-4">
          <h4 className="text-sm font-bold text-white mb-3">{t.farmer.sellVsStore}</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={evalResult?.curve || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="day" stroke="#cbd5e1" fontSize={11} />
                <YAxis stroke="#cbd5e1" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 12, border: '1px solid #334155', color: '#fff' }} />
                <Area type="monotone" dataKey="sellTodayNet" name="Sell Today ₹" stroke="#34d399" fill="#34d399" fillOpacity={0.2} />
                <Area type="monotone" dataKey="storeNet" name="Store Net ₹" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: All-batches BarChart */}
        <div className="glass-dark rounded-2xl p-4">
          <h4 className="text-sm font-bold text-white mb-3">All Batches: Sell Today vs. Store Net</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="name" stroke="#cbd5e1" fontSize={11} />
                <YAxis stroke="#cbd5e1" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 12, border: '1px solid #334155', color: '#fff' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="sellToday" name="Sell Today" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="storeNet" name="Store Net" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Harvest Mix PieChart */}
        <div className="glass-dark rounded-2xl p-4">
          <h4 className="text-sm font-bold text-white mb-3">Harvest Stock Mix (kg)</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={44} outerRadius={78} paddingAngle={3}>
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 12, border: '1px solid #334155', color: '#fff' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Live Buyer Quantity-Request Alerts & Local Direct Buyers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Live Buyer Quantity Alerts */}
        <div className="glass-dark rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-300" />
            <h3 className="text-base font-bold text-white">{t.farmer.buyerAlerts}</h3>
          </div>
          <div className="space-y-2.5">
            {alerts.map((al) => (
              <div
                key={al.alertId}
                className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-white text-sm">
                    {getCatalogItem(al.itemId).emoji} {getItemLabel(al.itemId, lang)} — {al.quantityKg} kg
                  </div>
                  <div className="text-xs text-slate-300">
                    {al.buyerName} • Offer: <strong className="text-emerald-300">₹{al.targetPricePerKg}/kg</strong> • {al.locationName}
                  </div>
                </div>
                {al.status === 'open' ? (
                  <button
                    type="button"
                    onClick={() => handleSupplyAlert(al)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    {t.farmer.supplyBtn}
                  </button>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                    Supplied by {al.suppliedByName || 'Farmer'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Direct Buyer Listings for Current Location */}
        <div className="glass-dark rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-cyan-300" />
            <h3 className="text-base font-bold text-white">
              {t.farmer.localBuyers} — {locationState.shortName || locationState.locationName}
            </h3>
          </div>
          <div className="space-y-2.5">
            {localBuyers.map((lb) => (
              <div
                key={lb.name}
                className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-white text-sm flex items-center gap-2">
                    <span>{lb.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200">
                      {t.buyerCategories[lb.category] || lb.category}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {lb.distanceKm} km away • Needs: {lb.preferredLabel} • {lb.paymentTerm}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSendQuote(lb)}
                  disabled={!selectedBatch}
                  className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {t.farmer.sendQuote}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Farmer's Recent Transactions */}
      {myTransactions.length > 0 && (
        <div className="glass-dark rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <PackageCheck className="w-5 h-5 text-emerald-300" />
            <h3 className="text-base font-bold text-white">My Recent Direct Sales & Settlements</h3>
          </div>
          {/* Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {myTransactions.slice(0, 6).map((tx) => (
              <div key={tx.txId} className="bg-white/5 border border-white/10 rounded-2xl p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-emerald-300">{tx.txId}</span>
                  <span className="font-black text-white">₹{Number(tx.amountInr).toLocaleString('en-IN')}</span>
                </div>
                <div className="font-semibold text-white">
                  {tx.buyerName} • {tx.itemName} ({tx.quantityKg} kg)
                </div>
                <div className="text-slate-300">{tx.summary}</div>
              </div>
            ))}
          </div>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-200">
              <thead className="text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2 pr-3">Tx ID</th>
                  <th className="py-2 pr-3">Buyer</th>
                  <th className="py-2 pr-3">Crop & Qty</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {myTransactions.slice(0, 6).map((tx) => (
                  <tr key={tx.txId}>
                    <td className="py-2 pr-3 font-mono text-emerald-300">{tx.txId}</td>
                    <td className="py-2 pr-3 font-semibold">{tx.buyerName}</td>
                    <td className="py-2 pr-3">{tx.itemName} ({tx.quantityKg} kg)</td>
                    <td className="py-2 pr-3 font-bold text-white">₹{Number(tx.amountInr).toLocaleString('en-IN')}</td>
                    <td className="py-2 text-slate-300">{tx.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
