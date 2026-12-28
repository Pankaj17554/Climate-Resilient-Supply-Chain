import React, { useState } from 'react';
import {
  Sprout,
  ShieldCheck,
  Store,
  MapPin,
  Navigation,
  AlertCircle,
  Eye,
  EyeOff,
  Search,
  Sparkles,
  ChevronDown,
  Thermometer,
  Droplets,
  CloudRain,
  Globe,
  TrendingUp,
  Layers,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { LANGUAGE_LIST } from '../locales';
import { searchLocations } from '../data/locationService';
import terraceFieldImg from '../assets/terrace-field.jpg';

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
  weather,
  weatherLoading = false,
  onSelectLocation,
  onUseGps,
  onLogin,
  onRegister,
  loading,
  error,
}) {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('farmer');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('ramesh');
  const [password, setPassword] = useState('farmer123');
  const [phone, setPhone] = useState('');
  const [buyerType, setBuyerType] = useState('Hotel & Restaurant');
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoMenu, setShowDemoMenu] = useState(false);

  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [showLocationSearch, setShowLocationSearch] = useState(false);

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

  const liveWeather = weather || {
    temperature_c: 29.4,
    humidity_pct: 66,
    rain_prob: 18,
    source: 'Open-Meteo Live',
  };

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-[#0F1F16] flex flex-col justify-between">
      {/* Top Light Utility Bar */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5">
        <div className="cw-card rounded-2xl px-3.5 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-lg text-[#0F1F16] tracking-tight">{t.brand}</span>
              <span className="hidden md:inline text-xs text-[#73857A] ml-2.5 border-l border-[#E2E8E2] pl-2.5">
                {t.tagline}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <div className="flex items-center gap-1.5 cw-input rounded-full px-3 py-1.5 text-xs font-medium">
                <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setShowLocationSearch((v) => !v)}
                  className="truncate max-w-[110px] sm:max-w-[180px] text-[#0F1F16] hover:text-[#15803D] font-semibold transition"
                  title="Change city or village"
                >
                  {locationState.shortName || locationState.locationName}
                </button>
                <button
                  type="button"
                  onClick={onUseGps}
                  className="ml-1 px-2.5 py-0.5 rounded-full cw-btn-primary text-[11px] flex items-center gap-1 shrink-0"
                >
                  <Navigation className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>{t.nav.gps}</span>
                </button>
              </div>

              {showLocationSearch && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white border border-[#E2E8E2] rounded-2xl shadow-lg p-3 z-50">
                  <form onSubmit={handleCitySearch} className="flex gap-1.5">
                    <input
                      type="text"
                      value={cityQuery}
                      onChange={(e) => setCityQuery(e.target.value)}
                      placeholder={t.nav.searchCity}
                      className="flex-1 cw-input rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={searchingCity}
                      className="px-3 py-2 rounded-xl cw-btn-primary text-xs"
                    >
                      {searchingCity ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    </button>
                  </form>
                  {cityResults.length > 0 && (
                    <div className="mt-2 divide-y divide-[#E2E8E2] max-h-44 overflow-y-auto cw-scroll">
                      {cityResults.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onSelectLocation(c);
                            setCityResults([]);
                            setShowLocationSearch(false);
                          }}
                          className="w-full text-left py-2 px-2 text-xs text-[#0F1F16] hover:bg-[#ECFDF3] rounded-lg flex justify-between transition"
                        >
                          <span className="truncate">{c.locationName}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <label className="flex items-center gap-1.5 cw-input rounded-full px-3 py-1.5">
              <Globe className="w-3.5 h-3.5 text-[#52665A] shrink-0" aria-hidden="true" />
              <select
                value={lang}
                onChange={(e) => onChangeLang(e.target.value)}
                aria-label="Language"
                className="bg-transparent text-[#0F1F16] text-xs font-semibold outline-none"
              >
                {LANGUAGE_LIST.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </header>

      {/* Main Split-Screen Auth & Visual Showcase */}
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 7 Columns: Editorial Headline + Sunlit Terrace Photo Card + Live Telemetry */}
          <section className="lg:col-span-7 cw-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-5 overflow-hidden">
            <div className="relative rounded-xl overflow-hidden h-56 sm:h-72 lg:h-80">
              <img
                src={terraceFieldImg}
                alt="Sunlit green terraced agricultural fields"
                className="w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0F1F16]/80 via-[#0F1F16]/20 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-4 left-4 right-4 text-white space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 text-[#166534] text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                  Climate-Resilient Agri OS
                </div>
                <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                  Protect every harvest from heat, spoilage &amp; middlemen.
                </h1>
              </div>
            </div>

            <div className="space-y-4 px-1">
              <p className="text-sm text-[#52665A] leading-relaxed max-w-2xl">
                {t.login.subtitle} Real-time microclimate spoilage scoring, 70/30 smart split optimization, Plan B rescue processing, and direct farm-gate POS.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#E2E8E2] bg-[#F6F8F6] p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#52665A]">
                    <span>{locationState.shortName}</span>
                    {weatherLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 font-numeric text-sm font-bold tabular-nums">
                    <span className="inline-flex items-center gap-1 text-[#0F1F16]">
                      <Thermometer className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                      {liveWeather.temperature_c}°C
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#0284C7]">
                      <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                      {liveWeather.humidity_pct}%
                    </span>
                  </div>
                  <div className="text-[11px] text-[#73857A] inline-flex items-center gap-1">
                    <CloudRain className="w-3 h-3 text-[#0284C7]" aria-hidden="true" />
                    Rain {liveWeather.rain_prob}% • {liveWeather.source}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E2E8E2] bg-[#F6F8F6] p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#52665A]">
                    <span>Catalog</span>
                    <Layers className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                  </div>
                  <div className="font-numeric text-xl font-bold text-[#0F1F16] tabular-nums">47 Crops</div>
                  <div className="text-[11px] text-[#73857A]">6 languages + Voice AI</div>
                </div>

                <div className="rounded-xl border border-[#E2E8E2] bg-[#F6F8F6] p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#52665A]">
                    <span>Margin Edge</span>
                    <TrendingUp className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                  </div>
                  <div className="font-numeric text-xl font-bold text-[#15803D] tabular-nums">70 / 30</div>
                  <div className="text-[11px] text-[#73857A]">Smart split &amp; Plan B</div>
                </div>
              </div>
            </div>
          </section>

          {/* Right 5 Columns: Crisp White Auth Card */}
          <section className="lg:col-span-5 cw-card rounded-2xl p-6 sm:p-8 flex flex-col justify-center">
            <div className="space-y-5">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
                  {mode === 'login' ? 'Secure Access Portal' : 'Account Registration'}
                </div>
                <h2 className="text-2xl sm:text-[26px] font-bold text-[#0F1F16]">
                  {mode === 'login' ? t.login.welcome : t.login.register}
                </h2>
                <p className="text-xs text-[#52665A]">
                  {mode === 'login'
                    ? 'Sign in with your role credentials or pick a quick demo account.'
                    : 'Create a Farmer or Buyer account to access live marketplaces.'}
                </p>
              </div>

              {/* Segmented Role Tabs */}
              <div
                className={`grid gap-1 p-1 rounded-xl bg-[#F1F5F1] border border-[#E2E8E2] ${
                  mode === 'register' ? 'grid-cols-2' : 'grid-cols-3'
                }`}
                role="group"
                aria-label={t.login.selectRole}
              >
                {roleOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = role === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRole(opt.id)}
                      className={`focus-ring py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition ${
                        active
                          ? 'bg-white text-[#166534] shadow-xs border border-[#E2E8E2]'
                          : 'text-[#52665A] hover:text-[#0F1F16]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Quick Demo Dropdown */}
              {mode === 'login' && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowDemoMenu((v) => !v)}
                    className="focus-ring w-full py-2.5 px-4 rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] hover:bg-[#DCFCE7] text-[#166534] text-xs font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    <span>{t.login.quickDemo}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${showDemoMenu ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  {showDemoMenu && (
                    <div className="mt-2 rounded-xl border border-[#E2E8E2] bg-[#F6F8F6] p-1.5 space-y-1">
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
                              setShowDemoMenu(false);
                            }}
                            className={`focus-ring w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition ${
                              active
                                ? 'bg-[#15803D] text-white font-semibold'
                                : 'text-[#0F1F16] hover:bg-white'
                            }`}
                          >
                            <span className="flex items-center gap-2 font-semibold min-w-0">
                              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{cred.name}</span>
                            </span>
                            <span
                              className={`font-mono text-[10px] shrink-0 ${
                                active ? 'text-white/90' : 'text-[#73857A]'
                              }`}
                            >
                              {cred.username} / {cred.password}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center gap-3 mt-4">
                    <div className="h-px flex-1 bg-[#E2E8E2]" />
                    <span className="text-[11px] font-medium text-[#73857A]">or enter credentials</span>
                    <div className="h-px flex-1 bg-[#E2E8E2]" />
                  </div>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2 bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] px-3.5 py-2.5 rounded-xl text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-[#52665A]">
                        {t.login.nameLabel}
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t.login.namePlaceholder}
                        required
                        className="w-full cw-input rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    {role === 'buyer' ? (
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-[#52665A]">Buyer Category</label>
                        <select
                          value={buyerType}
                          onChange={(e) => setBuyerType(e.target.value)}
                          className="w-full cw-input rounded-xl px-3.5 py-2.5 text-sm"
                        >
                          <option value="Hotel & Restaurant">Hotel &amp; Restaurant</option>
                          <option value="Supermarket & Mall">Supermarket &amp; Mall</option>
                          <option value="Customer Society">Customer Society</option>
                          <option value="Wholesale Buyer">Wholesale Buyer</option>
                        </select>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-[#52665A]">Phone Number (Optional)</label>
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98..."
                          className="w-full cw-input rounded-xl px-3.5 py-2.5 text-sm"
                        />
                      </div>
                    )}
                  </>
                )}

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#52665A]">{t.login.usernameLabel}</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t.login.usernamePlaceholder}
                    required
                    autoComplete="username"
                    className="w-full cw-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#52665A]">{t.login.passwordLabel}</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.login.passwordPlaceholder}
                      required
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      className="w-full cw-input rounded-xl pl-3.5 pr-11 py-2.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 text-[#73857A] hover:text-[#0F1F16] p-1 rounded"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'login' && (
                  <div className="flex items-center justify-between text-xs text-[#73857A]">
                    <span>
                      Role: <strong className="text-[#0F1F16] capitalize">{role}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDemoMenu(true)}
                      className="font-semibold text-[#15803D] hover:text-[#166534] focus-ring rounded"
                    >
                      View demo passwords
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="focus-ring w-full py-3 rounded-xl text-sm cw-btn-primary flex items-center justify-center gap-2 mt-1"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{loading ? 'Verifying...' : mode === 'register' ? t.login.register : t.login.signIn}</span>
                  {!loading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                </button>
              </form>

              <p className="text-center text-xs text-[#52665A]">
                {mode === 'login' ? (
                  <>
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        if (role === 'admin') setRole('farmer');
                        setUsername('');
                        setPassword('');
                        setShowDemoMenu(false);
                      }}
                      className="font-bold text-[#15803D] hover:text-[#166534] focus-ring rounded"
                    >
                      Sign Up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setUsername('ramesh');
                        setPassword('farmer123');
                      }}
                      className="font-bold text-[#15803D] hover:text-[#166534] focus-ring rounded"
                    >
                      Log In
                    </button>
                  </>
                )}
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#73857A] border-t border-[#E2E8E2] pt-3">
          <span className="font-sans">{t.brand} • Climate-Resilient Agri Supply Chain</span>
          <span className="tabular-nums">
            {Number(locationState.lat).toFixed(3)}°N, {Number(locationState.lon).toFixed(3)}°E
          </span>
        </div>
      </footer>
    </div>
  );
}
