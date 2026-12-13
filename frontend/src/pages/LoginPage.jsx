import React, { useState } from 'react';
import { Sprout, ShieldCheck, Store, MapPin, Navigation, Sparkles, ArrowRight, AlertCircle } from 'lucide-react';
import { LANGUAGE_LIST } from '../locales';
import { searchLocations } from '../data/locationService';

const DEMO_CREDENTIALS = [
  { userId: 'FARM-101', name: 'Ramesh Patil', roleKey: 'farmerRole', icon: Sprout, badge: 'Farmer' },
  { userId: 'FARM-102', name: 'Sunita Deshmukh', roleKey: 'farmerRole', icon: Sprout, badge: 'Farmer' },
  { userId: 'BUY-201', name: 'Hotel Mehfil Inn', roleKey: 'buyerRole', icon: Store, badge: 'Buyer' },
  { userId: 'BUY-202', name: 'D-Mart Fresh Hub', roleKey: 'buyerRole', icon: Store, badge: 'Buyer' },
  { userId: 'ADM-001', name: 'Admin Controller', roleKey: 'adminRole', icon: ShieldCheck, badge: 'Admin' },
];

export default function LoginGate({
  t,
  lang,
  onChangeLang,
  locationState,
  onSelectLocation,
  onUseGps,
  onLogin,
  loading,
  error,
}) {
  const [name, setName] = useState('Ramesh Patil');
  const [userId, setUserId] = useState('FARM-101');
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
    onLogin({ name, userId });
  };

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

        {/* Right: Credentials Gate */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmit}
            className="glass-light rounded-3xl p-6 md:p-8 shadow-2xl border border-white/70 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-slate-900">{t.login.signIn}</h3>
              <span className="text-xs font-semibold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
                JWT Role Guarded
              </span>
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-rose-50 border border-rose-300 text-rose-800 px-3.5 py-2.5 rounded-xl text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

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

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.login.idLabel}</label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value.toUpperCase())}
                placeholder={t.login.idPlaceholder}
                required
                className="w-full bg-white/90 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <span>{loading ? 'Verifying...' : t.login.signIn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Quick Demo Credentials */}
            <div className="pt-3 border-t border-slate-300/60">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                {t.login.quickDemo}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_CREDENTIALS.map((cred) => {
                  const Icon = cred.icon;
                  const active = userId.toUpperCase() === cred.userId;
                  return (
                    <button
                      key={cred.userId}
                      type="button"
                      onClick={() => {
                        setName(cred.name);
                        setUserId(cred.userId);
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
                          {cred.userId} • {t.login[cred.roleKey]}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-center text-xs font-semibold text-slate-800/80">
        47 Crops • 6 Languages • Live Open-Meteo Weather • Farmer, Buyer POS & Admin Transaction Monitor
      </footer>
    </div>
  );
}
