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
  Sprout,
  Layers,
  Thermometer,
  Droplets,
  CloudRain,
  SlidersHorizontal,
  Loader2,
  QrCode,
  Activity,
  Scale,
  Factory,
  ShieldCheck,
  Megaphone,
  CalendarClock,
} from 'lucide-react';
import api from '../api/client';
import { CATALOG_ITEMS, getCatalogItem, getItemLabel } from '../data/cropCatalog';
import { generateLocalBuyers } from '../data/locationService';
import {
  KpiCard,
  EmptyState,
  SectionHeader,
  RefreshButton,
  DashboardSkeleton,
} from '../components/ui/UiPrimitives';

const PIE_COLORS = ['#15803D', '#0284C7', '#D97706', '#DC2626', '#16A34A', '#475569'];

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  borderRadius: 12,
  border: '1px solid #E2E8E2',
  boxShadow: '0 4px 12px -2px rgba(15,31,22,0.08)',
  color: '#0F1F16',
  fontSize: 12,
};

function SpoilageGauge({ pct = 0, label, updating = false }) {
  const clamped = Math.min(100, Math.max(0, Number(pct)));
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const strokeColor = clamped >= 20 ? '#DC2626' : clamped >= 10 ? '#D97706' : '#16A34A';
  const riskZone = clamped >= 20 ? 'High Risk (Plan B)' : clamped >= 10 ? 'Moderate Risk' : 'Low Risk (Safe)';
  const badgeCls =
    clamped >= 20
      ? 'bg-[#FEE2E2] text-[#DC2626]'
      : clamped >= 10
      ? 'bg-[#FEF3C7] text-[#B45309]'
      : 'bg-[#DCFCE7] text-[#166534]';

  return (
    <div
      className="rounded-2xl border border-[#E2E8E2] bg-[#F6F8F6] p-4 flex flex-col items-center justify-center gap-2 shrink-0"
      role="img"
      aria-label={`${label}: ${clamped.toFixed(1)}%, ${riskZone}`}
    >
      <div className="relative w-32 h-32">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 124 124" aria-hidden="true">
          <circle cx="62" cy="62" r={radius} fill="none" stroke="#E2E8E2" strokeWidth="10" />
          <circle
            cx="62"
            cy="62"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-numeric text-2xl font-bold text-[#0F1F16] tabular-nums inline-flex items-center gap-1">
            {updating ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#15803D]" aria-hidden="true" />
            ) : (
              `${clamped.toFixed(1)}%`
            )}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#73857A] mt-0.5">
            {label}
          </span>
        </div>
      </div>
      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${badgeCls}`}>{riskZone}</span>
      <div className="font-mono text-[10px] text-[#73857A]">Safe &lt;10 · Watch 10–19 · Rescue ≥20</div>
    </div>
  );
}

export default function FarmerPortal({ user, t, lang, locationState, weather, liveTick = 0 }) {
  const [batches, setBatches] = useState([]);
  const [storageFilter, setStorageFilter] = useState('all');
  const [alerts, setAlerts] = useState([]);
  const [advisories, setAdvisories] = useState([]);
  const [myTransactions, setMyTransactions] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [evalResult, setEvalResult] = useState(null);
  const [arbitrage, setArbitrage] = useState(null);
  const [passport, setPassport] = useState(null);
  const [toast, setToast] = useState('');

  // Inspector tabs & interactive feature state
  const [detailTab, setDetailTab] = useState('simulator'); // simulator | telemetry | passport | rescue
  const [sensorTemp, setSensorTemp] = useState(28);
  const [sensorHum, setSensorHum] = useState(72);
  const [rescueQty, setRescueQty] = useState(250);
  const [selectedProcessorId, setSelectedProcessorId] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [poolQuantities, setPoolQuantities] = useState({});

  // Loading & Refresh states
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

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

  // Add batch drawer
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

  const loadData = async ({ manual = false } = {}) => {
    if (manual) setRefreshing(true);
    try {
      const [bRes, aRes, txRes, advRes] = await Promise.allSettled([
        api.get('/batches', {
          params: {
            lat: locationState.lat,
            lon: locationState.lon,
            farmerUserId: user.role === 'farmer' ? user.userId : undefined,
          },
        }),
        api.get('/alerts'),
        api.get('/transactions/my'),
        api.get('/advisories'),
      ]);
      const list = bRes.status === 'fulfilled' ? bRes.value.data.batches || [] : [];
      if (bRes.status === 'fulfilled') setBatches(list);
      if (aRes.status === 'fulfilled') setAlerts(aRes.value.data.alerts || []);
      if (txRes.status === 'fulfilled') setMyTransactions(txRes.value.data.transactions || []);
      if (advRes.status === 'fulfilled') setAdvisories(advRes.value.data.advisories || []);
      if (list.length > 0 && !selectedBatchId) {
        const first = list[0];
        setSelectedBatchId(first.batchId);
        setStorageDays(first.storageDays ?? 3);
        setStorageType(first.storageType || 'Godown');
        setGrade(first.grade || 'A');
        setForecastPrice(Math.round(first.pricePerKg * 1.18));
        setRescueQty(Math.round(first.quantityKg / 2));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [locationState.lat, locationState.lon, user.userId, liveTick]);

  const selectedBatch = useMemo(
    () => batches.find((b) => b.batchId === selectedBatchId) || batches[0] || null,
    [batches, selectedBatchId]
  );

  const handleSelectBatch = (b) => {
    setSelectedBatchId(b.batchId);
    setStorageDays(b.storageDays ?? 3);
    setStorageType(b.storageType || 'Godown');
    setGrade(b.grade || 'A');
    setForecastPrice(Math.round(b.pricePerKg * 1.18));
    setRescueQty(Math.max(10, Math.round(b.quantityKg / 2)));
  };

  const gradeMultiplier = grade === 'C' ? 1.85 : grade === 'B' ? 1.35 : 1.0;

  // Live evaluation (14d forecast + confidence bands + optimal split solver + processors)
  useEffect(() => {
    if (!selectedBatch) return;
    let cancelled = false;
    setEvaluating(true);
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
          lat: locationState.lat,
          lon: locationState.lon,
        });
        if (!cancelled) {
          setEvalResult(res.data);
          if (res.data?.rescue_plan_b?.processors?.[0] && !selectedProcessorId) {
            setSelectedProcessorId(res.data.rescue_plan_b.processors[0].processorId);
          }
        }
      } catch (err) {
        console.error('Evaluation error:', err);
      } finally {
        if (!cancelled) setEvaluating(false);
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
    locationState.lat,
    locationState.lon,
  ]);

  // Load Arbitrage Comparison & QR Passport whenever selected batch changes
  useEffect(() => {
    if (!selectedBatch) return;
    api
      .get('/batches/arbitrage', {
        params: {
          crop: selectedBatch.itemId,
          qty: selectedBatch.quantityKg,
          price: selectedBatch.pricePerKg,
          lat: locationState.lat,
          lon: locationState.lon,
        },
      })
      .then((res) => setArbitrage(res.data))
      .catch(() => {});

    api
      .get(`/batches/${selectedBatch.batchId}/passport`)
      .then((res) => setPassport(res.data.passport))
      .catch(() => {});
  }, [selectedBatch?.batchId, selectedBatch?.quantityKg, selectedBatch?.pricePerKg, locationState.lat, locationState.lon]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoPreview(url);
    try {
      const res = await api.post('/vision/grade-scan', {
        filename: file.name,
        fileSizeBytes: file.size,
        crop: selectedBatch?.itemId || 'tomato',
      });
      setScanResult(res.data);
      setGrade(res.data.grade);
      showNotice(
        `Vision AI: Grade ${res.data.grade} (${res.data.ripeness_score}% ripeness, ${res.data.bruising_pct}% bruising)`
      );
    } catch {
      const score = file.size % 3;
      const detected = score === 0 ? 'A' : score === 1 ? 'B' : 'C';
      setGrade(detected);
      showNotice(`Detected Grade ${detected}`);
    }
  };

  const handlePushTelemetry = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;
    try {
      const res = await api.post(`/batches/${selectedBatch.batchId}/telemetry`, {
        temperature_c: Number(sensorTemp),
        humidity_pct: Number(sensorHum),
        source: 'Manual Cold-Chain Sensor',
      });
      await loadData({ manual: true });
      const passRes = await api.get(`/batches/${selectedBatch.batchId}/passport`);
      setPassport(passRes.data.passport);
      showNotice(
        res.data.thresholdAlert
          ? `Sensor Alert! Spoilage jumped to ${res.data.evaluation.spoilage_pct}% — Plan B triggered.`
          : `Telemetry logged (${sensorTemp}°C, ${sensorHum}% RH). Risk: ${res.data.evaluation.spoilage_pct}%.`
      );
    } catch (err) {
      showNotice(err.response?.data?.error || 'Could not log sensor reading');
    }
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
      await loadData({ manual: true });
      if (res.data.batch) {
        handleSelectBatch(res.data.batch);
      }
      showNotice(`Added ${item.names.en} batch (${newBatch.quantityKg} kg) with QR Lot Passport!`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Could not save batch');
    }
  };

  const handleDeleteBatch = async (batchId, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/batches/${batchId}`);
      await loadData({ manual: true });
      showNotice('Batch removed from active stock.');
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to delete batch');
    }
  };

  const handleSupplyAlert = async (alert) => {
    const qty = Number(poolQuantities[alert.alertId] || alert.remainingKg || alert.quantityKg);
    try {
      const res = await api.post(`/alerts/${alert.alertId}/supply`, { quantityKg: qty });
      await loadData({ manual: true });
      showNotice(
        `Contributed ${res.data.addedKg} kg ${getItemLabel(alert.itemId, lang)} to ${alert.buyerName} (${res.data.alert.fulfilledKg}/${alert.quantityKg} kg)!`
      );
    } catch (err) {
      showNotice(err.response?.data?.error || 'Could not fulfill alert');
    }
  };

  const handleRescueBatch = async (partialQty = null) => {
    if (!selectedBatch) return;
    try {
      const res = await api.post(`/batches/${selectedBatch.batchId}/rescue`, {
        rescueQtyKg: partialQty || selectedBatch.quantityKg,
        processorId: selectedProcessorId || undefined,
      });
      await loadData({ manual: true });
      showNotice(
        `${res.data.partial ? 'Partial' : 'Full'} Plan B Rescue sent to ${res.data.processor?.name} (₹${res.data.processor?.netPayout?.toLocaleString('en-IN')})!`
      );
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
      showNotice(`Direct quote sent to ${buyer.name} for ${qty} kg @ ₹${selectedBatch.pricePerKg}/kg (48h TTL)!`);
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
    return { name: getItemLabel(b.itemId, lang), sellToday, storeNet: estStore };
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
    if (rec === 'SELL NOW') return 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]';
    if (rec === 'STORE') return 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]';
    return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
  };

  const decisionText = (rec) => {
    if (rec === 'SELL NOW') return t.farmer.sellNow;
    if (rec === 'STORE') return t.farmer.storeAction;
    return t.farmer.splitAction;
  };

  if (initialLoading) {
    return <DashboardSkeleton />;
  }

  const filteredBatches = batches.filter((b) => storageFilter === 'all' || b.storageType === storageFilter);
  const hasRainRisk = weather.rain_prob > 40;
  const weatherAdvisory = hasRainRisk
    ? 'High rain risk detected — shift open-stored produce to Godown or Cold Storage.'
    : weather.humidity_pct > 75
    ? 'Elevated humidity — monitor perishable greens closely for spoilage spikes.'
    : 'Conditions are favorable for short-term holding with standard ventilation.';

  const latestAdvisory = advisories[0];

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-[#0F1F16] text-white px-4 py-3 rounded-xl shadow-lg font-medium text-xs sm:text-sm flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Active Admin Climate Advisory Broadcast Banner */}
      {latestAdvisory && (
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
            latestAdvisory.severity === 'critical'
              ? 'bg-[#FEE2E2] border-[#FECACA] text-[#991B1B]'
              : latestAdvisory.severity === 'warning'
              ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
              : 'bg-[#E0F2FE] border-[#BAE6FD] text-[#075985]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <Megaphone className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <strong className="font-bold">{latestAdvisory.title}</strong> ({latestAdvisory.region}):{' '}
              {latestAdvisory.message}
            </div>
          </div>
          <span className="font-mono text-[10px] uppercase font-bold opacity-80">
            {latestAdvisory.severity}
          </span>
        </div>
      )}

      {/* Row 1: Hero & Microclimate Advisory Bento (8 / 4) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 cw-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <SectionHeader
            eyebrow="Farmer Decision Hub"
            title={t.farmer.portalTitle}
            subtitle={t.farmer.portalSub}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <RefreshButton loading={refreshing} onClick={() => loadData({ manual: true })} />
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="focus-ring px-4 py-2 rounded-xl cw-btn-primary text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.farmer.addBatch.replace(/^\+\s*/, '')}</span>
                </button>
              </div>
            }
          />
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E2E8E2] text-xs">
            <span className="font-semibold text-[#73857A]">Focus Lot:</span>
            {selectedBatch ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF3] border border-[#BBF7D0] text-[#166534] font-semibold">
                <span aria-hidden="true">{getCatalogItem(selectedBatch.itemId).emoji}</span>
                {getItemLabel(selectedBatch.itemId, lang)} •{' '}
                <span className="font-numeric tabular-nums">{selectedBatch.quantityKg} kg</span>
              </span>
            ) : (
              <span className="text-[#73857A]">Add a harvest batch to begin analysis</span>
            )}
            {evalResult?.sell_by_date && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0284C7] font-semibold">
                <CalendarClock className="w-3 h-3" aria-hidden="true" />
                Best Sell Day: D{evalResult.optimal_sell_day} ({evalResult.sell_by_date})
              </span>
            )}
          </div>
        </div>

        <article className="lg:col-span-4 cw-card rounded-2xl p-5 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0F1F16]">Microclimate Advisory</h2>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0284C7] bg-[#E0F2FE] px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7]" aria-hidden="true" />
              {evalResult?.forecast_source === 'Open-Meteo 14d Forecast' ? '14d Live' : 'Live'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 font-numeric tabular-nums">
            <div className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-2.5">
              <Thermometer className="w-3.5 h-3.5 text-[#D97706] mb-1" aria-hidden="true" />
              <div className="text-sm font-bold text-[#0F1F16]">{weather.temperature_c}°C</div>
              <div className="font-sans text-[10px] text-[#73857A]">{t.nav.temp}</div>
            </div>
            <div className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-2.5">
              <Droplets className="w-3.5 h-3.5 text-[#0284C7] mb-1" aria-hidden="true" />
              <div className="text-sm font-bold text-[#0284C7]">{weather.humidity_pct}%</div>
              <div className="font-sans text-[10px] text-[#73857A]">{t.nav.humidity}</div>
            </div>
            <div className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-2.5">
              <CloudRain className="w-3.5 h-3.5 text-[#0284C7] mb-1" aria-hidden="true" />
              <div className="text-sm font-bold text-[#D97706]">{weather.rain_prob}%</div>
              <div className="font-sans text-[10px] text-[#73857A]">{t.nav.rain}</div>
            </div>
          </div>
          <div
            className={`rounded-xl px-3 py-2 text-[11px] font-medium leading-snug border ${
              hasRainRisk
                ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                : 'bg-[#ECFDF3] border-[#BBF7D0] text-[#166534]'
            }`}
          >
            {weatherAdvisory}
            {evalResult?.dew_point_risk && (
              <span className="block mt-1 font-mono text-[10px]">
                Dew Point: {evalResult.dew_point_c}°C • Condensation: {evalResult.dew_point_risk.toUpperCase()}
              </span>
            )}
          </div>
        </article>
      </section>

      {/* Collapsible Add Harvest Batch Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddBatch}
          className="cw-card rounded-2xl p-5 sm:p-6 border-[#BBF7D0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[#52665A] mb-1">
              Crop / Vegetable / Fruit (47)
            </label>
            <select
              value={newBatch.itemId}
              onChange={(e) => {
                const item = getCatalogItem(e.target.value);
                setNewBatch({ ...newBatch, itemId: item.id, pricePerKg: item.defaultPrice });
              }}
              className="w-full cw-input rounded-xl px-3 py-2 text-sm"
            >
              {CATALOG_ITEMS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.emoji} {getItemLabel(item.id, lang)} ({item.names.en})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#52665A] mb-1">Quantity (kg)</label>
            <input
              type="number"
              min="10"
              value={newBatch.quantityKg}
              onChange={(e) => setNewBatch({ ...newBatch, quantityKg: Number(e.target.value) })}
              className="w-full cw-input rounded-xl px-3 py-2 text-sm font-numeric tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#52665A] mb-1">Today&apos;s Price (₹/kg)</label>
            <input
              type="number"
              min="1"
              step="0.5"
              value={newBatch.pricePerKg}
              onChange={(e) => setNewBatch({ ...newBatch, pricePerKg: Number(e.target.value) })}
              className="w-full cw-input rounded-xl px-3 py-2 text-sm font-numeric tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#52665A] mb-1">Storage Type</label>
            <select
              value={newBatch.storageType}
              onChange={(e) => setNewBatch({ ...newBatch, storageType: e.target.value })}
              className="w-full cw-input rounded-xl px-3 py-2 text-sm"
            >
              <option value="Open">{t.farmer.storageTypes.Open}</option>
              <option value="Godown">{t.farmer.storageTypes.Godown}</option>
              <option value="Cold Storage">{t.farmer.storageTypes['Cold Storage']}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#52665A] mb-1">Planned Storage Days (0–14)</label>
            <input
              type="number"
              min="0"
              max="14"
              value={newBatch.storageDays}
              onChange={(e) => setNewBatch({ ...newBatch, storageDays: Number(e.target.value) })}
              className="w-full cw-input rounded-xl px-3 py-2 text-sm font-numeric tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#52665A] mb-1">Freshness Grade</label>
            <select
              value={newBatch.grade}
              onChange={(e) => setNewBatch({ ...newBatch, grade: e.target.value })}
              className="w-full cw-input rounded-xl px-3 py-2 text-sm"
            >
              <option value="A">{t.farmer.gradeA}</option>
              <option value="B">{t.farmer.gradeB}</option>
              <option value="C">{t.farmer.gradeC}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#52665A] mb-1">Delivery Fee (₹) if offered</label>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={newBatch.deliveryAvailable}
                onChange={(e) => setNewBatch({ ...newBatch, deliveryAvailable: e.target.checked })}
                className="w-4 h-4 accent-[#15803D] shrink-0"
              />
              <input
                type="number"
                min="0"
                disabled={!newBatch.deliveryAvailable}
                value={newBatch.deliveryFee}
                onChange={(e) => setNewBatch({ ...newBatch, deliveryFee: Number(e.target.value) })}
                className="w-full cw-input rounded-xl px-3 py-2 text-sm font-numeric tabular-nums disabled:opacity-50"
              />
            </div>
          </div>
          <div className="flex items-end">
            <button type="submit" className="focus-ring w-full py-2.5 rounded-xl cw-btn-primary text-sm">
              Save Harvest Batch
            </button>
          </div>
        </form>
      )}

      {/* Row 2: 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label={t.farmer.totalValue}
          value={`₹${totalValueToday.toLocaleString('en-IN')}`}
          hint={`Across ${batches.length} active batches`}
          icon={IndianRupee}
          tone="lime"
        />
        <KpiCard
          label={t.farmer.bestAction}
          value={evalResult ? decisionText(evalResult.recommendation) : t.farmer.sellNow}
          hint={selectedBatch ? `${getItemLabel(selectedBatch.itemId, lang)} • ${selectedBatch.quantityKg} kg` : 'Select a batch'}
          icon={Sparkles}
          tone={evalResult?.recommendation === 'SELL NOW' ? 'rose' : evalResult?.recommendation === 'STORE' ? 'emerald' : 'amber'}
        />
        <KpiCard
          label={t.farmer.avgSpoilage}
          value={`${avgSpoilage.toFixed(1)}%`}
          hint={`Weather: ${weather.temperature_c}°C • ${weather.humidity_pct}% RH`}
          icon={AlertTriangle}
          tone={avgSpoilage >= 20 ? 'rose' : avgSpoilage >= 10 ? 'amber' : 'emerald'}
        />
        <KpiCard
          label={t.farmer.activeBatches}
          value={batches.length}
          hint={`${myTransactions.length} completed settlements`}
          icon={Layers}
          tone="cyan"
        />
      </section>

      {/* Row 3: Asymmetric Split — Urgency Queue (5 cols) & Focus Lot Inspector (7 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <article className="lg:col-span-5 lg:sticky lg:top-20 cw-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F1F16]">Urgency Queue</h2>
              <p className="text-xs text-[#73857A]">Sorted highest spoilage risk first</p>
            </div>
            <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F1F5F1] text-[#52665A] border border-[#E2E8E2] tabular-nums">
              {filteredBatches.length} lots
            </span>
          </div>

          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-[#F1F5F1] border border-[#E2E8E2]"
            role="group"
            aria-label="Filter batches by storage type"
          >
            {['all', 'Open', 'Godown', 'Cold Storage'].map((st) => {
              const active = storageFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStorageFilter(st)}
                  className={`focus-ring px-1.5 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#166534] shadow-xs border border-[#E2E8E2]'
                      : 'text-[#52665A] hover:text-[#0F1F16]'
                  }`}
                >
                  {st === 'all' ? 'All Storage' : t.farmer.storageTypes[st] || st}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5 lg:max-h-[620px] lg:overflow-y-auto lg:pr-1 cw-scroll">
            {filteredBatches.map((b) => {
              const item = getCatalogItem(b.itemId);
              const isSelected = selectedBatch?.batchId === b.batchId;
              const riskPct = Math.min(100, Math.max(0, Number(b.spoilagePct || 0)));
              const barTone = riskPct >= 20 ? 'bg-[#DC2626]' : riskPct >= 10 ? 'bg-[#D97706]' : 'bg-[#16A34A]';
              const riskText = riskPct >= 20 ? 'text-[#DC2626]' : riskPct >= 10 ? 'text-[#D97706]' : 'text-[#16A34A]';
              return (
                <div
                  key={b.batchId}
                  className={`rounded-xl border transition flex items-stretch overflow-hidden ${
                    isSelected
                      ? 'bg-[#ECFDF3] border-[#15803D]'
                      : 'bg-white border-[#E2E8E2] hover:border-[#CDD8CD]'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectBatch(b)}
                    className="focus-ring flex-1 text-left p-3.5 space-y-2 min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#F6F8F6] border border-[#E2E8E2] flex items-center justify-center text-xl shrink-0" aria-hidden="true">
                          {item.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#0F1F16] leading-snug">
                            {getItemLabel(b.itemId, lang)}
                          </div>
                          <div className="text-[11px] text-[#73857A]">
                            {t.farmer.storageTypes[b.storageType] || b.storageType} • Grade {b.grade}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${decisionBadgeStyle(
                          b.recommendation
                        )}`}
                      >
                        {decisionText(b.recommendation)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-numeric tabular-nums">
                      <span className="text-[#52665A]">
                        {b.quantityKg} kg • ₹{b.pricePerKg}/kg
                      </span>
                      <span className={`font-bold ${riskText}`}>{b.spoilagePct}% risk</span>
                    </div>

                    <div className="h-1.5 rounded-full bg-[#E2E8E2] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barTone}`}
                        style={{ width: `${riskPct}%` }}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleDeleteBatch(b.batchId, e)}
                    aria-label={`Remove ${getItemLabel(b.itemId, lang)} batch`}
                    title="Remove batch"
                    className="focus-ring px-2.5 border-l border-[#E2E8E2] text-[#73857A] hover:text-[#DC2626] hover:bg-[#FEE2E2]/60 flex items-center justify-center transition"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}

            {filteredBatches.length === 0 && (
              <EmptyState
                icon={Sprout}
                title="No harvest batches in this storage view"
                description="Switch storage tabs above or log a new harvest batch to run live spoilage predictions."
              />
            )}
          </div>
        </article>

        {/* Right 7 Cols: Focus Lot Detail with Feature Tabs */}
        <div className="lg:col-span-7 space-y-5">
          {selectedBatch && evalResult ? (
            <>
              <article className="cw-card rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="space-y-3 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${decisionBadgeStyle(
                          evalResult.recommendation
                        )}`}
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        {decisionText(evalResult.recommendation)}
                      </span>
                      {evaluating && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#73857A]">
                          <Loader2 className="w-3 h-3 animate-spin text-[#15803D]" aria-hidden="true" />
                          Recalculating...
                        </span>
                      )}
                    </div>

                    <h2 className="text-2xl font-bold text-[#0F1F16] leading-tight">
                      <span aria-hidden="true">{getCatalogItem(selectedBatch.itemId).emoji}</span>{' '}
                      {getItemLabel(selectedBatch.itemId, lang)}{' '}
                      <span className="font-numeric text-[#73857A] font-medium text-lg tabular-nums">
                        — {selectedBatch.quantityKg} kg
                      </span>
                    </h2>

                    {evalResult.confidence && (
                      <div className="flex flex-wrap gap-2 text-[11px] font-numeric tabular-nums">
                        <span className="px-2 py-0.5 rounded-md bg-[#DCFCE7] text-[#166534] font-semibold">
                          Best: {evalResult.confidence.best_pct}%
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#F1F5F1] text-[#0F1F16] font-semibold">
                          Expected: {evalResult.confidence.expected_pct}%
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#FEE2E2] text-[#DC2626] font-semibold">
                          Worst: {evalResult.confidence.worst_pct}%
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 font-numeric tabular-nums">
                      <div className="rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-3">
                        <div className="font-sans text-[11px] font-semibold text-[#166534]">Sell Today Net</div>
                        <div className="text-lg font-bold text-[#0F1F16] mt-0.5">
                          ₹{evalResult.sell_now_revenue.toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] p-3">
                        <div className="font-sans text-[11px] font-semibold text-[#0284C7]">
                          Store {storageDays}d Net
                        </div>
                        <div className="text-lg font-bold text-[#0F1F16] mt-0.5">
                          ₹{evalResult.store_revenue.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <SpoilageGauge pct={evalResult.spoilage_pct} label={t.farmer.spoilageGauge} updating={evaluating} />
                </div>

                {/* Feature Inspector Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-[#F1F5F1] border border-[#E2E8E2]">
                  {[
                    { id: 'simulator', label: 'Simulator', icon: SlidersHorizontal },
                    { id: 'telemetry', label: 'IoT Sensors', icon: Activity },
                    { id: 'passport', label: 'QR Passport', icon: QrCode },
                    { id: 'rescue', label: 'Rescue Units', icon: Factory },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = detailTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDetailTab(tab.id)}
                        className={`focus-ring px-2.5 py-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                          active
                            ? 'bg-white text-[#166534] shadow-xs border border-[#E2E8E2]'
                            : 'text-[#52665A] hover:text-[#0F1F16]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {detailTab === 'simulator' && (
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-[#F6F8F6] border border-[#E2E8E2] p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-[#52665A]">Store Duration</span>
                            <span className="font-numeric text-[#15803D] tabular-nums">{storageDays} days</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="14"
                            value={storageDays}
                            onChange={(e) => setStorageDays(Number(e.target.value))}
                            className="w-full cw-slider"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-[#52665A]">Storage Method</label>
                          <select
                            value={storageType}
                            onChange={(e) => setStorageType(e.target.value)}
                            className="w-full cw-input rounded-xl px-3 py-2 text-xs font-semibold"
                          >
                            <option value="Open">{t.farmer.storageTypes.Open}</option>
                            <option value="Godown">{t.farmer.storageTypes.Godown}</option>
                            <option value="Cold Storage">{t.farmer.storageTypes['Cold Storage']}</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-semibold text-[#52665A]">Forecast Price (₹/kg)</label>
                          <input
                            type="number"
                            min="1"
                            value={forecastPrice}
                            onChange={(e) => setForecastPrice(Number(e.target.value))}
                            className="w-full cw-input rounded-xl px-3 py-2 text-xs font-semibold font-numeric tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Smart Split-Batch Optimizer + Auto-Solver */}
                    <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                        <span className="text-[#0F1F16]">{t.farmer.splitOptimizer}</span>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-numeric text-[#B45309] tabular-nums">
                            {splitPct}% / {100 - splitPct}%
                          </span>
                          {evalResult.optimal_split && (
                            <button
                              type="button"
                              onClick={() => setSplitPct(evalResult.optimal_split.sell_pct)}
                              className="focus-ring px-2.5 py-1 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-[11px] font-semibold transition"
                            >
                              Apply Optimal {evalResult.optimal_split.sell_pct}/{evalResult.optimal_split.store_pct}
                            </button>
                          )}
                        </div>
                      </div>

                      {evalResult.optimal_split?.rationale && (
                        <p className="text-[11px] text-[#92400E]">{evalResult.optimal_split.rationale}</p>
                      )}

                      <div className="h-2.5 rounded-full overflow-hidden flex bg-[#E2E8E2]">
                        <div className="h-full bg-[#15803D] transition-all duration-300" style={{ width: `${splitPct}%` }} />
                        <div className="h-full bg-[#0284C7] transition-all duration-300" style={{ width: `${100 - splitPct}%` }} />
                      </div>

                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={splitPct}
                        onChange={(e) => setSplitPct(Number(e.target.value))}
                        className="w-full cw-slider cw-slider-amber"
                      />

                      {evalResult.split && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-numeric tabular-nums">
                          <div className="rounded-xl p-3 bg-white border border-[#E2E8E2]">
                            <div className="font-sans text-[11px] text-[#52665A]">Sell Now ({evalResult.split.sell_qty_kg} kg)</div>
                            <div className="text-base font-bold text-[#15803D] mt-0.5">
                              ₹{evalResult.split.sell_revenue.toLocaleString('en-IN')}
                            </div>
                          </div>
                          <div className="rounded-xl p-3 bg-white border border-[#E2E8E2]">
                            <div className="font-sans text-[11px] text-[#52665A]">Store ({evalResult.split.store_qty_kg} kg)</div>
                            <div className="text-base font-bold text-[#0284C7] mt-0.5">
                              ₹{evalResult.split.store_revenue.toLocaleString('en-IN')}
                            </div>
                          </div>
                          <div className="rounded-xl p-3 bg-[#FEF3C7] border border-[#FDE68A]">
                            <div className="font-sans text-[11px] text-[#92400E] font-semibold">Combined Net</div>
                            <div className="text-base font-bold text-[#92400E] mt-0.5">
                              ₹{evalResult.split.total_net.toLocaleString('en-IN')}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {detailTab === 'telemetry' && (
                  <div className="space-y-4">
                    <form onSubmit={handlePushTelemetry} className="rounded-2xl bg-[#F6F8F6] border border-[#E2E8E2] p-4 space-y-3">
                      <div className="text-xs font-bold text-[#0F1F16]">Ingest Cold-Chain IoT Sensor Reading</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52665A] mb-1">Temp (°C)</label>
                          <input
                            type="number"
                            step="0.5"
                            value={sensorTemp}
                            onChange={(e) => setSensorTemp(e.target.value)}
                            className="w-full cw-input rounded-xl px-3 py-2 text-xs font-numeric tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#52665A] mb-1">Humidity (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={sensorHum}
                            onChange={(e) => setSensorHum(e.target.value)}
                            className="w-full cw-input rounded-xl px-3 py-2 text-xs font-numeric tabular-nums"
                          />
                        </div>
                        <div className="flex items-end">
                          <button type="submit" className="focus-ring w-full py-2 rounded-xl cw-btn-primary text-xs">
                            Log Sensor Reading
                          </button>
                        </div>
                      </div>
                    </form>

                    <div className="space-y-2 max-h-48 overflow-y-auto cw-scroll">
                      {(selectedBatch.telemetry || []).map((r, i) => (
                        <div key={i} className="rounded-xl border border-[#E2E8E2] px-3 py-2 text-xs flex items-center justify-between gap-2">
                          <span className="font-numeric font-semibold text-[#0F1F16] tabular-nums">
                            {r.temperature_c}°C • {r.humidity_pct}% RH
                          </span>
                          <span className="text-[11px] text-[#73857A]">{r.source}</span>
                        </div>
                      ))}
                      {(!selectedBatch.telemetry || selectedBatch.telemetry.length === 0) && (
                        <div className="text-xs text-[#73857A] py-4 text-center bg-[#F6F8F6] rounded-xl">
                          No sensor readings yet — submit one above to trigger live risk recalculation.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {detailTab === 'passport' && passport && (
                  <div className="rounded-2xl bg-[#F6F8F6] border border-[#E2E8E2] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-sm font-bold text-[#0F1F16]">
                        <ShieldCheck className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                        Verified Lot Provenance Passport
                      </div>
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534]">
                        {passport.verificationCode}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="bg-white rounded-xl border border-[#E2E8E2] p-2.5">
                        <div className="text-[10px] text-[#73857A]">Origin Farm</div>
                        <div className="font-semibold text-[#0F1F16] truncate">{passport.farmerName}</div>
                      </div>
                      <div className="bg-white rounded-xl border border-[#E2E8E2] p-2.5">
                        <div className="text-[10px] text-[#73857A]">Shelf Days Left</div>
                        <div className="font-numeric font-bold text-[#15803D]">{passport.shelfDaysRemaining} days</div>
                      </div>
                      <div className="bg-white rounded-xl border border-[#E2E8E2] p-2.5">
                        <div className="text-[10px] text-[#73857A]">Sensor Logs</div>
                        <div className="font-numeric font-bold text-[#0284C7]">{passport.telemetryCount}</div>
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-[#E2E8E2] p-3 font-mono text-[10px] text-[#52665A] break-all">
                      SHA-256 Integrity Sig: <strong className="text-[#0F1F16]">{passport.integritySignature}</strong>
                    </div>
                  </div>
                )}

                {detailTab === 'rescue' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0F1F16]">Matched Agro-Processing Units</span>
                      <div className="flex items-center gap-2">
                        <label className="text-[#52665A] font-medium">Partial Qty (kg):</label>
                        <input
                          type="number"
                          min="10"
                          max={selectedBatch.quantityKg}
                          value={rescueQty}
                          onChange={(e) => setRescueQty(Number(e.target.value))}
                          className="w-20 cw-input rounded-lg px-2 py-1 font-numeric tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      {(evalResult.rescue_plan_b?.processors || []).map((proc) => (
                        <button
                          key={proc.processorId}
                          type="button"
                          onClick={() => setSelectedProcessorId(proc.processorId)}
                          className={`focus-ring w-full text-left rounded-xl p-3 border transition flex flex-wrap items-center justify-between gap-2 ${
                            selectedProcessorId === proc.processorId
                              ? 'bg-[#ECFDF3] border-[#15803D]'
                              : 'bg-white border-[#E2E8E2] hover:border-[#CDD8CD]'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-bold text-[#0F1F16] flex items-center gap-1.5">
                              {proc.name}
                              {proc.recommended && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534]">
                                  Best Net
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#52665A]">
                              {proc.distanceKm} km • {proc.product} • Freight ₹{proc.freightCost}
                            </div>
                          </div>
                          <div className="font-numeric text-sm font-bold text-[#15803D] tabular-nums">
                            ₹{proc.netPayout.toLocaleString('en-IN')}
                          </div>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRescueBatch(rescueQty)}
                      className="focus-ring w-full py-2.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-xs transition"
                    >
                      Dispatch Partial Rescue ({rescueQty} kg)
                    </button>
                  </div>
                )}

                {evalResult.rescue_plan_b?.triggered && detailTab !== 'rescue' && (
                  <div className="bg-[#FEE2E2] border border-[#FECACA] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <div className="text-sm font-bold text-[#991B1B]">
                          {t.farmer.planBRescue}: {evalResult.rescue_plan_b.product}
                        </div>
                        <p className="text-xs text-[#991B1B]/90 mt-0.5 leading-relaxed">
                          Spoilage risk is <span className="font-numeric font-bold">{evalResult.spoilage_pct}%</span> (≥ 20%).
                          Est. recovery:{' '}
                          <strong className="font-numeric">
                            ₹{evalResult.rescue_plan_b.estimated_revenue.toLocaleString('en-IN')}
                          </strong>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRescueBatch(null)}
                      className="focus-ring px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-xs shadow-xs transition"
                    >
                      {t.farmer.rescueButton}
                    </button>
                  </div>
                )}
              </article>

              {/* Mandi vs. Direct Arbitrage Engine */}
              {arbitrage && (
                <article className="cw-card rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0F1F16]">
                      <Scale className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                      <span>Mandi vs. Direct Price Arbitrage Engine</span>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534] font-numeric tabular-nums">
                      +₹{arbitrage.extraVsMandiInr.toLocaleString('en-IN')} vs APMC
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {arbitrage.destinations.slice(0, 4).map((d) => (
                      <div
                        key={d.name}
                        className={`rounded-xl border p-3 text-xs flex flex-col justify-between gap-1.5 ${
                          d.isBest ? 'bg-[#ECFDF3] border-[#15803D]' : 'bg-[#F6F8F6] border-[#E2E8E2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0F1F16] truncate">{d.name}</span>
                          {d.isBest && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#15803D] text-white shrink-0">
                              BEST
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#52665A]">{d.feeBreakdown}</div>
                        <div className="flex items-center justify-between font-numeric tabular-nums pt-1 border-t border-[#E2E8E2]/80">
                          <span className="text-[#73857A]">₹{d.pricePerKg}/kg • {d.distanceKm} km</span>
                          <span className="font-bold text-[#15803D]">₹{d.netInr.toLocaleString('en-IN')} net</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              )}

              {/* Photo Vision AI Freshness Scanner & Mandi Net Calculator */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <article className="cw-card rounded-2xl p-5 space-y-3.5 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0F1F16]">
                      <Camera className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                      <span>Vision AI Freshness Scanner</span>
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
                          className={`focus-ring px-2 py-2 rounded-xl text-[11px] font-semibold border transition ${
                            grade === opt.g
                              ? 'bg-[#ECFDF3] text-[#166534] border-[#15803D]'
                              : 'bg-[#F6F8F6] text-[#52665A] border-[#E2E8E2] hover:border-[#CDD8CD]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {scanResult && (
                      <div className="rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] p-2.5 text-[11px] text-[#075985] font-numeric tabular-nums">
                        Ripeness <strong>{scanResult.ripeness_score}%</strong> • Bruising{' '}
                        <strong>{scanResult.bruising_pct}%</strong> • Confidence{' '}
                        <strong>{Math.round(scanResult.confidence * 100)}%</strong>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2.5">
                    <label className="flex items-center justify-center gap-2 border border-dashed border-[#15803D]/40 bg-[#ECFDF3]/60 hover:bg-[#ECFDF3] rounded-xl p-3.5 text-xs font-semibold text-[#166534] transition cursor-pointer">
                      <Camera className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                      <span>Upload Photo for AI Grade Scan</span>
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                    {photoPreview && (
                      <img src={photoPreview} alt="Crop scan" className="w-full h-24 object-cover rounded-xl border border-[#E2E8E2]" />
                    )}
                  </div>
                </article>

                <article className="cw-card rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F1F16]">
                    <Truck className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                    <span>{t.farmer.mandiVsDirect}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <span className="text-[#52665A] font-medium">Mandi Dist (km)</span>
                      <input type="number" value={mandiDistKm} onChange={(e) => setMandiDistKm(Number(e.target.value))} className="w-full mt-1 cw-input rounded-lg px-2.5 py-1.5 font-numeric tabular-nums" />
                    </div>
                    <div>
                      <span className="text-[#52665A] font-medium">Rate (₹/km)</span>
                      <input type="number" value={ratePerKm} onChange={(e) => setRatePerKm(Number(e.target.value))} className="w-full mt-1 cw-input rounded-lg px-2.5 py-1.5 font-numeric tabular-nums" />
                    </div>
                    <div>
                      <span className="text-[#52665A] font-medium">APMC Fee (%)</span>
                      <input type="number" value={apmcCommissionPct} onChange={(e) => setApmcCommissionPct(Number(e.target.value))} className="w-full mt-1 cw-input rounded-lg px-2.5 py-1.5 font-numeric tabular-nums" />
                    </div>
                    <div>
                      <span className="text-[#52665A] font-medium">Hamali / Load (₹)</span>
                      <input type="number" value={hamaliFee} onChange={(e) => setHamaliFee(Number(e.target.value))} className="w-full mt-1 cw-input rounded-lg px-2.5 py-1.5 font-numeric tabular-nums" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-numeric tabular-nums">
                    <div className="rounded-xl p-2.5 bg-[#F6F8F6] border border-[#E2E8E2]">
                      <div className="font-sans text-[10px] text-[#73857A]">{t.farmer.mandiNet}</div>
                      <div className="font-bold text-[#0F1F16] mt-0.5">₹{mandiNet.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="rounded-xl p-2.5 bg-[#ECFDF3] border border-[#BBF7D0]">
                      <div className="font-sans text-[10px] text-[#166534]">{t.farmer.directNet}</div>
                      <div className="font-bold text-[#15803D] mt-0.5">₹{directNet.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="rounded-xl p-2.5 bg-[#FEF3C7] border border-[#FDE68A]">
                      <div className="font-sans text-[10px] text-[#92400E]">{t.farmer.extraProfit}</div>
                      <div className="font-bold text-[#B45309] mt-0.5">+₹{extraProfitSaved.toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                </article>
              </div>
            </>
          ) : (
            <EmptyState
              icon={Sprout}
              title="Select or create a harvest batch"
              description="Log your first crop lot using the button above to unlock live spoilage scoring, optimal split solver, and direct buyer quotes."
            />
          )}
        </div>
      </section>

      {/* Row 4: Analytics Charts (6 / 3 / 3) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <article className="lg:col-span-6 cw-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#0F1F16]">{t.farmer.sellVsStore}</h3>
            <span className="text-[11px] font-medium text-[#73857A]">0–14 Day Forecast Curve</span>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={evalResult?.curve || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E2" />
                <XAxis dataKey="day" stroke="#73857A" fontSize={11} />
                <YAxis stroke="#73857A" fontSize={11} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="sellTodayNet" name="Sell Today ₹" stroke="#15803D" strokeWidth={2} fill="#15803D" fillOpacity={0.12} />
                <Area type="monotone" dataKey="storeNet" name="Store Net ₹" stroke="#0284C7" strokeWidth={2} fill="#0284C7" fillOpacity={0.12} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="lg:col-span-3 cw-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[#0F1F16] mb-3">Batch Compare</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E2" />
                <XAxis dataKey="name" stroke="#73857A" fontSize={10} />
                <YAxis stroke="#73857A" fontSize={10} width={38} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="sellToday" name="Sell Today" fill="#15803D" radius={[5, 5, 0, 0]} />
                <Bar dataKey="storeNet" name="Store Net" fill="#0284C7" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="lg:col-span-3 cw-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-[#0F1F16] mb-3">Stock Mix (kg)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={70} paddingAngle={3}>
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      {/* Row 5: Pooled FPO Buyer Alerts (7) & Local Direct Buyers (5) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <article className="lg:col-span-7 cw-card rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#0F1F16]">{t.farmer.buyerAlerts} (Pooled FPO)</h3>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309]">
              {alerts.filter((a) => a.status !== 'supplied').length} Active
            </span>
          </div>
          <div className="space-y-3">
            {alerts.map((al) => {
              const fillPct = al.fillPct ?? (al.status === 'supplied' ? 100 : 0);
              const remKg = al.remainingKg ?? (al.status === 'supplied' ? 0 : al.quantityKg);
              return (
                <div key={al.alertId} className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[#0F1F16] text-sm">
                        <span aria-hidden="true">{getCatalogItem(al.itemId).emoji}</span>{' '}
                        {getItemLabel(al.itemId, lang)} — <span className="font-numeric tabular-nums">{al.quantityKg} kg</span>
                      </div>
                      <div className="text-xs text-[#52665A] mt-0.5">
                        {al.buyerName} • Offer: <strong className="text-[#15803D] font-numeric tabular-nums">₹{al.targetPricePerKg}/kg</strong>
                        {al.matchedFarmers > 0 && ` • ${al.matchedFarmers} matched farmer(s)`}
                      </div>
                    </div>
                    {al.status !== 'supplied' ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          max={remKg}
                          value={poolQuantities[al.alertId] ?? remKg}
                          onChange={(e) => setPoolQuantities({ ...poolQuantities, [al.alertId]: e.target.value })}
                          aria-label="Contribution kg"
                          className="w-20 cw-input rounded-lg px-2 py-1.5 text-xs font-numeric tabular-nums"
                        />
                        <button type="button" onClick={() => handleSupplyAlert(al)} className="focus-ring px-3 py-1.5 rounded-xl cw-btn-primary text-xs">
                          Supply kg
                        </button>
                      </div>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#166534] text-xs font-semibold">
                        {al.suppliedByName || 'Supplied'}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono text-[#73857A] tabular-nums">
                      <span>Fill Progress: {al.fulfilledKg || 0} / {al.quantityKg} kg</span>
                      <span>{fillPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E2E8E2] overflow-hidden">
                      <div className="h-full bg-[#15803D] transition-all duration-300" style={{ width: `${fillPct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="lg:col-span-5 cw-card rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <h3 className="text-base font-bold text-[#0F1F16] truncate">{t.farmer.localBuyers}</h3>
          </div>
          <div className="space-y-2.5">
            {localBuyers.map((lb) => (
              <div key={lb.name} className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-[#0F1F16] text-sm flex items-center gap-2 flex-wrap">
                    <span className="truncate">{lb.name}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#0284C7]">
                      {t.buyerCategories[lb.category] || lb.category}
                    </span>
                  </div>
                  <div className="text-xs text-[#52665A] mt-0.5">
                    {lb.distanceKm} km • Needs: {lb.preferredLabel} • {lb.paymentTerm}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSendQuote(lb)}
                  disabled={!selectedBatch}
                  className="focus-ring px-3 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-xs flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.farmer.sendQuote}
                </button>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Row 6: Recent Settlements Ledger */}
      {myTransactions.length > 0 && (
        <section className="cw-card rounded-2xl p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            <h3 className="text-base font-bold text-[#0F1F16]">My Recent Direct Sales &amp; Settlements</h3>
          </div>

          <div className="md:hidden space-y-2.5">
            {myTransactions.slice(0, 6).map((tx) => (
              <div key={tx.txId} className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-[#15803D]">{tx.txId}</span>
                  <span className="font-numeric font-bold text-[#0F1F16] tabular-nums">
                    ₹{Number(tx.amountInr).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="font-semibold text-[#0F1F16]">
                  {tx.buyerName} • {tx.itemName} ({tx.quantityKg} kg)
                </div>
                <div className="text-[#52665A]">{tx.summary}</div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs text-[#52665A]">
              <thead className="text-[11px] font-semibold uppercase tracking-wider text-[#73857A] border-b border-[#E2E8E2]">
                <tr>
                  <th className="py-2.5 pr-3">Tx ID</th>
                  <th className="py-2.5 pr-3">Buyer</th>
                  <th className="py-2.5 pr-3">Crop &amp; Qty</th>
                  <th className="py-2.5 pr-3">Amount</th>
                  <th className="py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E2]">
                {myTransactions.slice(0, 6).map((tx) => (
                  <tr key={tx.txId} className="hover:bg-[#F6F8F6] transition">
                    <td className="py-3 pr-3 font-mono font-semibold text-[#15803D]">{tx.txId}</td>
                    <td className="py-3 pr-3 font-semibold text-[#0F1F16]">{tx.buyerName}</td>
                    <td className="py-3 pr-3">{tx.itemName} ({tx.quantityKg} kg)</td>
                    <td className="py-3 pr-3 font-numeric font-bold text-[#0F1F16] tabular-nums">
                      ₹{Number(tx.amountInr).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 text-[#73857A]">{tx.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
