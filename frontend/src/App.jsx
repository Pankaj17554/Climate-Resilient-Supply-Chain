import React, { useEffect, useState } from 'react';
import {
  Sprout,
  MapPin,
  Navigation,
  Thermometer,
  Droplets,
  CloudRain,
  LogOut,
  Search,
  ShieldCheck,
  Store,
} from 'lucide-react';
import api from './api/client';
import { getLocale, LANGUAGE_LIST } from './locales';
import { DEFAULT_LOCATION, fetchLiveWeather, searchLocations } from './data/locationService';
import FieldBackdrop from './components/FieldBackdrop';
import LoginPage from './pages/LoginPage';
import FarmerDashboard from './pages/FarmerDashboard';
import BuyerMarketplace from './pages/BuyerMarketplace';
import AdminDashboard from './pages/AdminDashboard';
import VoiceAssistant from './components/VoiceAssistant';

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('cropwise_lang') || 'en');
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin can also preview Farmer/Buyer portals or stay on Admin Console
  const [adminView, setAdminView] = useState('admin');

  // Universal Any-Location + Live Open-Meteo Weather
  const [locationState, setLocationState] = useState(DEFAULT_LOCATION);
  const [weather, setWeather] = useState({
    temperature_c: 29.4,
    humidity_pct: 66,
    rain_prob: 18,
    source: 'Open-Meteo Live',
  });
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);

  const t = getLocale(lang);

  const handleChangeLang = (newLang) => {
    setLang(newLang);
    localStorage.setItem('cropwise_lang', newLang);
  };

  // Restore JWT session on reload
  useEffect(() => {
    const token = localStorage.getItem('cropwise_token');
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
      })
      .catch(() => {
        localStorage.removeItem('cropwise_token');
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  // Fetch Open-Meteo live weather whenever coordinates change
  useEffect(() => {
    let cancelled = false;
    fetchLiveWeather(locationState.lat, locationState.lon).then((w) => {
      if (!cancelled) setWeather(w);
    });
    return () => {
      cancelled = true;
    };
  }, [locationState.lat, locationState.lon]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      alert('GPS geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        let label = `GPS (${lat}, ${lon})`;
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
          );
          if (resp.ok) {
            const data = await resp.json();
            const addr = data.address || {};
            const city = addr.city || addr.town || addr.village || addr.county || '';
            const state = addr.state || '';
            if (city || state) label = [city, state].filter(Boolean).join(', ');
          }
        } catch {
          // Keep coordinate label if reverse lookup fails
        }
        setLocationState({
          locationName: label,
          shortName: label.split(',')[0],
          lat,
          lon,
        });
      },
      () => {
        alert('Could not access GPS permission. You can search any city or village manually!');
      }
    );
  };

  const handleCitySearch = async (e) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    try {
      const results = await searchLocations(cityQuery);
      setCityResults(results);
    } catch {
      setCityResults([]);
    }
  };

  const handleLogin = async ({ username, password, role }) => {
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await api.post('/auth/login', { username, password, role });
      localStorage.setItem('cropwise_token', res.data.token);
      setUser(res.data.user);
      setAdminView(res.data.user.role);
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Sign in failed. Please check username and password.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async ({ name, username, password, phone, buyerType, role }) => {
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await api.post('/auth/register', {
        name,
        username,
        password,
        phone,
        buyerType,
        role,
        locationName: locationState.locationName,
        coordinates: { lat: locationState.lat, lon: locationState.lon },
      });
      localStorage.setItem('cropwise_token', res.data.token);
      setUser(res.data.user);
      setAdminView(res.data.user.role);
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Registration failed. Please check your details.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('cropwise_token');
    setUser(null);
    setLoginError('');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white font-bold">
        <FieldBackdrop />
        Loading cropWise...
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <FieldBackdrop authenticated={false} />
        <LoginPage
          t={t}
          lang={lang}
          onChangeLang={handleChangeLang}
          locationState={locationState}
          onSelectLocation={(loc) => setLocationState(loc)}
          onUseGps={handleUseGps}
          onLogin={handleLogin}
          onRegister={handleRegister}
          loading={loginLoading}
          error={loginError}
        />
      </>
    );
  }

  const activePortal = user.role === 'admin' ? adminView : user.role;

  return (
    <div className="min-h-screen text-slate-100 pb-20">
      <FieldBackdrop authenticated={true} />

      {/* Top Navigation & Universal Any-Location Bar */}
      <header className="sticky top-0 z-40 glass-dark border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          {/* Top Row on Mobile: Brand + Language + Logout */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
                <Sprout className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-black text-base sm:text-lg text-white tracking-tight">{t.brand}</span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 truncate">
                    {user.userId} • {user.role.toUpperCase()}
                  </span>
                </div>
                <div className="text-xs text-slate-300 truncate">
                  {user.name} <span className="text-slate-400">(@{user.username || user.userId.toLowerCase()})</span>
                </div>
              </div>
            </div>

            {/* Mobile quick actions (Lang + Logout) */}
            <div className="flex md:hidden items-center gap-1.5 shrink-0">
              <select
                value={lang}
                onChange={(e) => handleChangeLang(e.target.value)}
                aria-label="Language"
                className="bg-slate-900/80 border border-white/15 rounded-xl px-2 py-1.5 text-xs font-bold text-white outline-none cursor-pointer"
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleLogout}
                aria-label={t.nav.logout}
                className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/30 text-xs font-bold cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Second Row on Mobile / Right Side on Desktop: Location + Weather + Desktop Controls */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none">
              <form onSubmit={handleCitySearch} className="flex items-center gap-1.5 bg-white/10 rounded-xl px-2.5 py-1.5 border border-white/15 w-full">
                <MapPin className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={locationState.shortName || t.nav.searchCity}
                  className="bg-transparent text-xs text-white placeholder-slate-300 outline-none flex-1 min-w-0 md:w-40"
                />
                <button type="submit" className="text-slate-300 hover:text-white cursor-pointer p-0.5" title="Search Location">
                  <Search className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleUseGps}
                  className="ml-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  <span>{t.nav.gps}</span>
                </button>
              </form>

              {cityResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1 bg-slate-900/95 border border-white/15 rounded-xl shadow-2xl divide-y divide-white/10 max-h-48 overflow-y-auto z-50">
                  {cityResults.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setLocationState(c);
                        setCityResults([]);
                        setCityQuery('');
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-slate-100 hover:bg-emerald-500/20 flex items-center justify-between cursor-pointer"
                    >
                      <span>{c.locationName}</span>
                      <span className="text-[10px] text-slate-400">{c.lat.toFixed(2)}, {c.lon.toFixed(2)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Live Weather Pill (compact on mobile, inline on desktop) */}
            <div className="flex items-center justify-between sm:justify-start gap-2.5 bg-white/10 border border-white/15 rounded-xl px-2.5 py-1.5 text-[11px] sm:text-xs w-full sm:w-auto">
              <span className="flex items-center gap-1 text-amber-300 font-bold">
                <Thermometer className="w-3.5 h-3.5" /> {weather.temperature_c}°C
              </span>
              <span className="flex items-center gap-1 text-cyan-300 font-bold">
                <Droplets className="w-3.5 h-3.5" /> {weather.humidity_pct}%
              </span>
              <span className="flex items-center gap-1 text-indigo-300 font-bold">
                <CloudRain className="w-3.5 h-3.5" /> {weather.rain_prob}%
              </span>
            </div>

            {/* Desktop Language Selector */}
            <select
              value={lang}
              onChange={(e) => handleChangeLang(e.target.value)}
              aria-label="Language"
              className="hidden md:block bg-slate-900/80 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white outline-none cursor-pointer"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>

            {/* Desktop Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="hidden md:flex px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/30 text-xs font-bold items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.nav.logout}</span>
            </button>
          </div>
        </div>

        {/* Admin Role View Switcher (scrollable on mobile) */}
        {user.role === 'admin' && (
          <div className="max-w-7xl mx-auto px-3 sm:px-4 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'admin', label: 'Admin Monitor', icon: ShieldCheck },
              { id: 'farmer', label: 'Inspect Farmer View', icon: Sprout },
              { id: 'buyer', label: 'Inspect Buyer POS', icon: Store },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAdminView(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    adminView === tab.id
                      ? 'bg-indigo-500 text-white shadow'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Active Role-Guarded Portal */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {activePortal === 'farmer' && (
          <FarmerDashboard
            user={user}
            t={t}
            lang={lang}
            locationState={locationState}
            weather={weather}
          />
        )}
        {activePortal === 'buyer' && (
          <BuyerMarketplace
            user={user}
            t={t}
            lang={lang}
            locationState={locationState}
          />
        )}
        {activePortal === 'admin' && <AdminDashboard user={user} t={t} />}
      </main>

      {/* Multilingual Voice Assistant */}
      <VoiceAssistant t={t} lang={lang} locationState={locationState} weather={weather} />
    </div>
  );
}
