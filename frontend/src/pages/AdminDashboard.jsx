import React, { useEffect, useRef, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Users,
  Package,
  FileText,
  IndianRupee,
  Activity,
  UserPlus,
  ShieldCheck,
  Ban,
  CheckCircle2,
  Search,
  AlertCircle,
  Database,
  Download,
  Megaphone,
  AlertTriangle,
  Leaf,
  Cpu,
} from 'lucide-react';
import api from '../api/client';
import {
  KpiCard,
  SectionHeader,
  RefreshButton,
  KpiRowSkeleton,
  TableSkeleton,
  Skeleton,
} from '../components/ui/UiPrimitives';

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  borderRadius: 12,
  border: '1px solid #E2E8E2',
  boxShadow: '0 4px 12px -2px rgba(15,31,22,0.08)',
  color: '#0F1F16',
  fontSize: 12,
};

export default function AdminConsole({ t, liveTick = 0 }) {
  const [range, setRange] = useState('30d');
  const [overview, setOverview] = useState(null);
  const [sysHealth, setSysHealth] = useState(null);
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [transactions, setTransactions] = useState([]);
  const [txFilter, setTxFilter] = useState('all');
  const [txSearch, setTxSearch] = useState('');
  const [toast, setToast] = useState('');
  const [formError, setFormError] = useState('');
  const [createdUser, setCreatedUser] = useState(null);
  const [disputeTarget, setDisputeTarget] = useState(null);
  const [disputeForm, setDisputeForm] = useState({ status: 'open', reason: '', refundInr: 0 });
  const addUserRef = useRef(null);

  // Climate advisory broadcast state
  const [advisory, setAdvisory] = useState({
    title: '',
    message: '',
    severity: 'warning',
    region: 'Nashik & Pune',
  });

  // Loading & Refresh UX states
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [newUser, setNewUser] = useState({
    name: '',
    username: '',
    password: '',
    userId: '',
    role: 'farmer',
    buyerType: 'Hotel & Restaurant',
    phone: '',
    locationName: 'Nashik, Maharashtra',
  });

  const showNotice = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  const loadAdminData = async ({ manual = false } = {}) => {
    if (manual || !initialLoading) setRefreshing(true);
    try {
      const [ovRes, uRes, txRes, hRes] = await Promise.allSettled([
        api.get('/admin/overview', { params: { range } }),
        api.get('/admin/users'),
        api.get('/admin/transactions', {
          params: { type: txFilter, search: txSearch || undefined },
        }),
        api.get('/admin/system/health'),
      ]);
      if (ovRes.status === 'fulfilled') setOverview(ovRes.value.data);
      if (uRes.status === 'fulfilled') setUsers(uRes.value.data.users || []);
      if (txRes.status === 'fulfilled') setTransactions(txRes.value.data.transactions || []);
      if (hRes.status === 'fulfilled') setSysHealth(hRes.value.data);
    } catch (err) {
      console.error(err);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [range, txFilter, txSearch, liveTick]);

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/admin/transactions/export', { responseType: 'blob' });
      const checksum = res.headers['x-ledger-sha256'] || 'verified';
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cropwise-ledger.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showNotice(`CSV exported! SHA-256: ${String(checksum).slice(0, 12)}...`);
    } catch {
      showNotice('CSV export failed.');
    }
  };

  const handleBroadcastAdvisory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/advisories', advisory);
      setAdvisory({ title: '', message: '', severity: 'warning', region: 'Nashik & Pune' });
      await loadAdminData({ manual: true });
      showNotice('Climate advisory broadcast live to all connected dashboards!');
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to broadcast advisory');
    }
  };

  const handleUpdateDispute = async (e) => {
    e.preventDefault();
    if (!disputeTarget) return;
    try {
      await api.patch(`/admin/transactions/${disputeTarget.txId}/dispute`, disputeForm);
      setDisputeTarget(null);
      await loadAdminData({ manual: true });
      showNotice(`Dispute updated for ${disputeTarget.txId} (${disputeForm.status}).`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to update dispute');
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setFormError('');
    setCreatedUser(null);
    try {
      const res = await api.post('/admin/users', newUser);
      setCreatedUser({ ...res.data.user, plainPassword: newUser.password });
      setNewUser({
        name: '',
        username: '',
        password: '',
        userId: '',
        role: 'farmer',
        buyerType: 'Hotel & Restaurant',
        phone: '',
        locationName: 'Nashik, Maharashtra',
      });
      await loadAdminData({ manual: true });
      showNotice(`Added ${res.data.user.role} @${res.data.user.username} (${res.data.user.userId})!`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Could not add user';
      setFormError(msg);
      showNotice(msg);
    }
  };

  const handleStatusChange = async (userId, status) => {
    try {
      await api.patch(`/admin/users/${userId}`, { status });
      await loadAdminData({ manual: true });
      showNotice(`Updated ${userId} status to ${status}.`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to update status');
    }
  };

  const counts = overview?.counts || {};
  const anomalies = overview?.anomalies || [];

  const txTypeLabel = (type) => {
    switch (type) {
      case 'pos_order':
        return { text: 'POS Order', cls: 'bg-[#E0F2FE] text-[#0284C7]' };
      case 'quote_accepted':
        return { text: 'Quote Accepted', cls: 'bg-[#DCFCE7] text-[#166534]' };
      case 'alert_supply':
        return { text: 'Alert Supplied', cls: 'bg-[#FEF3C7] text-[#B45309]' };
      case 'rescue_plan_b':
        return { text: 'Plan B Rescue', cls: 'bg-[#FEE2E2] text-[#DC2626]' };
      default:
        return { text: type, cls: 'bg-[#F1F5F1] text-[#52665A]' };
    }
  };

  if (initialLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading admin console">
        <div className="cw-card rounded-2xl p-6 space-y-2.5">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-8 w-80 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <KpiRowSkeleton count={4} />
        <div className="cw-card rounded-2xl p-5">
          <TableSkeleton rows={5} />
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
          eyebrow="Executive Oversight & Governance"
          title={t.admin.portalTitle}
          subtitle={t.admin.portalSub}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-[#F1F5F1] border border-[#E2E8E2] p-0.5">
                {['7d', '30d', '90d'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`focus-ring px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                      range === r ? 'bg-white text-[#166534] shadow-xs' : 'text-[#52665A]'
                    }`}
                  >
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="focus-ring px-3 py-2 rounded-xl bg-white hover:bg-[#F1F5F1] border border-[#E2E8E2] text-xs font-semibold text-[#0F1F16] inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                Export CSV
              </button>
              <RefreshButton loading={refreshing} onClick={() => loadAdminData({ manual: true })} />
              <button
                type="button"
                onClick={() => addUserRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                className="focus-ring px-4 py-2 rounded-xl cw-btn-primary text-xs inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                Add User
              </button>
            </div>
          }
        />
      </section>

      {/* Automated Anomaly Detection Alerts */}
      {anomalies.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {anomalies.map((an) => (
            <div
              key={an.id}
              className={`rounded-2xl border p-3.5 flex items-start gap-2.5 text-xs ${
                an.severity === 'danger'
                  ? 'bg-[#FEE2E2] border-[#FECACA] text-[#991B1B]'
                  : an.severity === 'warning'
                  ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                  : 'bg-[#E0F2FE] border-[#BAE6FD] text-[#075985]'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-bold">{an.title}</div>
                <div className="opacity-90 mt-0.5">{an.detail}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* KPI Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard label={t.admin.volumeInr} value={`₹${Number(counts.totalVolumeInr ?? 0).toLocaleString('en-IN')}`} hint="Gross settled value" icon={IndianRupee} tone="lime" />
        <KpiCard label="Spoilage Prevented" value={`${counts.spoilagePreventedKg ?? 0} kg`} hint={`₹${Number(counts.spoilagePreventedInr ?? 0).toLocaleString('en-IN')} saved`} icon={Leaf} tone="emerald" />
        <KpiCard label={t.admin.usersCount} value={counts.users ?? 0} hint={`${counts.verifiedUsers ?? 0} verified`} icon={Users} tone="cyan" />
        <KpiCard label="Open Disputes" value={counts.openDisputes ?? 0} hint={`${counts.transactions ?? 0} total txns`} icon={FileText} tone={counts.openDisputes > 0 ? 'rose' : 'amber'} />
        <KpiCard label="CO₂ Saved" value={`${counts.co2SavedKg ?? 0} kg`} hint={`${counts.activeBatches ?? 0} active lots`} icon={Activity} tone="indigo" />
      </section>

      {/* Time-Series GMV + Climate Advisory Broadcaster + ML Drift Monitor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <article className="lg:col-span-5 cw-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#0F1F16]">GMV Velocity ({range.toUpperCase()})</h2>
            <span className="text-[11px] text-[#73857A]">Daily Settlement ₹</span>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview?.dailyVolume || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8E2" />
                <XAxis dataKey="date" stroke="#73857A" fontSize={10} />
                <YAxis stroke="#73857A" fontSize={10} width={44} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="volume" name="Volume ₹" stroke="#15803D" strokeWidth={2} fill="#15803D" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <form onSubmit={handleBroadcastAdvisory} className="lg:col-span-4 cw-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F1F16]">
            <Megaphone className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
            <span>Climate Early-Warning Broadcast</span>
          </div>
          <input
            type="text"
            required
            value={advisory.title}
            onChange={(e) => setAdvisory({ ...advisory, title: e.target.value })}
            placeholder="e.g. Heavy Rain Alert (48h)"
            className="w-full cw-input rounded-xl px-3 py-2 text-xs"
          />
          <textarea
            rows={2}
            required
            value={advisory.message}
            onChange={(e) => setAdvisory({ ...advisory, message: e.target.value })}
            placeholder="Advise farmers to shift Open stock to Godown..."
            className="w-full cw-input rounded-xl px-3 py-2 text-xs resize-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <select value={advisory.severity} onChange={(e) => setAdvisory({ ...advisory, severity: e.target.value })} className="cw-input rounded-xl px-2.5 py-1.5 text-xs">
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
            <input type="text" value={advisory.region} onChange={(e) => setAdvisory({ ...advisory, region: e.target.value })} className="cw-input rounded-xl px-2.5 py-1.5 text-xs" />
          </div>
          <button type="submit" className="focus-ring w-full py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-xs transition">
            Push Live Advisory (SSE)
          </button>
        </form>

        <article className="lg:col-span-3 cw-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F1F16]">
            <Cpu className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <span>System &amp; ML Drift</span>
          </div>
          {sysHealth ? (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-[#73857A]">Store</span><strong className="text-[#0F1F16] truncate max-w-[130px]">{sysHealth.databaseMode}</strong></div>
              <div className="flex justify-between"><span className="text-[#73857A]">Live SSE Clients</span><strong className="font-numeric text-[#15803D]">{sysHealth.activeSseClients}</strong></div>
              <div className="flex justify-between"><span className="text-[#73857A]">Crops Modeled</span><strong className="font-numeric text-[#0F1F16]">{sysHealth.cropsTracked}</strong></div>
              <div className="flex justify-between"><span className="text-[#73857A]">Est. MAE</span><strong className="font-numeric text-[#0284C7]">{sysHealth.mlModel?.estimatedMaePct}%</strong></div>
              <div className="pt-2 border-t border-[#E2E8E2] flex items-center justify-between">
                <span className="text-[#73857A]">Drift Status</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${sysHealth.mlModel?.driftStatus === 'healthy' ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEF3C7] text-[#B45309]'}`}>
                  {sysHealth.mlModel?.driftStatus}
                </span>
              </div>
            </div>
          ) : (
            <Skeleton className="h-24 w-full" />
          )}
        </article>
      </section>

      {/* Dispute Resolution Inline Drawer */}
      {disputeTarget && (
        <form onSubmit={handleUpdateDispute} className="cw-card rounded-2xl p-5 border-[#FECACA] bg-[#FFF5F5] space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold text-[#991B1B]">
              Arbitrate Dispute — {disputeTarget.txId} ({disputeTarget.itemName})
            </div>
            <button type="button" onClick={() => setDisputeTarget(null)} className="text-xs font-semibold text-[#73857A] hover:text-[#0F1F16]">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select value={disputeForm.status} onChange={(e) => setDisputeForm({ ...disputeForm, status: e.target.value })} className="cw-input rounded-xl px-3 py-2 text-xs">
              <option value="open">Open Dispute</option>
              <option value="investigating">Investigating</option>
              <option value="refunded">Resolve &amp; Refund</option>
              <option value="dismissed">Dismiss Claim</option>
            </select>
            <input type="text" value={disputeForm.reason} onChange={(e) => setDisputeForm({ ...disputeForm, reason: e.target.value })} placeholder="Evidence / grade variance note" className="sm:col-span-2 cw-input rounded-xl px-3 py-2 text-xs" />
            <input type="number" min="0" value={disputeForm.refundInr} onChange={(e) => setDisputeForm({ ...disputeForm, refundInr: Number(e.target.value) })} placeholder="Refund ₹" className="cw-input rounded-xl px-3 py-2 text-xs font-numeric" />
          </div>
          <button type="submit" className="focus-ring px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold">
            Save Arbitration Decision
          </button>
        </form>
      )}

      {/* Live Transaction Monitor */}
      <section className="cw-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0F1F16]">{t.admin.txMonitor} (Hash-Chained Audit)</h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#73857A] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Filter seller, buyer, crop, TX ID..."
                aria-label="Filter transactions"
                className="focus-ring w-full cw-input rounded-xl pl-8 pr-3 py-2 text-xs"
              />
            </div>
            <select value={txFilter} onChange={(e) => setTxFilter(e.target.value)} aria-label="Filter by transaction type" className="focus-ring w-full sm:w-auto cw-input rounded-xl px-3 py-2 text-xs font-semibold">
              <option value="all">All Transaction Types</option>
              <option value="pos_order">POS Orders</option>
              <option value="quote_accepted">Accepted Quotes</option>
              <option value="alert_supply">Alert Supplies</option>
              <option value="rescue_plan_b">Plan B Rescues</option>
            </select>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs text-[#52665A]">
            <thead className="text-[11px] font-semibold uppercase tracking-wider text-[#73857A] border-b border-[#E2E8E2]">
              <tr>
                <th className="py-2.5 pr-3">Tx ID / Hash</th>
                <th className="py-2.5 pr-3">Type</th>
                <th className="py-2.5 pr-3">Seller → Buyer</th>
                <th className="py-2.5 pr-3">Crop &amp; Qty</th>
                <th className="py-2.5 pr-3">Amount (₹)</th>
                <th className="py-2.5 pr-3">Dispute</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E2]">
              {transactions.map((tx) => {
                const badge = txTypeLabel(tx.type);
                return (
                  <tr key={tx.txId} className="hover:bg-[#F6F8F6] transition">
                    <td className="py-3 pr-3">
                      <div className="font-mono font-semibold text-[#15803D]">{tx.txId}</div>
                      {tx.auditHash && <div className="font-mono text-[9px] text-[#73857A]">#{tx.auditHash}</div>}
                    </td>
                    <td className="py-3 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${badge.cls}`}>{badge.text}</span>
                    </td>
                    <td className="py-3 pr-3">
                      <span className="font-semibold text-[#0F1F16]">{tx.sellerName}</span> → {tx.buyerName}
                    </td>
                    <td className="py-3 pr-3">{tx.itemName} • <strong>{tx.quantityKg} kg</strong></td>
                    <td className="py-3 pr-3 font-numeric font-bold text-[#15803D] tabular-nums">
                      ₹{Number(tx.amountInr).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 pr-3">
                      {tx.dispute ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[#FEE2E2] text-[#DC2626]">
                          {tx.dispute.status}
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#73857A]">Clean</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setDisputeTarget(tx);
                          setDisputeForm({
                            status: tx.dispute?.status || 'open',
                            reason: tx.dispute?.reason || '',
                            refundInr: tx.dispute?.refundInr || 0,
                          });
                        }}
                        className="focus-ring px-2.5 py-1 rounded-lg bg-[#F1F5F1] hover:bg-[#FEE2E2] hover:text-[#DC2626] text-[#52665A] text-[11px] font-semibold transition"
                      >
                        {tx.dispute ? 'Manage' : 'Dispute'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {transactions.length === 0 && (
                <tr><td colSpan="7" className="py-6 text-center text-[#73857A]">No transactions match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="md:hidden space-y-2.5">
          {transactions.map((tx) => {
            const badge = txTypeLabel(tx.type);
            return (
              <div key={tx.txId} className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#15803D]">{tx.txId}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${badge.cls}`}>{badge.text}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0F1F16]">{tx.itemName} • {tx.quantityKg} kg</span>
                  <span className="font-numeric font-bold text-[#15803D] tabular-nums">₹{Number(tx.amountInr).toLocaleString('en-IN')}</span>
                </div>
                <div className="text-[#52665A]">{tx.sellerName} → {tx.buyerName}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Account Provisioning + Trust-Scored Directory */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form ref={addUserRef} onSubmit={handleAddUser} className="lg:col-span-4 cw-card rounded-2xl p-5 space-y-3 lg:sticky lg:top-20">
          <div className="flex items-center gap-2 text-base font-bold text-[#0F1F16]">
            <UserPlus className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            <span>{t.admin.addUser}</span>
          </div>
          {formError && (
            <div className="flex items-start gap-2 bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] px-3 py-2 rounded-xl text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
          {createdUser && (
            <div className="bg-[#ECFDF3] border border-[#BBF7D0] text-[#166534] px-3 py-2.5 rounded-xl text-xs space-y-1">
              <div className="font-bold">User Created ({createdUser.userId})</div>
              <div>Login: <strong className="font-mono">@{createdUser.username}</strong> / <strong className="font-mono">{createdUser.plainPassword}</strong></div>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#52665A] mb-1">Full / Business Name</label>
            <input type="text" required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder="e.g. Kiran Shinde" className="w-full cw-input rounded-xl px-3 py-2 text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-[#52665A] mb-1">Username</label>
              <input type="text" required value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} className="w-full cw-input rounded-xl px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#52665A] mb-1">Password</label>
              <input type="password" required value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="w-full cw-input rounded-xl px-3 py-2 text-xs" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-[#52665A] mb-1">Role</label>
              <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="w-full cw-input rounded-xl px-3 py-2 text-xs">
                <option value="farmer">Farmer / Seller</option>
                <option value="buyer">Buyer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#52665A] mb-1">City / Area</label>
              <input type="text" value={newUser.locationName} onChange={(e) => setNewUser({ ...newUser, locationName: e.target.value })} className="w-full cw-input rounded-xl px-3 py-2 text-xs" />
            </div>
          </div>
          <button type="submit" className="focus-ring w-full py-2.5 rounded-xl cw-btn-primary text-xs">
            Create Verified Account
          </button>
        </form>

        <article className="lg:col-span-8 cw-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0F1F16]">{t.admin.userDirectory} (KYC &amp; Trust)</h3>
            <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#F1F5F1] border border-[#E2E8E2]">
              {['all', 'farmer', 'buyer', 'admin'].map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setRoleFilter(rf)}
                  className={`focus-ring px-3 py-1 rounded-lg text-[11px] font-semibold capitalize transition ${
                    roleFilter === rf ? 'bg-white text-[#166534] shadow-xs border border-[#E2E8E2]' : 'text-[#52665A]'
                  }`}
                >
                  {rf}
                </button>
              ))}
            </div>
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs text-[#52665A]">
              <thead className="text-[11px] font-semibold uppercase tracking-wider text-[#73857A] border-b border-[#E2E8E2]">
                <tr>
                  <th className="py-2.5 pr-3">User ID</th>
                  <th className="py-2.5 pr-3">Name</th>
                  <th className="py-2.5 pr-3">Role</th>
                  <th className="py-2.5 pr-3">Trust Score</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E2]">
                {users
                  .filter((u) => roleFilter === 'all' || u.role === roleFilter)
                  .map((u) => (
                    <tr key={u.userId} className="hover:bg-[#F6F8F6] transition">
                      <td className="py-3 pr-3 font-mono font-semibold text-[#0284C7]">
                        {u.userId}
                        <div className="text-[10px] font-sans font-normal text-[#73857A]">@{u.username}</div>
                      </td>
                      <td className="py-3 pr-3 font-semibold text-[#0F1F16]">{u.name}</td>
                      <td className="py-3 pr-3 capitalize">{u.role}</td>
                      <td className="py-3 pr-3 font-numeric font-bold tabular-nums">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] ${(u.trustScore ?? 85) >= 80 ? 'bg-[#DCFCE7] text-[#166534]' : (u.trustScore ?? 85) >= 50 ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#FEE2E2] text-[#DC2626]'}`}>
                          {u.trustScore ?? 85}/100
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${u.status === 'verified' ? 'bg-[#DCFCE7] text-[#166534]' : u.status === 'suspended' ? 'bg-[#FEE2E2] text-[#DC2626]' : 'bg-[#FEF3C7] text-[#B45309]'}`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2">
                        {u.status !== 'verified' && (
                          <button type="button" onClick={() => handleStatusChange(u.userId, 'verified')} className="focus-ring px-2.5 py-1.5 rounded-lg bg-[#DCFCE7] text-[#166534] font-semibold inline-flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" aria-hidden="true" /> {t.admin.verify}
                          </button>
                        )}
                        {u.status !== 'suspended' && u.role !== 'admin' && (
                          <button type="button" onClick={() => handleStatusChange(u.userId, 'suspended')} className="focus-ring px-2.5 py-1.5 rounded-lg bg-[#FEE2E2] text-[#DC2626] font-semibold inline-flex items-center gap-1">
                            <Ban className="w-3 h-3" aria-hidden="true" /> {t.admin.suspend}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-2.5">
            {users
              .filter((u) => roleFilter === 'all' || u.role === roleFilter)
              .map((u) => (
                <div key={u.userId} className="rounded-xl bg-[#F6F8F6] border border-[#E2E8E2] p-3.5 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#0F1F16]">{u.name}</div>
                      <div className="font-mono text-[#0284C7] text-[11px]">{u.userId} • {u.role}</div>
                    </div>
                    <span className="font-numeric font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534]">
                      {u.trustScore ?? 85}/100
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </article>
      </section>
    </div>
  );
}
