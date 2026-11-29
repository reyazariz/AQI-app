"use client";

import React, { useEffect, useRef, useState } from "react";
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
  User,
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

interface NavGroup {
  group: string;
  items: {
    id: NavTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    group: "Intelligence",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "twin", label: "AI Clean Air Twin", icon: Sparkles, badge: "Core" },
      { id: "map", label: "Exposure Map", icon: Compass },
    ],
  },
  {
    group: "Diagnostics & Modeling",
    items: [
      { id: "indoor", label: "Indoor Air Doctor", icon: Home },
      { id: "simulator", label: "What-If Simulator", icon: Sliders },
      { id: "insights", label: "Insights & Reports", icon: BarChart3 },
    ],
  },
  {
    group: "Household & Community",
    items: [
      { id: "family", label: "Family Dashboard", icon: HeartHandshake },
      { id: "community", label: "Community", icon: Users },
    ],
  },
  {
    group: "System",
    items: [{ id: "settings", label: "Settings", icon: Settings }],
  },
];

const PAGE_META: Record<NavTabId, { title: string; subtitle: string }> = {
  overview: {
    title: "Live Environmental Overview",
    subtitle: "Real-time air quality telemetry, pollutant breakdown, and tailored daily guidance",
  },
  twin: {
    title: "AI Clean Air Twin",
    subtitle: "Adaptive morning-to-night household schedule calibrated to local conditions",
  },
  map: {
    title: "Personal Exposure Map",
    subtitle: "Regional monitoring stations and OSRM route exposure comparison",
  },
  indoor: {
    title: "Indoor Air Doctor",
    subtitle: "Room-level CADR sizing, ventilation advice, and pollutant source diagnostics",
  },
  simulator: {
    title: "What-If Emissions Simulator",
    subtitle: "Model household and neighbourhood clean-air scenario outcomes",
  },
  community: {
    title: "Community Clean Air Network",
    subtitle: "Moderated local reports, neighbourhood challenges, and participation leaderboard",
  },
  family: {
    title: "Family Sustainability Tracker",
    subtitle: "Household clean-air score, member roles, and verified action log",
  },
  insights: {
    title: "Analytics & Reports",
    subtitle: "Historical trends, category breakdowns, and exportable audit summaries",
  },
  settings: {
    title: "Platform Settings",
    subtitle: "AI assistant API connections, data sources, and offline controls",
  },
};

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
  const mobileDrawerRef = useRef<HTMLElement | null>(null);
  const previouslyFocusedMobileRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      previouslyFocusedMobileRef.current = document.activeElement;
    }

    const timer = setTimeout(() => {
      const drawer = mobileDrawerRef.current;
      if (!drawer) return;
      const focusables = drawer.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length > 0) {
        focusables[0].focus();
      }
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMobileMenuOpen(false);
        return;
      }
      if (e.key === "Tab") {
        const drawer = mobileDrawerRef.current;
        if (!drawer) return;
        const elements = drawer.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (elements.length === 0) return;
        const first = elements[0];
        const last = elements[elements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocusedMobileRef.current?.focus();
    };
  }, [mobileMenuOpen]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    { name: string; latitude: number; longitude: number; country: string }[]
  >([]);
  const [searching, setSearching] = useState(false);

  const aqi = env?.current.aqi ?? 0;
  const aqiToken = getAQIColorToken(aqi);
  const pageMeta = PAGE_META[activeTab];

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
    <nav className="flex-1 space-y-5 px-3.5 py-4 overflow-y-auto" aria-label="Primary Navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.group} className="space-y-1">
          <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]/80">
            {group.group}
          </div>
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  onSelect?.();
                }}
                aria-current={isActive ? "page" : undefined}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-[#DCEEFF] text-[#102A43] border border-[#9CCBEE] shadow-xs"
                    : "text-[#64748B] hover:text-[#17365D] hover:bg-[#EDF2F7]/70 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-[#17365D]" : "text-[#64748B]"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-white text-[#17365D] border border-[#D9E8F5]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFD] text-[#102A43]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 liquid-glass-nav border-r border-[#D9E8F5] z-30">
        <div className="px-5 py-5 border-b border-[#D9E8F5] flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#DCEEFF] border border-[#9CCBEE] flex items-center justify-center shadow-xs">
            <Activity className="w-5 h-5 text-[#17365D]" />
          </div>
          <div>
            <div className="font-semibold tracking-tight text-[#102A43] flex items-center gap-1.5">
              IRIS <span className="text-[#17365D] font-medium">Intelligence</span>
            </div>
            <p className="text-[11px] text-[#64748B]">Clean Air Platform</p>
          </div>
        </div>

        {renderNavList()}

        {/* Profile & Assistant Footer */}
        <div className="p-3.5 border-t border-[#D9E8F5] space-y-2.5 bg-[#EDF2F7]/50">
          <button
            onClick={onOpenAssistant}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl liquid-btn-primary text-sm font-medium"
          >
            <Bot className="w-4 h-4" />
            Ask IRIS Assistant
          </button>

          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/85 border border-[#D9E8F5] shadow-xs">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#DCEEFF] flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5 text-[#17365D]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#102A43] truncate">
                  Household Twin
                </div>
                <div className="text-[10px] text-[#64748B] truncate">
                  {selectedLocation.name}
                </div>
              </div>
            </div>
            <button
              onClick={() => onTabChange("settings")}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#102A43] hover:bg-[#DCEEFF]/40 transition-colors"
              aria-label="Open Settings"
              title="Settings"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#102A43]/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            ref={mobileDrawerRef}
            className="relative w-72 max-w-[85vw] liquid-glass-floating border-r border-[#D9E8F5] flex flex-col h-full z-10"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation Menu"
          >
            <div className="px-5 py-4 border-b border-[#D9E8F5] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#DCEEFF] flex items-center justify-center">
                  <Activity className="w-4 h-4 text-[#17365D]" />
                </div>
                <span className="font-semibold text-[#102A43]">
                  IRIS <span className="text-[#17365D] font-medium">Intelligence</span>
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#102A43] hover:bg-[#EDF2F7]"
                aria-label="Close navigation"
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
        {/* Contextual Top Header with Liquid Glass Nav */}
        <header className="no-print sticky top-0 z-20 liquid-glass-nav border-b border-[#D9E8F5]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            {/* Left: Mobile toggle + Contextual Page Title */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl liquid-btn-secondary"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-[#102A43] truncate">
                  {pageMeta.title}
                </h2>
                <p className="hidden sm:block text-xs text-[#64748B] truncate">
                  {pageMeta.subtitle}
                </p>
              </div>
            </div>

            {/* Right: Location & Status Controls */}
            <div className="flex items-center gap-2 flex-wrap">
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
                className="liquid-input rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium shadow-xs"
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

              <button
                onClick={onUseCurrentLocation}
                disabled={locatingGps}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium liquid-btn-secondary disabled:opacity-60 shadow-xs"
                title="Detect my real current GPS location"
                aria-label="Use current location"
              >
                <LocateFixed
                  className={`w-3.5 h-3.5 text-[#17365D] ${locatingGps ? "animate-spin" : ""}`}
                />
                <span className="hidden md:inline">
                  {locatingGps ? "Locating..." : "Current Location"}
                </span>
              </button>

              <button
                onClick={() => setSearchOpen((v) => !v)}
                className="p-2 rounded-xl liquid-btn-secondary shadow-xs"
                title="Search any city worldwide"
                aria-label="Search city"
              >
                <Search className="w-4 h-4 text-[#17365D]" />
              </button>

              <button
                onClick={onRefreshEnv}
                disabled={loadingEnv}
                className="p-2 rounded-xl liquid-btn-secondary disabled:opacity-50 shadow-xs"
                title="Refresh environmental data"
                aria-label="Refresh environmental data"
              >
                <RefreshCw
                  className={`w-4 h-4 text-[#17365D] ${loadingEnv ? "animate-spin" : ""}`}
                />
              </button>

              {env && (
                <div
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-xs ${aqiToken.badgeBg} ${aqiToken.badgeText} ${aqiToken.badgeBorder}`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${aqiToken.dotColor}`}
                    aria-hidden="true"
                  />
                  <span>{env.current.aqi !== null ? `AQI ${env.current.aqi}` : "AQI Unavailable"}</span>
                  {env.current.aqi !== null && (
                    <span className="hidden xl:inline font-medium opacity-85">
                      • {env.current.category}
                    </span>
                  )}
                </div>
              )}

              {env && !env.current.isDemoData && !offlineMode && (
                <span className="hidden sm:inline-block text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Live
                </span>
              )}

              {env?.current.isDemoData && !offlineMode && (
                <span className="hidden sm:inline-block text-[11px] font-medium px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Demo Fallback
                </span>
              )}

              <button
                onClick={onToggleOffline}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors shadow-xs ${
                  offlineMode
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "liquid-btn-secondary"
                }`}
                title="Simulate or manage Offline Emergency Mode"
                aria-label="Toggle Offline Mode"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">
                  {offlineMode ? "Offline Active" : "Offline"}
                </span>
              </button>

              <button
                onClick={onOpenAssistant}
                className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium liquid-btn-primary"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Assistant</span>
              </button>
            </div>
          </div>

          {/* Worldwide City Search Bar */}
          {searchOpen && (
            <div className="border-t border-[#D9E8F5] bg-[#EDF2F7]/95 px-4 sm:px-6 py-3">
              <div className="max-w-7xl mx-auto space-y-2">
                <form onSubmit={handleSearchCity} className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search any city or town worldwide (e.g., Tokyo, Lahore, Paris, Mumbai)..."
                    className="flex-1 rounded-xl liquid-input px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={searching}
                    className="px-4 py-2 rounded-xl liquid-btn-primary text-sm font-medium"
                  >
                    {searching ? "Searching..." : "Search"}
                  </button>
                </form>

                {searchResults.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {searchResults.map((res, idx) => (
                      <button
                        key={`${res.name}-${idx}`}
                        onClick={() => {
                          onSelectLocation({
                            name: `${res.name}${res.country ? `, ${res.country}` : ""}`,
                            lat: res.latitude,
                            lng: res.longitude,
                          });
                          setSearchOpen(false);
                          setSearchResults([]);
                        }}
                        className="text-xs px-3 py-1.5 rounded-lg liquid-btn-secondary"
                      >
                        {res.name}
                        {res.country ? `, ${res.country}` : ""}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Offline Emergency Banner */}
          {offlineMode && (
            <div className="bg-red-50 border-t border-red-200 px-4 sm:px-6 py-2">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-red-800">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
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
                  className="underline text-red-900 hover:text-red-700 font-semibold"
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
