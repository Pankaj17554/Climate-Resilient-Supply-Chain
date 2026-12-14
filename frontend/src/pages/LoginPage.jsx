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

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-3 sm:p-6 md:p-8"
      style={{
        background: 'radial-gradient(circle at 50% 20%, #0d3515 0%, #061c0b 55%, #041307 100%)',
      }}
    >
      {/* Subtle Top Utility Strip over the Dark Green Frame */}
      <div className="max-w-5xl w-full flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
        <div className="flex items-center gap-2 text-white">
          <div className="w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shadow">
            <Sprout className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-base tracking-tight">{t.brand}</span>
          <span className="hidden sm:inline text-xs text-emerald-200/70">• {t.tagline}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <div className="flex items-center gap-1.5 bg-white/10 border border-white/15 text-emerald-100 rounded-full px-3 py-1 text-[11px] font-semibold">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <button
                type="button"
                onClick={() => setShowLocationSearch((v) => !v)}
                className="truncate max-w-[130px] sm:max-w-[200px] hover:text-white cursor-pointer"
                title="Change city or village"
              >
                {locationState.shortName || locationState.locationName}
              </button>
              <button
                type="button"
                onClick={onUseGps}
                className="ml-1 px-2 py-0.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 cursor-pointer"
              >
                <Navigation className="w-2.5 h-2.5" />
                <span>{t.nav.gps}</span>
              </button>
            </div>

            {showLocationSearch && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-50 text-slate-900">
                <form onSubmit={handleCitySearch} className="flex gap-1.5">
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder={t.nav.searchCity}
                    className="flex-1 bg-slate-100 rounded-xl px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-green-600"
                  />
                  <button
                    type="submit"
                    disabled={searchingCity}
                    className="px-2.5 py-1.5 rounded-xl bg-green-700 text-white text-xs font-bold cursor-pointer"
                  >
                    {searchingCity ? '...' : <Search className="w-3.5 h-3.5" />}
                  </button>
                </form>
                {cityResults.length > 0 && (
                  <div className="mt-2 divide-y divide-slate-100 max-h-40 overflow-y-auto">
                    {cityResults.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          onSelectLocation(c);
                          setCityResults([]);
                          setShowLocationSearch(false);
                        }}
                        className="w-full text-left py-1.5 px-2 text-xs hover:bg-emerald-50 rounded-lg flex justify-between cursor-pointer"
                      >
                        <span className="truncate">{c.locationName}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <select
            value={lang}
            onChange={(e) => onChangeLang(e.target.value)}
            aria-label="Language"
            className="bg-white/10 border border-white/15 text-white rounded-full px-3 py-1 text-[11px] font-bold outline-none cursor-pointer"
          >
            {LANGUAGE_LIST.map((l) => (
              <option key={l.code} value={l.code} className="text-slate-900">
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Split White Card (Reference Style) */}
      <main className="max-w-5xl w-full bg-white rounded-[28px] sm:rounded-[34px] p-3.5 sm:p-5 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.75)] grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Left: Crisp White Login / Register Form */}
        <div className="lg:col-span-6 flex flex-col justify-center px-3 py-3 sm:px-8 sm:py-6 text-slate-900">
          <div className="max-w-sm w-full mx-auto space-y-4">
            {/* Heading */}
            <div className="text-center space-y-1">
              <h2 className="font-display text-3xl sm:text-[34px] font-bold text-slate-900">
                {mode === 'login' ? 'Welcome Back !!' : t.login.register}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {mode === 'login' ? 'Please enter your details' : t.login.subtitle}
              </p>
            </div>

            {/* Role Selector Pills */}
            <div className={`grid gap-1.5 ${mode === 'register' ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {roleOptions.map((opt) => {
                const Icon = opt.icon;
                const active = role === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRole(opt.id)}
                    className={`py-1.5 px-2.5 rounded-full border text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                      active
                        ? 'bg-emerald-50 text-green-800 border-green-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Demo Account Pill (like "Log In with Apple" in reference) */}
            {mode === 'login' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowDemoMenu((v) => !v)}
                  className="w-full py-2.5 px-5 rounded-full border border-slate-400/80 hover:border-slate-700 bg-white text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-green-700" />
                  <span>Quick Demo Accounts</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDemoMenu ? 'rotate-180' : ''}`} />
                </button>

                {showDemoMenu && (
                  <div className="mt-2 bg-slate-50 border border-slate-200 rounded-2xl p-2 space-y-1 shadow-lg">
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
                          className={`w-full text-left px-3 py-1.5 rounded-xl text-xs flex items-center justify-between transition cursor-pointer ${
                            active ? 'bg-green-700 text-white' : 'hover:bg-white text-slate-800'
                          }`}
                        >
                          <span className="flex items-center gap-2 font-bold">
                            <Icon className="w-3.5 h-3.5" />
                            {cred.name}
                          </span>
                          <span className={`font-mono text-[10px] ${active ? 'text-green-100' : 'text-slate-500'}`}>
                            {cred.username} / {cred.password}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Thin "or" divider */}
                <div className="flex items-center gap-3 mt-4">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-medium text-slate-400">or</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 bg-rose-50 border border-rose-300 text-rose-800 px-3.5 py-2.5 rounded-2xl text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'register' && (
                <>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.login.nameLabel}
                    required
                    className="w-full rounded-full border border-slate-400/80 px-5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20"
                  />
                  {role === 'buyer' ? (
                    <select
                      value={buyerType}
                      onChange={(e) => setBuyerType(e.target.value)}
                      className="w-full rounded-full border border-slate-400/80 px-5 py-2.5 text-sm text-slate-800 bg-white outline-none focus:border-green-700"
                    >
                      <option value="Hotel & Restaurant">Hotel & Restaurant</option>
                      <option value="Supermarket & Mall">Supermarket & Mall</option>
                      <option value="Customer Society">Customer Society</option>
                      <option value="Wholesale Buyer">Wholesale Buyer</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone Number (Optional)"
                      className="w-full rounded-full border border-slate-400/80 px-5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20"
                    />
                  )}
                </>
              )}

              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t.login.usernameLabel}
                required
                autoComplete="username"
                className="w-full rounded-full border border-slate-400/80 px-5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20"
              />

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.login.passwordLabel}
                  required
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="w-full rounded-full border border-slate-400/80 pl-5 pr-11 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {mode === 'login' && (
                <div className="flex items-center justify-between px-2 text-[11px] text-slate-400">
                  <span>Role: <strong className="text-slate-600 capitalize">{role}</strong></span>
                  <button
                    type="button"
                    onClick={() => setShowDemoMenu(true)}
                    className="hover:text-green-700 cursor-pointer"
                  >
                    View demo passwords
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full text-sm font-bold tracking-wide text-white shadow-lg shadow-green-700/30 bg-gradient-to-b from-[#35b628] via-[#1f9113] to-[#126c0a] hover:brightness-105 active:scale-[0.99] transition cursor-pointer mt-1"
              >
                {loading ? 'Verifying...' : mode === 'register' ? t.login.register : 'Log In'}
              </button>
            </form>

            {/* Bottom Switcher */}
            <p className="text-center text-xs text-slate-500 pt-1">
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
                    className="font-extrabold text-green-700 hover:text-green-800 cursor-pointer"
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
                    className="font-extrabold text-green-700 hover:text-green-800 cursor-pointer"
                  >
                    Log In
                  </button>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right: Lush Terraced Farm Artwork Panel */}
        <div className="lg:col-span-6 relative rounded-[22px] sm:rounded-[26px] overflow-hidden h-48 sm:h-64 lg:h-auto lg:min-h-[540px] order-first lg:order-last shadow-inner">
          <img
            src={terraceFieldImg}
            alt="Sunlit terraced agricultural fields"
            className="w-full h-full object-cover object-center transition-transform duration-1000 hover:scale-105"
          />
        </div>
      </main>
    </div>
  );
}
