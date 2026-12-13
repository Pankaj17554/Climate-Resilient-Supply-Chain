import React, { useState } from 'react';
import {
  Sprout,
  ShieldCheck,
  Store,
  MapPin,
  Navigation,
  Sparkles,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  User,
} from 'lucide-react';
import { LANGUAGE_LIST } from '../locales';
import { searchLocations } from '../data/locationService';

const DEMO_CREDENTIALS = [
  {
    userId: 'FARM-101',
    username: 'ramesh',
    password: 'farmer123',
    name: 'Ramesh Patil',
    role: 'farmer',
    roleKey: 'farmerRole',
    icon: Sprout,
  },
  {
    userId: 'FARM-102',
    username: 'sunita',
    password: 'farmer123',
    name: 'Sunita Deshmukh',
    role: 'farmer',
    roleKey: 'farmerRole',
    icon: Sprout,
  },
  {
    userId: 'BUY-201',
    username: 'mehfil',
    password: 'buyer123',
    name: 'Hotel Mehfil Inn',
    role: 'buyer',
    roleKey: 'buyerRole',
    icon: Store,
  },
  {
    userId: 'BUY-202',
    username: 'dmart',
    password: 'buyer123',
    name: 'D-Mart Fresh Hub',
    role: 'buyer',
    roleKey: 'buyerRole',
    icon: Store,
  },
  {
    userId: 'ADM-001',
    username: 'admin',
    password: 'admin123',
    name: 'Admin Controller',
    role: 'admin',
    roleKey: 'adminRole',
    icon: ShieldCheck,
  },
];

export default function LoginPage({
  t,
  lang,
  onChangeLang,
  locationState,
  onSelectLocation,
  onUseGps,
  onLogin,
  onRegister,
  loading,
  error,
}) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [role, setRole] = useState('farmer');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('ramesh');
  const [password, setPassword] = useState('farmer123');
  const [phone, setPhone] = useState('');
  const [buyerType, setBuyerType] = useState('Hotel & Restaurant');
  const [showPassword, setShowPassword] = useState(false);

  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [searchingCity, setSearchingCity] = useState(false);

  const handleCitySearch = async (e) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setSearchingCity(true);
    try {
      const results = await searchLocations(cityQuery);
      setCityResults(results);
    } catch {
      setCityResults([]);
    } finally {
      setSearchingCity(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'register') {
      onRegister({
        name,
        username,
        password,
        phone,
        buyerType: role === 'buyer' ? buyerType : '',
        role: role === 'admin' ? 'farmer' : role,
      });
    } else {
      onLogin({ username, password, role });
    }
  };

  const roleOptions =
    mode === 'register'
      ? [
          { id: 'farmer', label: t.login.farmerRole, icon: Sprout },
          { id: 'buyer', label: t.login.buyerRole, icon: Store },
        ]
      : [
          { id: 'farmer', label: t.login.farmerRole, icon: Sprout },
          { id: 'buyer', label: t.login.buyerRole, icon: Store },
          { id: 'admin', label: t.login.adminRole, icon: ShieldCheck },
        ];

  return (
    <div className="min-h-screen flex flex-col justify-between p-3 sm:p-5 md:p-8 text-slate-900">
      {/* Top Bar: Brand + Language + Location */}
      <header className="max-w-6xl w-full mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 glass-light px-3.5 py-2 rounded-2xl shadow-lg">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow shrink-0">
              <Sprout className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 leading-none">{t.brand}</h1>
              <p className="text-[11px] sm:text-xs text-slate-700 font-medium mt-0.5 line-clamp-1">{t.tagline}</p>
            </div>
          </div>

          <select
            value={lang}
            onChange={(e) => onChangeLang(e.target.value)}
            aria-label="Language"
            className="sm:hidden glass-light px-2.5 py-2 rounded-xl text-xs font-bold text-slate-900 shadow outline-none cursor-pointer"
          >
            {LANGUAGE_LIST.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-light px-3 py-1.5 rounded-xl flex items-center justify-between sm:justify-start gap-2 text-xs font-semibold text-slate-800 shadow w-full sm:w-auto">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="truncate">{locationState.locationName}</span>
            </div>
            <button
              type="button"
              onClick={onUseGps}
              className="ml-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 flex items-center gap-1 transition cursor-pointer shrink-0"
            >
              <Navigation className="w-3 h-3" />
              {t.nav.gps}
            </button>
          </div>

          <select
            value={lang}
            onChange={(e) => onChangeLang(e.target.value)}
            aria-label="Language"
            className="hidden sm:block glass-light px-3 py-2 rounded-xl text-xs font-bold text-slate-900 shadow outline-none cursor-pointer"
          >
            {LANGUAGE_LIST.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Center Frosted Glass Login Card */}
      <main className="max-w-5xl w-full mx-auto my-6 grid lg:grid-cols-12 gap-6 items-center">
        {/* Left: Easy Intro + Universal Location Search */}
        <div className="lg:col-span-6 space-y-5">
          <div className="glass-light rounded-3xl p-6 md:p-8 shadow-2xl border border-white/60">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600/15 text-emerald-900 text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Universal Any-Location Agri Portal
            </span>
            <h2 className="text-3xl md:text-4xl font-black text-slate-900 leading-tight">{t.login.welcome}</h2>
            <p className="text-slate-700 mt-2.5 text-sm md:text-base leading-relaxed">{t.login.subtitle}</p>

            {/* Quick Location Search */}
            <form onSubmit={handleCitySearch} className="mt-4 sm:mt-5 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder={t.nav.searchCity}
                className="flex-1 bg-white/85 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={searchingCity}
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition cursor-pointer shrink-0"
              >
                {searchingCity ? '...' : 'Set Area'}
              </button>
            </form>

            {cityResults.length > 0 && (
              <div className="mt-2 bg-white/95 rounded-xl border border-slate-200 shadow-lg divide-y divide-slate-100 max-h-40 overflow-y-auto">
                {cityResults.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectLocation(c);
                      setCityResults([]);
                      setCityQuery(c.shortName);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-emerald-50 flex items-center justify-between cursor-pointer"
                  >
                    <span>{c.locationName}</span>
                    <span className="text-slate-400">
                      {c.lat.toFixed(2)}, {c.lon.toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Username & Password + Role Gate */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmit}
            className="glass-light rounded-3xl p-5 sm:p-6 md:p-8 shadow-2xl border border-white/70 space-y-4"
          >
            {/* Sign In / Create Account Tabs */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex bg-slate-900/10 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    mode === 'login' ? 'bg-white text-slate-900 shadow' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {t.login.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    if (role === 'admin') setRole('farmer');
                    setUsername('');
                    setPassword('');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    mode === 'register' ? 'bg-white text-slate-900 shadow' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {t.login.register}
                </button>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
                JWT RBAC
              </span>
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-rose-50 border border-rose-300 text-rose-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Role Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">{t.login.selectRole}</label>
              <div className={`grid gap-2 ${mode === 'register' ? 'grid-cols-2' : 'grid-cols-3'}`}>
                {roleOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = role === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRole(opt.id)}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-700 shadow'
                          : 'bg-white/80 text-slate-800 border-slate-200 hover:bg-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t.login.nameLabel}</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.login.namePlaceholder}
                    required
                    className="w-full bg-white/90 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                {role === 'buyer' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Business Type</label>
                    <select
                      value={buyerType}
                      onChange={(e) => setBuyerType(e.target.value)}
                      className="w-full bg-white/90 border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      <option value="Hotel & Restaurant">Hotel & Restaurant</option>
                      <option value="Supermarket & Mall">Supermarket & Mall</option>
                      <option value="Customer Society">Customer Society</option>
                      <option value="Wholesale Buyer">Wholesale Buyer</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone (Optional)</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full bg-white/90 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.login.usernameLabel}</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.login.usernamePlaceholder}
                  required
                  autoComplete="username"
                  className="w-full bg-white/90 border border-slate-300 rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.login.passwordLabel}</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.login.passwordPlaceholder}
                  required
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="w-full bg-white/90 border border-slate-300 rounded-xl pl-10 pr-10 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>{loading ? 'Verifying...' : mode === 'register' ? t.login.register : t.login.signIn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Quick Demo Credentials */}
            {mode === 'login' && (
              <div className="pt-3 border-t border-slate-300/60">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                  {t.login.quickDemo}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEMO_CREDENTIALS.map((cred) => {
                    const Icon = cred.icon;
                    const active = username.toLowerCase() === cred.username;
                    return (
                      <button
                        key={cred.userId}
                        type="button"
                        onClick={() => {
                          setUsername(cred.username);
                          setPassword(cred.password);
                          setRole(cred.role);
                        }}
                        className={`text-left px-3 py-2 rounded-xl border text-xs transition flex items-center gap-2.5 cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow'
                            : 'bg-white/75 hover:bg-white text-slate-800 border-slate-200'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold truncate">{cred.name}</div>
                          <div className={`text-[10px] font-mono ${active ? 'text-emerald-100' : 'text-slate-500'}`}>
                            {cred.username} / {cred.password} • {t.login[cred.roleKey]}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-center text-xs font-semibold text-slate-800/80">
        47 Crops • 6 Languages • Live Open-Meteo Weather • Role-Based Farmer, Buyer POS & Admin Portal
      </footer>
    </div>
  );
}
