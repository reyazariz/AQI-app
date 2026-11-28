"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Car,
  Clock,
  Droplets,
  HeartPulse,
  Home,
  Leaf,
  ShieldCheck,
  Sparkles,
  Thermometer,
  Wind,
} from "lucide-react";
import type {
  EnvironmentalDataset,
  HouseholdProfile,
  RecommendationCategory,
} from "@/types/aeris";
import {
  buildEnvironmentalSummary,
  generateRecommendations,
} from "@/lib/services/recommendations";
import { formatTimestamp, getAQIColorToken } from "@/lib/utils/aqi";

interface OverviewDashboardProps {
  env: EnvironmentalDataset | null;
  loading: boolean;
  profile: HouseholdProfile;
  onNavigate: (tab: "twin" | "map" | "indoor" | "simulator") => void;
}

const CATEGORY_META: Record<
  RecommendationCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }
> = {
  health_outdoor: {
    label: "Health & Outdoor",
    icon: HeartPulse,
    accent: "text-rose-300 bg-rose-500/10 border-rose-500/20",
  },
  transportation: {
    label: "Transportation",
    icon: Car,
    accent: "text-cyan-300 bg-cyan-500/10 border-cyan-500/20",
  },
  home_environment: {
    label: "Home Environment",
    icon: Home,
    accent: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  },
  family_safety: {
    label: "Family Safety",
    icon: ShieldCheck,
    accent: "text-amber-300 bg-amber-500/10 border-amber-500/20",
  },
  sustainable_lifestyle: {
    label: "Sustainable Lifestyle",
    icon: Leaf,
    accent: "text-blue-300 bg-blue-500/10 border-blue-500/20",
  },
};

export function OverviewDashboard({
  env,
  loading,
  profile,
  onNavigate,
}: OverviewDashboardProps) {
  const [chartView, setChartView] = useState<"24h" | "7d" | "pm">("24h");
  const [selectedPollutant, setSelectedPollutant] = useState<string | null>(null);

  if (loading && !env) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 rounded-2xl bg-white/[0.04] border border-white/[0.07]" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 rounded-2xl bg-white/[0.04]" />
          <div className="h-32 rounded-2xl bg-white/[0.04]" />
          <div className="h-32 rounded-2xl bg-white/[0.04]" />
        </div>
      </div>
    );
  }

  if (!env) {
    return (
      <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-8 text-center">
        <p className="text-slate-300">
          No environmental data loaded yet. Select a city above to fetch live or
          reference readings.
        </p>
      </div>
    );
  }

  const { current } = env;
  const aqiToken = getAQIColorToken(current.aqi);
  const summary = buildEnvironmentalSummary(env, profile);
  const recommendations = generateRecommendations(env, profile);

  const TrendIcon =
    current.trend === "rising"
      ? ArrowUpRight
      : current.trend === "falling"
        ? ArrowDownRight
        : ArrowRight;

  const pollutants = [
    {
      label: "PM2.5",
      value: current.pm25,
      unit: "µg/m³",
      detail:
        "Fine inhalable particles (≤2.5 µm) from combustion, traffic, and winter smog. WHO 24-hour guideline: 15 µg/m³.",
    },
    {
      label: "PM10",
      value: current.pm10,
      unit: "µg/m³",
      detail:
        "Coarse particles (≤10 µm) including road dust and construction resuspension. WHO 24-hour guideline: 45 µg/m³.",
    },
    {
      label: "NO2",
      value: current.no2,
      unit: "µg/m³",
      detail:
        "Nitrogen dioxide primarily from vehicle exhaust and fuel burning; peaks near busy roads.",
    },
    {
      label: "Ozone (O3)",
      value: current.o3,
      unit: "µg/m³",
      detail:
        "Ground-level ozone formed by sunlight reacting with vehicle/industrial emissions.",
    },
    {
      label: "CO",
      value: current.co,
      unit: "µg/m³",
      detail:
        "Carbon monoxide from incomplete combustion and idling engines.",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Row: Live AQI + AI Environmental Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live AQI Card */}
        <div
          className={`lg:col-span-5 iris-card rounded-2xl bg-[#0b1220]/90 border border-white/[0.08] p-6 backdrop-blur-md ${aqiToken.glowClass}`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
                Live Air Quality • {env.locationName}
              </p>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="text-5xl font-semibold tracking-tight text-white font-mono">
                  {current.aqi}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border ${aqiToken.badgeBg} ${aqiToken.badgeText} ${aqiToken.badgeBorder}`}
                >
                  {current.category}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs text-slate-300">
              <TrendIcon
                className={`w-3.5 h-3.5 ${
                  current.trend === "rising"
                    ? "text-rose-400"
                    : current.trend === "falling"
                      ? "text-emerald-400"
                      : "text-slate-400"
                }`}
              />
              <span className="capitalize">{current.trend}</span>
            </div>
          </div>

          {/* Weather Strip */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 pt-4 border-t border-white/[0.07]">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Thermometer className="w-4 h-4 text-cyan-400" />
              <span>
                {current.temperatureC != null ? `${current.temperatureC}°C` : "N/A"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Droplets className="w-4 h-4 text-blue-400" />
              <span>
                {current.humidityPct != null ? `${current.humidityPct}%` : "N/A"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Wind className="w-4 h-4 text-emerald-400" />
              <span>
                {current.windSpeedKmh != null
                  ? `${current.windSpeedKmh} km/h`
                  : "N/A"}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
            <span className="truncate">Source: {current.sourceName}</span>
            <span className="flex items-center gap-1 shrink-0">
              <Clock className="w-3 h-3" />
              {formatTimestamp(current.recordedAt)}
            </span>
          </div>
        </div>

        {/* AI Environmental Summary */}
        <div className="lg:col-span-7 iris-card rounded-2xl bg-[#0b1220]/90 border border-white/[0.08] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                AI Environmental Summary
              </div>
              <span className="text-[11px] text-slate-400">
                Tailored to {profile.name} ({profile.familySize} members)
              </span>
            </div>
            <p className="mt-3 text-base sm:text-lg text-slate-100 leading-relaxed">
              {summary}
            </p>
          </div>

          {/* Interactive Pollutant Grid */}
          <div className="mt-5 space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {pollutants.map((p) => {
                const isSelected = selectedPollutant === p.label;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      setSelectedPollutant(isSelected ? null : p.label)
                    }
                    className={`text-left rounded-xl border px-3 py-2.5 transition-all ${
                      isSelected
                        ? "bg-emerald-500/15 border-emerald-500/40"
                        : "bg-[#060b14]/80 border-white/[0.06] hover:border-white/20"
                    }`}
                  >
                    <div className="text-[11px] text-slate-400">{p.label}</div>
                    <div className="mt-1 text-sm font-semibold font-mono text-slate-100">
                      {p.value != null ? p.value : "—"}
                      {p.value != null && (
                        <span className="ml-1 text-[10px] font-normal text-slate-500">
                          {p.unit}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            {selectedPollutant && (
              <div className="rounded-xl bg-[#060b14]/90 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-slate-300">
                <span className="font-semibold text-emerald-300">
                  {selectedPollutant}:{" "}
                </span>
                {pollutants.find((p) => p.label === selectedPollutant)?.detail}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Action Pillars */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            title: "AI Clean Air Twin",
            sub: "View today's morning-to-night schedule",
            tab: "twin" as const,
          },
          {
            title: "Exposure Map",
            sub: "Compare commute routes & stations",
            tab: "map" as const,
          },
          {
            title: "Indoor Air Doctor",
            sub: "Room CADR sizing & dust checklist",
            tab: "indoor" as const,
          },
          {
            title: "What-If Simulator",
            sub: "Model neighbourhood emissions",
            tab: "simulator" as const,
          },
        ].map((q) => (
          <button
            key={q.tab}
            onClick={() => onNavigate(q.tab)}
            className="iris-btn iris-card text-left rounded-2xl bg-[#0b1220]/70 hover:bg-[#111a2e] border border-white/[0.07] hover:border-emerald-500/30 p-4 group"
          >
            <div className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
              {q.title}
            </div>
            <div className="mt-1 text-xs text-slate-400">{q.sub}</div>
          </button>
        ))}
      </div>

      {/* Environmental Trends Charts */}
      <div className="rounded-2xl bg-[#0b1220]/90 border border-white/[0.08] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Environmental Trends & Forecast
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{env.forecastNote}</p>
          </div>
          <div className="flex items-center gap-1.5 bg-[#060b14] p-1 rounded-xl border border-white/[0.07]">
            {[
              { id: "24h" as const, label: "24h AQI" },
              { id: "7d" as const, label: "7-Day Trend" },
              { id: "pm" as const, label: "PM2.5 vs PM10" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setChartView(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  chartView === t.id
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartView === "24h" ? (
              <AreaChart data={env.hourly24h}>
                <defs>
                  <linearGradient id="aqiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b1220",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name="US AQI"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#aqiGrad)"
                />
              </AreaChart>
            ) : chartView === "7d" ? (
              <AreaChart data={env.daily7d}>
                <defs>
                  <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b1220",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name="Daily Avg AQI"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fill="url(#dailyGrad)"
                />
              </AreaChart>
            ) : (
              <BarChart data={env.daily7d}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b1220",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="pm25" name="PM2.5 (µg/m³)" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pm10" name="PM10 (µg/m³)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Today's Recommendations */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-100">
            Today&apos;s Personalized Recommendations
          </h2>
          <span className="text-xs text-slate-400">
            Every action includes reason, effort & data source
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {recommendations.map((rec) => {
            const meta = CATEGORY_META[rec.category];
            const Icon = meta.icon;
            return (
              <div
                key={rec.id}
                className="rounded-2xl bg-[#0b1220]/85 border border-white/[0.08] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${meta.accent}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Effort: {rec.effort}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-semibold text-slate-100">
                    {rec.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {rec.action}
                  </p>

                  <div className="mt-3 rounded-xl bg-[#060b14]/70 border border-white/[0.05] p-3 text-xs space-y-1.5">
                    <div>
                      <span className="text-emerald-400 font-medium">
                        Why it matters:{" "}
                      </span>
                      <span className="text-slate-300">{rec.reason}</span>
                    </div>
                    <div>
                      <span className="text-cyan-400 font-medium">
                        Expected benefit:{" "}
                      </span>
                      <span className="text-slate-300">{rec.expectedBenefit}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-white/[0.05]">
                  <span>Window: {rec.timeWindow}</span>
                  <span className="truncate max-w-[160px]" title={rec.dataSourceOrAssumption}>
                    {rec.dataSourceOrAssumption}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
