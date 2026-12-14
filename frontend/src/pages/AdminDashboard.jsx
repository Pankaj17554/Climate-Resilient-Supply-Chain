import React, { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import api from '../api/client';

export default function AdminConsole({ t }) {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [txFilter, setTxFilter] = useState('all');
  const [txSearch, setTxSearch] = useState('');
  const [toast, setToast] = useState('');
  const [formError, setFormError] = useState('');
  const [createdUser, setCreatedUser] = useState(null);
  const addUserRef = useRef(null);

  // Add user form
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
    setTimeout(() => setToast(''), 4000);
  };

  const loadAdminData = async () => {
    try {
      const [ovRes, uRes, txRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/admin/transactions', {
          params: { type: txFilter, search: txSearch || undefined },
        }),
      ]);
      setOverview(ovRes.data);
      setUsers(uRes.data.users || []);
      setTransactions(txRes.data.transactions || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [txFilter, txSearch]);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setFormError('');
    setCreatedUser(null);
    try {
      const res = await api.post('/admin/users', newUser);
      setCreatedUser({
        ...res.data.user,
        plainPassword: newUser.password,
      });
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
      await loadAdminData();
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
      await loadAdminData();
      showNotice(`Updated ${userId} status to ${status}.`);
    } catch (err) {
      showNotice(err.response?.data?.error || 'Failed to update status');
    }
  };

  const counts = overview?.counts || {};

  const txTypeLabel = (type) => {
    switch (type) {
      case 'pos_order':
        return { text: 'POS Order', cls: 'bg-cyan-500/20 text-cyan-200' };
      case 'quote_accepted':
        return { text: 'Quote Accepted', cls: 'bg-emerald-500/20 text-emerald-200' };
      case 'alert_supply':
        return { text: 'Alert Supplied', cls: 'bg-amber-500/20 text-amber-200' };
      case 'rescue_plan_b':
        return { text: 'Plan B Rescue', cls: 'bg-rose-500/20 text-rose-200' };
      default:
        return { text: type, cls: 'bg-white/10 text-white' };
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-indigo-600 text-white px-4 py-3 rounded-2xl shadow-2xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl md:text-3xl font-bold text-white">{t.admin.portalTitle}</h2>
          <p className="text-sm text-slate-200/85 mt-0.5">{t.admin.portalSub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => addUserRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Add New User
          </button>
          {overview?.databaseMode && (
            <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200">
              Storage: {overview.databaseMode}
            </span>
          )}
        </div>
      </div>

      {/* Live Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-dark hover-lift rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{t.admin.usersCount}</span>
            <Users className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="font-numeric text-2xl font-extrabold text-white mt-1">{counts.users ?? 0}</div>
          <div className="text-[11px] text-emerald-300 mt-0.5">{counts.verifiedUsers ?? 0} verified</div>
        </div>

        <div className="glass-dark hover-lift rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{t.admin.batchesCount}</span>
            <Package className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="font-numeric text-2xl font-extrabold text-white mt-1">{counts.activeBatches ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{counts.openAlerts ?? 0} open demand alerts</div>
        </div>

        <div className="glass-dark hover-lift rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{t.admin.quotesCount}</span>
            <FileText className="w-4 h-4 text-amber-300" />
          </div>
          <div className="font-numeric text-2xl font-extrabold text-white mt-1">{counts.quotes ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{counts.posOrders ?? 0} POS orders</div>
        </div>

        <div className="glass-dark hover-lift rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{t.admin.txCount}</span>
            <Activity className="w-4 h-4 text-indigo-300" />
          </div>
          <div className="font-numeric text-2xl font-extrabold text-white mt-1">{counts.transactions ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Live buyer & seller audit</div>
        </div>

        <div className="glass-dark hover-lift rounded-2xl p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{t.admin.volumeInr}</span>
            <IndianRupee className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="font-numeric text-2xl font-extrabold text-emerald-300 mt-1">
            ₹{Number(counts.totalVolumeInr ?? 0).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Gross settled value</div>
        </div>
      </div>

      {/* Live Transaction Monitor */}
      <div className="glass-dark rounded-3xl p-5 space-y-4 border border-indigo-400/25">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-300" />
            <h3 className="font-display text-lg font-bold text-white">{t.admin.txMonitor}</h3>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                placeholder="Filter seller, buyer, crop, TX ID..."
                className="w-full bg-slate-900/80 border border-white/15 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 outline-none"
              />
            </div>

            <select
              value={txFilter}
              onChange={(e) => setTxFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-900/80 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none"
            >
              <option value="all">All Transaction Types</option>
              <option value="pos_order">POS Orders</option>
              <option value="quote_accepted">Accepted Quotes</option>
              <option value="alert_supply">Alert Supplies</option>
              <option value="rescue_plan_b">Plan B Rescues</option>
            </select>
          </div>
        </div>

        {/* Mobile Transaction Cards */}
        <div className="md:hidden space-y-2.5">
          {transactions.map((tx) => {
            const badge = txTypeLabel(tx.type);
            return (
              <div key={tx.txId} className="bg-white/5 border border-white/10 rounded-2xl p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-indigo-300">{tx.txId}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>{badge.text}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">
                    {tx.itemName} • {tx.quantityKg} kg
                  </span>
                  <span className="font-black text-emerald-300">₹{Number(tx.amountInr).toLocaleString('en-IN')}</span>
                </div>
                <div className="text-slate-300">
                  Seller: <strong className="text-white">{tx.sellerName}</strong> ({tx.sellerUserId}) → Buyer:{' '}
                  <strong className="text-white">{tx.buyerName}</strong> ({tx.buyerUserId})
                </div>
                <div className="text-[11px] text-slate-400">{tx.summary}</div>
              </div>
            );
          })}
          {transactions.length === 0 && (
            <div className="py-4 text-center text-xs text-slate-400">No transactions match this filter.</div>
          )}
        </div>

        {/* Desktop Transaction Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="text-slate-400 border-b border-white/10">
              <tr>
                <th className="py-2.5 pr-3">Tx ID</th>
                <th className="py-2.5 pr-3">Type</th>
                <th className="py-2.5 pr-3">Seller (Farmer)</th>
                <th className="py-2.5 pr-3">Buyer</th>
                <th className="py-2.5 pr-3">Crop & Qty</th>
                <th className="py-2.5 pr-3">Amount (₹)</th>
                <th className="py-2.5 pr-3">Location</th>
                <th className="py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {transactions.map((tx) => {
                const badge = txTypeLabel(tx.type);
                return (
                  <tr key={tx.txId} className="hover:bg-white/5">
                    <td className="py-2.5 pr-3 font-mono font-bold text-indigo-300">{tx.txId}</td>
                    <td className="py-2.5 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>{badge.text}</span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-white">{tx.sellerName}</div>
                      <div className="text-[10px] font-mono text-slate-400">{tx.sellerUserId}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-white">{tx.buyerName}</div>
                      <div className="text-[10px] font-mono text-slate-400">{tx.buyerUserId}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      {tx.itemName} • <strong>{tx.quantityKg} kg</strong>
                    </td>
                    <td className="py-2.5 pr-3 font-black text-emerald-300">
                      ₹{Number(tx.amountInr).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-300">{tx.locationName}</td>
                    <td className="py-2.5 text-slate-300 max-w-xs truncate">{tx.summary}</td>
                  </tr>
                );
              })}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan="8" className="py-6 text-center text-slate-400">
                    No transactions match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User + Account Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add User Form */}
        <form ref={addUserRef} onSubmit={handleAddUser} className="lg:col-span-4 glass-dark rounded-3xl p-5 space-y-3 border border-emerald-400/20">
          <div className="flex items-center gap-2 text-base font-bold text-white">
            <UserPlus className="w-5 h-5 text-emerald-300" />
            <span>{t.admin.addUser}</span>
          </div>
          {formError && (
            <div className="flex items-start gap-2 bg-rose-500/15 border border-rose-400/40 text-rose-200 px-3 py-2 rounded-xl text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}
          {createdUser && (
            <div className="bg-emerald-500/15 border border-emerald-400/40 text-emerald-100 px-3 py-2.5 rounded-xl text-xs space-y-1">
              <div className="font-bold">✅ User Created ({createdUser.userId})</div>
              <div>
                Login: <strong className="font-mono">@{createdUser.username}</strong> /{' '}
                <strong className="font-mono">{createdUser.plainPassword}</strong> • Role:{' '}
                <span className="capitalize font-bold">{createdUser.role}</span>
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Full / Business Name</label>
            <input
              type="text"
              required
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              placeholder="e.g. Kiran Shinde"
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Username</label>
              <input
                type="text"
                required
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="e.g. kiran"
                className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Password</label>
              <input
                type="password"
                required
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="Min 4 chars"
                className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">User ID (Optional)</label>
            <input
              type="text"
              value={newUser.userId}
              onChange={(e) => setNewUser({ ...newUser, userId: e.target.value.toUpperCase() })}
              placeholder="Auto-generated if blank"
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs font-mono text-white outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Role</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                <option value="farmer">Farmer / Seller</option>
                <option value="buyer">Buyer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Phone (Optional)</label>
              <input
                type="text"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                placeholder="+91 98..."
                className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>
          {newUser.role === 'buyer' && (
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Buyer Type</label>
              <select
                value={newUser.buyerType}
                onChange={(e) => setNewUser({ ...newUser, buyerType: e.target.value })}
                className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                <option value="Hotel & Restaurant">Hotel & Restaurant</option>
                <option value="Supermarket & Mall">Supermarket & Mall</option>
                <option value="Customer Society">Customer Society</option>
                <option value="Wholesale Buyer">Wholesale Buyer</option>
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">City / Area</label>
            <input
              type="text"
              value={newUser.locationName}
              onChange={(e) => setNewUser({ ...newUser, locationName: e.target.value })}
              className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Create Verified Account
          </button>
        </form>

        {/* User Directory Table / Mobile Cards */}
        <div className="lg:col-span-8 glass-dark rounded-3xl p-4 sm:p-5 space-y-3">
          <h3 className="text-base font-bold text-white">{t.admin.userDirectory}</h3>
          <div className="md:hidden space-y-2.5">
            {users.map((u) => (
              <div key={u.userId} className="bg-white/5 border border-white/10 rounded-2xl p-3 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">{u.name}</div>
                    <div className="font-mono text-cyan-300 text-[11px]">
                      {u.userId} • @{u.username} • <span className="capitalize">{u.role}</span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      u.status === 'verified'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : u.status === 'suspended'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {u.status}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300 truncate">{u.locationName}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {u.status !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(u.userId, 'verified')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ShieldCheck className="w-3 h-3" /> {t.admin.verify}
                      </button>
                    )}
                    {u.status !== 'suspended' && u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(u.userId, 'suspended')}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3 h-3" /> {t.admin.suspend}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-200">
              <thead className="text-slate-400 border-b border-white/10">
                <tr>
                  <th className="py-2 pr-3">User ID</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr key={u.userId}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-cyan-300">
                      {u.userId}
                      <div className="text-[10px] font-sans text-slate-400">@{u.username}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-white">{u.name}</td>
                    <td className="py-2.5 pr-3 capitalize">{u.role}</td>
                    <td className="py-2.5 pr-3 text-slate-300">{u.locationName}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.status === 'verified'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : u.status === 'suspended'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right space-x-2">
                      {u.status !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(u.userId, 'verified')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldCheck className="w-3 h-3" /> {t.admin.verify}
                        </button>
                      )}
                      {u.status !== 'suspended' && u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(u.userId, 'suspended')}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3 h-3" /> {t.admin.suspend}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
