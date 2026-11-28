"use client";

import React, { useState } from "react";
import {
  Activity,
  BarChart3,
  Bot,
  Compass,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LocateFixed,
  Menu,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Sparkles,
  Sun,
  Moon,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import type { EnvironmentalDataset, NavTabId } from "@/types/aeris";
import { PRESET_CITIES } from "@/lib/services/environmental";
import { getAQIColorToken, formatTimestamp } from "@/lib/utils/aqi";

interface AerisShellProps {
  activeTab: NavTabId;
  onTabChange: (tab: NavTabId) => void;
  env: EnvironmentalDataset | null;
  loadingEnv: boolean;
  offlineMode: boolean;
  onToggleOffline: () => void;
  selectedLocation: { name: string; lat: number; lng: number };
  onSelectLocation: (loc: { name: string; lat: number; lng: number }) => void;
  onUseCurrentLocation: () => void;
  locatingGps: boolean;
  onRefreshEnv: () => void;
  onOpenAssistant: () => void;
  children: React.ReactNode;
}

export const NAV_ITEMS: {
  id: NavTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "twin", label: "AI Clean Air Twin", icon: Sparkles, badge: "Core" },
  { id: "map", label: "Exposure Map", icon: Compass },
  { id: "indoor", label: "Indoor Air Doctor", icon: Home },
  { id: "simulator", label: "What-If Simulator", icon: Sliders },
  { id: "community", label: "Community", icon: Users },
  { id: "family", label: "Family Dashboard", icon: HeartHandshake },
  { id: "insights", label: "Insights & Reports", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

export function AerisShell({
  activeTab,
  onTabChange,
  env,
  loadingEnv,
  offlineMode,
  onToggleOffline,
  selectedLocation,
  onSelectLocation,
  onUseCurrentLocation,
  locatingGps,
  onRefreshEnv,
  onOpenAssistant,
  children,
}: AerisShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    { name: string; latitude: number; longitude: number; country: string }[]
  >([]);
  const [searching, setSearching] = useState(false);

  const aqi = env?.current.aqi ?? 0;
  const aqiToken = getAQIColorToken(aqi);

  const handleSearchCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(searchQuery.trim())}`
      );
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data.results ?? []);
      }
    } finally {
      setSearching(false);
    }
  };

  const renderNavList = (onSelect?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              onTabChange(item.id);
              onSelect?.();
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
              isActive
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shadow-[0_0_20px_-8px_rgba(16,185,129,0.5)]"
                : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent"
            }`}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={`w-4 h-4 ${
                  isActive ? "text-emerald-400" : "text-slate-400"
                }`}
              />
              <span>{item.label}</span>
            </span>
            {item.badge && (
              <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/25">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#060b14] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#080f1c]/95 border-r border-white/[0.07] backdrop-blur-xl z-30">
        <div className="px-5 py-5 border-b border-white/[0.07] flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/30 to-cyan-500/20 border border-emerald-400/30 flex items-center justify-center">
            <Activity className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="font-semibold tracking-tight text-slate-100 flex items-center gap-1.5">
              IRIS <span className="text-emerald-400">AI</span>
            </div>
            <p className="text-[11px] text-slate-400">Clean Air Intelligence</p>
          </div>
        </div>

        {renderNavList()}

        <div className="p-4 border-t border-white/[0.07] space-y-2.5">
          <button
            onClick={onOpenAssistant}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-500/30 text-emerald-200 text-sm font-medium transition-all"
          >
            <Bot className="w-4 h-4 text-emerald-300" />
            Ask IRIS Assistant
          </button>
          <p className="text-[11px] text-slate-500 text-center">
            Make every breath count.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#080f1c] border-r border-white/10 flex flex-col h-full z-10">
            <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Activity className="w-5 h-5 text-emerald-400" />
                <span className="font-semibold text-slate-100">
                  IRIS <span className="text-emerald-400">AI</span>
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavList(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-[#060b14]/85 backdrop-blur-xl border-b border-white/[0.07]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-white/[0.04] border border-white/10 text-slate-300"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Preset City Selector */}
              <select
                value={
                  PRESET_CITIES.some((c) => c.name === selectedLocation.name)
                    ? selectedLocation.name
                    : "__custom__"
                }
                onChange={(e) => {
                  const found = PRESET_CITIES.find(
                    (c) => c.name === e.target.value
                  );
                  if (found) {
                    onSelectLocation({
                      name: found.name,
                      lat: found.latitude,
                      lng: found.longitude,
                    });
                  }
                }}
                className="bg-[#0d1628] border border-white/10 rounded-xl px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500/50"
                aria-label="Select monitoring city"
              >
                {!PRESET_CITIES.some(
                  (c) => c.name === selectedLocation.name
                ) && (
                  <option value="__custom__">{selectedLocation.name}</option>
                )}
                {PRESET_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}, {c.region}
                  </option>
                ))}
              </select>

              {/* GPS Current Location Button */}
              <button
                onClick={onUseCurrentLocation}
                disabled={locatingGps || offlineMode}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-200 text-xs font-medium disabled:opacity-40 transition-colors"
                title="Use your live GPS current location"
              >
                <LocateFixed
                  className={`w-3.5 h-3.5 ${locatingGps ? "animate-pulse" : ""}`}
                />
                <span>{locatingGps ? "Locating..." : "Current Location"}</span>
              </button>

              {/* Search Any City Toggle */}
              <button
                onClick={() => setSearchOpen((v) => !v)}
                className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 transition-colors"
                title="Search any city worldwide"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                onClick={onRefreshEnv}
                disabled={loadingEnv || offlineMode}
                className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-300 disabled:opacity-40 transition-colors"
                title="Refresh live environmental data"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingEnv ? "animate-spin text-emerald-400" : ""}`}
                />
              </button>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {env && (
                <div
                  className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-medium ${aqiToken.badgeBg} ${aqiToken.badgeText} ${aqiToken.badgeBorder}`}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: aqiToken.accentHex }}
                  />
                  <span>AQI {env.current.aqi}</span>
                  <span className="hidden sm:inline opacity-80">
                    • {env.current.category}
                  </span>
                </div>
              )}

              {env && !env.current.isDemoData && !offlineMode && (
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                  Live Data
                </span>
              )}

              {env?.current.isDemoData && !offlineMode && (
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25">
                  Demo Fallback
                </span>
              )}

              <button
                onClick={onToggleOffline}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  offlineMode
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                    : "bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/[0.08]"
                }`}
                title="Simulate or manage Offline Emergency Mode"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {offlineMode ? "Offline Active" : "Offline Mode"}
                </span>
              </button>

              <button
                onClick={onOpenAssistant}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition-all"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Q&A Guide</span>
              </button>
            </div>
          </div>

          {/* Worldwide City Search Bar */}
          {searchOpen && (
            <div className="border-t border-white/[0.07] bg-[#080f1c] px-4 sm:px-6 py-3">
              <div className="max-w-7xl mx-auto space-y-2">
                <form onSubmit={handleSearchCity} className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search any city or town worldwide (e.g., Tokyo, Lahore, Paris, Mumbai)..."
                    className="flex-1 rounded-xl bg-[#060b14] border border-white/10 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/50"
                  />
                  <button
                    type="submit"
                    disabled={searching}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
                  >
                    {searching ? "Searching..." : "Search"}
                  </button>
                </form>

                {searchResults.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {searchResults.map((r, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          onSelectLocation({
                            name: r.name,
                            lat: r.latitude,
                            lng: r.longitude,
                          });
                          setSearchOpen(false);
                          setSearchResults([]);
                          setSearchQuery("");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-emerald-500/20 border border-white/10 text-xs text-slate-200 transition-colors"
                      >
                        {r.name} ({r.country})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Offline Emergency Banner */}
          {offlineMode && (
            <div className="bg-rose-950/60 border-t border-rose-500/30 px-4 sm:px-6 py-2">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-rose-200">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>
                    <strong>Offline Emergency Mode:</strong> Showing cached
                    environmental readings (last synced{" "}
                    {env?.current.cachedAt
                      ? formatTimestamp(env.current.cachedAt)
                      : env?.current.recordedAt
                        ? formatTimestamp(env.current.recordedAt)
                        : "previously"}
                    ). Cached data is NOT live. Preloaded safety guidance remains
                    active.
                  </span>
                </div>
                <button
                  onClick={onToggleOffline}
                  className="underline text-rose-100 hover:text-white font-medium"
                >
                  Reconnect & Sync
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Page Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
