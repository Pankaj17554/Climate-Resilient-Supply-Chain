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
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Globe,
  Loader2,
  Compass,
  Layers,
  Activity,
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
import { Skeleton } from './components/ui/UiPrimitives';
import { useLiveEvents } from './hooks/useLiveEvents';

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('cropwise_lang') || 'en');
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin can also preview Farmer/Buyer portals or stay on Admin Console
  const [adminView, setAdminView] = useState('admin');

  // Shell UI state (pure presentation)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Universal Any-Location + Live Open-Meteo Weather
  const [locationState, setLocationState] = useState(DEFAULT_LOCATION);
  const [weather, setWeather] = useState({
    temperature_c: 29.4,
    humidity_pct: 66,
    rain_prob: 18,
    source: 'Open-Meteo Live',
  });
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [liveToast, setLiveToast] = useState('');
  const [liveTick, setLiveTick] = useState(0);

  const sseConnected = useLiveEvents(Boolean(user), (evt) => {
    setLiveTick((n) => n + 1);
    const label =
      evt.type === 'advisory_broadcast'
        ? `Advisory: ${evt.advisory?.title || 'Climate warning'}`
        : evt.type === 'spoilage_alert'
        ? evt.message
        : evt.type === 'alert_created'
        ? `New buyer alert: ${evt.itemName} (${evt.quantityKg} kg)`
        : evt.type === 'quote_created' || evt.type === 'quote_updated'
        ? `Quote update: ${evt.quoteId} (${evt.status || 'new'})`
        : evt.type === 'order_created'
        ? `New POS order ${evt.orderId} by ${evt.buyerName}`
        : '';
    if (label) {
      setLiveToast(label);
      setTimeout(() => setLiveToast(''), 4500);
    }
  });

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
    setWeatherLoading(true);
    fetchLiveWeather(locationState.lat, locationState.lon)
      .then((w) => {
        if (!cancelled) setWeather(w);
      })
      .finally(() => {
        if (!cancelled) setWeatherLoading(false);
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
    setMobileDrawerOpen(false);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F6F8F6] flex flex-col items-center justify-center p-6">
        <FieldBackdrop />
        <div className="cw-card rounded-2xl p-8 w-full max-w-sm flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#15803D] text-white flex items-center justify-center shadow-sm">
            <Sprout className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="text-center space-y-1">
            <div className="font-bold text-lg text-[#0F1F16]">Loading cropWise</div>
            <div className="text-xs text-[#73857A]">Verifying session &amp; syncing field weather</div>
          </div>
          <div className="w-full space-y-2 pt-1">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-3/4 mx-auto" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        t={t}
        lang={lang}
        onChangeLang={handleChangeLang}
        locationState={locationState}
        weather={weather}
        weatherLoading={weatherLoading}
        onSelectLocation={(loc) => setLocationState(loc)}
        onUseGps={handleUseGps}
        onLogin={handleLogin}
        onRegister={handleRegister}
        loading={loginLoading}
        error={loginError}
      />
    );
  }

  const activePortal = user.role === 'admin' ? adminView : user.role;

  const portalNavItems =
    user.role === 'admin'
      ? [
          { id: 'admin', label: 'Admin Monitor', sub: 'Oversight & audit', icon: ShieldCheck },
          { id: 'farmer', label: 'Farmer Hub', sub: 'Spoilage & split', icon: Sprout },
          { id: 'buyer', label: 'Buyer POS', sub: 'Direct catalog', icon: Store },
        ]
      : activePortal === 'farmer'
      ? [{ id: 'farmer', label: 'Decision Hub', sub: 'Harvest & spoilage', icon: Sprout }]
      : [{ id: 'buyer', label: 'Marketplace POS', sub: 'Direct procurement', icon: Store }];

  const portalBadgeMap = {
    farmer: 'bg-[#ECFDF3] text-[#166534] border-[#BBF7D0]',
    buyer: 'bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]',
    admin: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  };

  const renderSidebarBody = (isMobile = false) => {
    const compact = !isMobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full justify-between gap-6">
        {/* Top Section: Brand + Navigation + Compact Telemetry */}
        <div className="space-y-6">
          {/* Logo Header */}
          <div className={`flex items-center ${compact ? 'justify-center' : 'justify-between'} gap-2 px-1`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Sprout className="w-5 h-5" aria-hidden="true" />
              </div>
              {!compact && (
                <div className="min-w-0">
                  <div className="font-bold text-lg leading-none text-[#0F1F16] truncate">{t.brand}</div>
                  <div className="text-[11px] font-medium text-[#73857A] mt-0.5 truncate">Climate Agri OS</div>
                </div>
              )}
            </div>
            {isMobile && (
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="focus-ring p-2 rounded-lg text-[#52665A] hover:bg-[#F1F5F1] hover:text-[#0F1F16] transition"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Navigation Links */}
          <nav aria-label="Primary navigation" className="space-y-1">
            {!compact && (
              <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#73857A] mb-2">
                {user.role === 'admin' ? 'Portals' : 'Navigation'}
              </div>
            )}
            {portalNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePortal === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  aria-pressed={user.role === 'admin' ? isActive : undefined}
                  onClick={() => {
                    if (user.role === 'admin') setAdminView(item.id);
                    setMobileDrawerOpen(false);
                  }}
                  title={compact ? item.label : undefined}
                  className={`focus-ring relative w-full flex items-center ${
                    compact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
                  } rounded-xl text-left transition ${
                    isActive
                      ? 'bg-[#ECFDF3] text-[#166534] font-semibold'
                      : 'text-[#52665A] hover:bg-[#F6F8F6] hover:text-[#0F1F16] font-medium'
                  }`}
                >
                  {isActive && !compact && (
                    <span
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#15803D]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-[#15803D]' : 'text-[#73857A]'}`}
                    aria-hidden="true"
                  />
                  {!compact && (
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-tight truncate">{item.label}</span>
                      <span className="block text-[11px] text-[#73857A] font-normal truncate mt-0.5">
                        {item.sub}
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Single-Card Field Telemetry Widget (hides when collapsed) */}
          {!compact && (
            <div className="rounded-2xl border border-[#E2E8E2] bg-[#F6F8F6] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52665A] inline-flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${weatherLoading ? 'bg-[#D97706] animate-pulse' : 'bg-[#16A34A]'}`}
                    aria-hidden="true"
                  />
                  Field Telemetry
                </span>
                <span className="text-[11px] font-semibold text-[#15803D] truncate max-w-[92px]">
                  {locationState.shortName}
                </span>
              </div>

              {weatherLoading ? (
                <div className="grid grid-cols-3 gap-1.5">
                  <Skeleton className="h-11 rounded-lg" />
                  <Skeleton className="h-11 rounded-lg" />
                  <Skeleton className="h-11 rounded-lg" />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 text-center font-numeric tabular-nums">
                  <div className="bg-white rounded-lg border border-[#E2E8E2] py-1.5 px-1">
                    <div className="text-xs font-bold text-[#0F1F16]">{weather.temperature_c}°</div>
                    <div className="font-sans text-[10px] text-[#73857A]">Temp</div>
                  </div>
                  <div className="bg-white rounded-lg border border-[#E2E8E2] py-1.5 px-1">
                    <div className="text-xs font-bold text-[#0284C7]">{weather.humidity_pct}%</div>
                    <div className="font-sans text-[10px] text-[#73857A]">RH</div>
                  </div>
                  <div className="bg-white rounded-lg border border-[#E2E8E2] py-1.5 px-1">
                    <div className="text-xs font-bold text-[#D97706]">{weather.rain_prob}%</div>
                    <div className="font-sans text-[10px] text-[#73857A]">Rain</div>
                  </div>
                </div>
              )}

              <div className="font-mono text-[10px] text-[#73857A] flex items-center justify-between tabular-nums">
                <span>{Number(locationState.lat).toFixed(3)}°N</span>
                <span>{Number(locationState.lon).toFixed(3)}°E</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Section: Language, User Profile Chip, Subtle Sign Out, Collapse Toggle */}
        <div className="space-y-3 pt-4 border-t border-[#E2E8E2]">
          {!compact ? (
            <label className="flex items-center gap-2 cw-input rounded-xl px-3 py-2">
              <Globe className="w-3.5 h-3.5 text-[#52665A] shrink-0" aria-hidden="true" />
              <select
                value={lang}
                onChange={(e) => handleChangeLang(e.target.value)}
                aria-label="Language"
                className="bg-transparent text-xs font-semibold text-[#0F1F16] outline-none flex-1 min-w-0"
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <select
              value={lang}
              onChange={(e) => handleChangeLang(e.target.value)}
              aria-label="Language"
              className="w-full cw-input rounded-xl px-1 py-2 text-[10px] font-bold text-center"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code.toUpperCase()}
                </option>
              ))}
            </select>
          )}

          {/* Profile Chip */}
          <div className={`flex items-center ${compact ? 'justify-center' : 'gap-2.5 px-1'}`}>
            <div className="w-9 h-9 rounded-full bg-[#ECFDF3] border border-[#BBF7D0] text-[#166534] font-bold text-sm flex items-center justify-center shrink-0">
              {(user.name || 'U').slice(0, 1).toUpperCase()}
            </div>
            {!compact && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#0F1F16] truncate">{user.name}</div>
                <div className="font-mono text-[10px] text-[#73857A] truncate">
                  {user.userId} • @{user.username || user.userId.toLowerCase()}
                </div>
              </div>
            )}
          </div>

          {/* Subtle Sign Out Button */}
          <button
            type="button"
            onClick={handleLogout}
            aria-label={t.nav.logout}
            title={compact ? t.nav.logout : undefined}
            className={`focus-ring w-full ${
              compact ? 'p-2 justify-center' : 'px-3 py-2 justify-start gap-2'
            } rounded-xl text-xs font-semibold text-[#52665A] hover:text-[#DC2626] hover:bg-[#FEE2E2]/50 flex items-center transition`}
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!compact && <span>{t.nav.logout}</span>}
          </button>

          {!isMobile && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
              className="focus-ring w-full py-2 px-3 rounded-xl bg-[#F6F8F6] hover:bg-[#ECFDF3] text-[#52665A] hover:text-[#166534] text-[11px] font-semibold flex items-center justify-center gap-2 transition border border-[#E2E8E2]"
            >
              {compact ? (
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <>
                  <PanelLeftClose className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Collapse Sidebar</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-[#0F1F16] flex">
      <FieldBackdrop />

      {/* Desktop Fixed Left Sidebar (lg+) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white border-r border-[#E2E8E2] p-4 transition-[width] duration-200 ease-out z-30 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-[#0F1F16]/35 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-white border-r border-[#E2E8E2] p-4 overflow-y-auto cw-scroll shadow-xl cw-drawer-in">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Mobile Compact Header (< lg) */}
        <header className="lg:hidden sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#E2E8E2]">
          <div className="h-16 px-3 sm:px-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="focus-ring p-2 rounded-xl text-[#0F1F16] hover:bg-[#F1F5F1] transition shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="w-8 h-8 rounded-lg bg-[#15803D] text-white flex items-center justify-center shrink-0">
                <Sprout className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-base text-[#0F1F16] block leading-none">{t.brand}</span>
                <span className="font-mono text-[10px] text-[#73857A] block mt-0.5 truncate">{user.userId}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label="Toggle location search"
                className={`focus-ring px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition ${
                  mobileSearchOpen
                    ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#166534]'
                    : 'bg-[#F6F8F6] border-[#E2E8E2] text-[#0F1F16]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                <span className="max-w-[78px] truncate">{locationState.shortName}</span>
              </button>
              <button
                type="button"
                onClick={handleUseGps}
                aria-label={t.nav.gps}
                className="focus-ring p-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white transition"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mobile Expandable Location Search */}
          {mobileSearchOpen && (
            <div className="px-3 pb-2.5 border-t border-[#E2E8E2] pt-2.5 bg-white">
              <div className="relative">
                <form onSubmit={handleCitySearch} className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-1.5 cw-input rounded-xl px-3 py-2">
                    <Search className="w-3.5 h-3.5 text-[#73857A] shrink-0" aria-hidden="true" />
                    <input
                      type="text"
                      value={cityQuery}
                      onChange={(e) => setCityQuery(e.target.value)}
                      placeholder={t.nav.searchCity}
                      className="bg-transparent text-xs text-[#0F1F16] placeholder-[#73857A] outline-none flex-1 min-w-0"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searchingCity}
                    className="focus-ring px-3 py-2 rounded-xl cw-btn-primary text-xs shrink-0"
                  >
                    {searchingCity ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Find'}
                  </button>
                </form>

                {cityResults.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E2E8E2] rounded-xl shadow-lg divide-y divide-[#E2E8E2] max-h-48 overflow-y-auto z-50">
                    {cityResults.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setLocationState(c);
                          setCityResults([]);
                          setCityQuery('');
                          setMobileSearchOpen(false);
                        }}
                        className="w-full text-left px-3 py-2.5 text-xs text-[#0F1F16] hover:bg-[#ECFDF3] flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{c.locationName}</span>
                        <span className="font-mono text-[10px] text-[#73857A] shrink-0">
                          {c.lat.toFixed(2)}, {c.lon.toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Compact Live Weather Strip + Admin Role Tabs */}
          <div className="px-3 pb-2.5 pt-1.5 space-y-2 border-t border-[#F1F5F1]">
            <div className="flex items-center gap-3 text-[11px] font-numeric tabular-nums overflow-x-auto no-scrollbar whitespace-nowrap">
              <span className="inline-flex items-center gap-1 text-[#15803D] font-sans font-semibold shrink-0">
                {weatherLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                )}
                Live
              </span>
              <span className="text-[#52665A] font-semibold shrink-0">{weather.temperature_c}°C</span>
              <span className="text-[#0284C7] font-semibold shrink-0">{weather.humidity_pct}% RH</span>
              <span className="text-[#D97706] font-semibold shrink-0">{weather.rain_prob}% rain</span>
            </div>

            {user.role === 'admin' && (
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'admin', label: 'Admin' },
                  { id: 'farmer', label: 'Farmer' },
                  { id: 'buyer', label: 'Buyer' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={adminView === tab.id}
                    onClick={() => setAdminView(tab.id)}
                    className={`focus-ring px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition text-center ${
                      adminView === tab.id
                        ? 'bg-[#15803D] text-white'
                        : 'bg-[#F1F5F1] text-[#52665A] hover:text-[#0F1F16]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Desktop Single-Row Clean Top Status Bar (lg+) */}
        <header className="hidden lg:flex sticky top-0 z-30 h-16 px-6 bg-white/95 backdrop-blur-md border-b border-[#E2E8E2] items-center justify-between gap-4">
          {/* Left: Farm ID Badge + User Name */}
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full border shrink-0 ${
                portalBadgeMap[activePortal] || portalBadgeMap.farmer
              }`}
            >
              {user.userId} • {user.role.toUpperCase()}
            </span>
            <span className="text-sm font-semibold text-[#0F1F16] truncate">{user.name}</span>
            <span
              className={`hidden xl:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                sseConnected
                  ? 'bg-[#ECFDF3] text-[#166534] border-[#BBF7D0]'
                  : 'bg-[#F6F8F6] text-[#73857A] border-[#E2E8E2]'
              }`}
              title="Real-time SSE event stream status"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${sseConnected ? 'bg-[#16A34A]' : 'bg-[#73857A]'}`} aria-hidden="true" />
              {sseConnected ? 'Live Sync' : 'Syncing'}
            </span>
          </div>

          {/* Right: Location Search + Use GPS + Live Open-Meteo Pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <form
                onSubmit={handleCitySearch}
                className="flex items-center gap-1.5 cw-input rounded-xl px-3 py-1.5"
              >
                <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={locationState.shortName || t.nav.searchCity}
                  className="bg-transparent text-xs text-[#0F1F16] placeholder-[#73857A] outline-none w-32"
                />
                <button
                  type="submit"
                  className="focus-ring text-[#73857A] hover:text-[#15803D] p-0.5 rounded"
                  aria-label="Search location"
                >
                  {searchingCity ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#15803D]" />
                  ) : (
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </form>

              {cityResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E2E8E2] rounded-xl shadow-lg divide-y divide-[#E2E8E2] max-h-52 overflow-y-auto z-50 w-72">
                  {cityResults.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setLocationState(c);
                        setCityResults([]);
                        setCityQuery('');
                      }}
                      className="w-full text-left px-3.5 py-2.5 text-xs text-[#0F1F16] hover:bg-[#ECFDF3] flex items-center justify-between gap-2 transition"
                    >
                      <span className="truncate">{c.locationName}</span>
                      <span className="font-mono text-[10px] text-[#73857A] shrink-0">
                        {c.lat.toFixed(2)}, {c.lon.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleUseGps}
              className="focus-ring px-3 py-1.5 rounded-xl cw-btn-primary text-xs inline-flex items-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.gps}</span>
            </button>

            <div
              className="inline-flex items-center gap-2.5 rounded-xl border border-[#E2E8E2] bg-[#F6F8F6] px-3 py-1.5 text-xs font-numeric tabular-nums"
              title={`Weather telemetry source: ${weather.source}`}
            >
              <span className="inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold text-[#166534] pr-2 border-r border-[#E2E8E2]">
                {weatherLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                )}
                <span className="hidden xl:inline">{weather.source}</span>
                <span className="xl:hidden">Live</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[#0F1F16] font-semibold">
                <Thermometer className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                {weather.temperature_c}°C
              </span>
              <span className="inline-flex items-center gap-1 text-[#0284C7] font-semibold">
                <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                {weather.humidity_pct}%
              </span>
              <span className="inline-flex items-center gap-1 text-[#52665A] font-semibold">
                <CloudRain className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                {weather.rain_prob}%
              </span>
            </div>
          </div>
        </header>

        {/* Active Role-Guarded Portal */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-5 sm:py-6">
          {liveToast && (
            <div className="mb-4 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] px-4 py-2.5 text-xs font-semibold text-[#166534] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" aria-hidden="true" />
                {liveToast}
              </span>
              <button type="button" onClick={() => setLiveToast('')} className="text-[#166534] hover:opacity-70">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {activePortal === 'farmer' && (
            <FarmerDashboard
              user={user}
              t={t}
              lang={lang}
              locationState={locationState}
              weather={weather}
              liveTick={liveTick}
            />
          )}
          {activePortal === 'buyer' && (
            <BuyerMarketplace
              user={user}
              t={t}
              lang={lang}
              locationState={locationState}
              liveTick={liveTick}
            />
          )}
          {activePortal === 'admin' && <AdminDashboard user={user} t={t} liveTick={liveTick} />}
        </main>

        {/* Clean Multi-Column Light Footer */}
        <footer className="w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 pb-24 lg:pb-8 pt-2">
          <div className="cw-card rounded-2xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#15803D] text-white flex items-center justify-center shrink-0">
                  <Sprout className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className="font-bold text-base text-[#0F1F16]">{t.brand}</span>
              </div>
              <p className="text-[#52665A] leading-relaxed">
                Climate-resilient post-harvest intelligence, spoilage alerts, and direct farm-to-business trade powered by live weather telemetry.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                Active Location
              </div>
              <div className="text-[#0F1F16] font-semibold truncate">{locationState.locationName}</div>
              <div className="font-mono text-[11px] text-[#73857A] tabular-nums">
                {Number(locationState.lat).toFixed(4)}°N, {Number(locationState.lon).toFixed(4)}°E
              </div>
              <div className="text-[11px] text-[#0284C7] font-medium">{weather.source}</div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Platform Modules
              </div>
              <ul className="space-y-1 text-[#52665A]">
                <li>47-Crop Multilingual Catalog</li>
                <li>70/30 Smart Split-Batch Engine</li>
                <li>Plan B Spoilage Rescue Routing</li>
                <li>Zero-Broker Direct Buyer POS</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D] flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                Session &amp; Locale
              </div>
              <div className="text-[#52665A]">
                Portal: <span className="font-semibold text-[#0F1F16] capitalize">{activePortal}</span>
              </div>
              <div className="text-[#52665A]">
                Languages: <span className="text-[#73857A]">EN · MR · HI · GU · TA · TE</span>
              </div>
              <div className="pt-1 font-mono text-[10px] text-[#73857A]">
                © {new Date().getFullYear()} cropWise
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Multilingual Voice Assistant */}
      <VoiceAssistant t={t} lang={lang} locationState={locationState} weather={weather} />
    </div>
  );
}
