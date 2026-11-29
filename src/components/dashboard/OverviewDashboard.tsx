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
    accent: "text-rose-700 bg-rose-50 border-rose-200",
  },
  transportation: {
    label: "Transportation",
    icon: Car,
    accent: "text-[#17365D] bg-[#DCEEFF] border-[#9CCBEE]",
  },
  home_environment: {
    label: "Home Environment",
    icon: Home,
    accent: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  family_safety: {
    label: "Family Safety",
    icon: ShieldCheck,
    accent: "text-amber-800 bg-amber-50 border-amber-200",
  },
  sustainable_lifestyle: {
    label: "Sustainable Lifestyle",
    icon: Leaf,
    accent: "text-[#102A43] bg-[#EDF2F7] border-[#D9E8F5]",
  },
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "rgba(255, 255, 255, 0.96)",
  borderColor: "#D9E8F5",
  borderRadius: "12px",
  fontSize: "12px",
  color: "#102A43",
  boxShadow: "0 12px 28px rgba(16, 42, 67, 0.1)",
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
        <div className="h-44 rounded-2xl liquid-glass" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 rounded-2xl liquid-glass" />
          <div className="h-32 rounded-2xl liquid-glass" />
          <div className="h-32 rounded-2xl liquid-glass" />
        </div>
      </div>
    );
  }

  if (!env) {
    return (
      <div className="rounded-2xl liquid-glass p-8 text-center">
        <p className="text-[#64748B] text-sm">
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
        <div className="lg:col-span-5 liquid-glass liquid-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-semibold">
                  Live Air Quality • {env.locationName}
                </p>
                <div className="mt-2.5 flex items-baseline gap-3 flex-wrap">
                  <span className="text-5xl font-semibold tracking-tight text-[#102A43] font-mono">
                    {current.aqi !== null ? current.aqi : "—"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${aqiToken.badgeBg} ${aqiToken.badgeText} ${aqiToken.badgeBorder}`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${aqiToken.dotColor}`}
                      aria-hidden="true"
                    />
                    {current.aqi !== null ? current.category : "Unavailable"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#EDF2F7] border border-[#D9E8F5] text-xs font-medium text-[#102A43]">
                <TrendIcon
                  className={`w-3.5 h-3.5 ${
                    current.trend === "rising"
                      ? "text-red-600"
                      : current.trend === "falling"
                        ? "text-emerald-600"
                        : "text-[#64748B]"
                  }`}
                />
                <span className="capitalize">{current.trend}</span>
              </div>
            </div>

            {/* Weather Strip */}
            <div className="mt-6 grid grid-cols-3 gap-2.5 pt-4 border-t border-[#D9E8F5]">
              <div className="flex items-center gap-2 text-xs font-medium text-[#102A43]">
                <Thermometer className="w-4 h-4 text-[#17365D]" />
                <span>
                  {current.temperatureC != null ? `${current.temperatureC}°C` : "Unavailable"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#102A43]">
                <Droplets className="w-4 h-4 text-[#17365D]" />
                <span>
                  {current.humidityPct != null ? `${current.humidityPct}%` : "Unavailable"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#102A43]">
                <Wind className="w-4 h-4 text-[#17365D]" />
                <span>
                  {current.windSpeedKmh != null
                    ? `${current.windSpeedKmh} km/h`
                    : "Unavailable"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#D9E8F5]/70 flex items-center justify-between text-[11px] text-[#64748B]">
            <span className="truncate">Source: {current.sourceName}</span>
            <span className="flex items-center gap-1 shrink-0">
              <Clock className="w-3 h-3" />
              {formatTimestamp(current.recordedAt)}
            </span>
          </div>
        </div>

        {/* AI Environmental Summary */}
        <div className="lg:col-span-7 liquid-glass liquid-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                Environmental Intelligence Summary
              </div>
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#EDF2F7] border border-[#D9E8F5] text-[#64748B]">
                Tailored to {profile.name} ({profile.familySize} members)
              </span>
            </div>
            <p className="mt-3 text-base sm:text-lg text-[#102A43] leading-relaxed font-medium">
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
                        ? "bg-[#DCEEFF] border-[#17365D] shadow-xs"
                        : "bg-white/80 border-[#D9E8F5] hover:border-[#9CCBEE]"
                    }`}
                  >
                    <div className="text-[11px] font-medium text-[#64748B]">
                      {p.label}
                    </div>
                    <div className="mt-1 text-sm font-semibold font-mono text-[#102A43]">
                      {p.value != null ? p.value : "N/A"}
                      {p.value != null && (
                        <span className="ml-1 text-[10px] font-normal text-[#64748B]">
                          {p.unit}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            {selectedPollutant && (
              <div className="rounded-xl bg-[#EDF2F7] border border-[#D9E8F5] px-3.5 py-2.5 text-xs text-[#102A43]">
                <span className="font-semibold text-[#17365D]">
                  {selectedPollutant}:{" "}
                </span>
                {pollutants.find((p) => p.label === selectedPollutant)?.detail}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Action Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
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
            className="liquid-glass liquid-card text-left rounded-2xl p-4 group"
          >
            <div className="text-sm font-semibold text-[#102A43] group-hover:text-[#17365D] transition-colors">
              {q.title}
            </div>
            <div className="mt-1 text-xs text-[#64748B]">{q.sub}</div>
          </button>
        ))}
      </div>

      {/* Environmental Trends Charts */}
      <div className="liquid-glass rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-[#102A43]">
              Environmental Trends & Forecast
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">{env.forecastNote}</p>
          </div>
          <div className="flex items-center gap-1 bg-[#EDF2F7] p-1 rounded-xl border border-[#D9E8F5]">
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
                    ? "bg-white text-[#102A43] border border-[#D9E8F5] shadow-xs"
                    : "text-[#64748B] hover:text-[#102A43]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full" role="region" aria-label="Environmental trends and forecast chart">
          <ResponsiveContainer width="100%" height="100%">
            {chartView === "24h" ? (
              <AreaChart data={env.hourly24h}>
                <defs>
                  <linearGradient id="aqiGradLiquid" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#17365D" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#17365D" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECF7" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name="US AQI"
                  stroke="#17365D"
                  strokeWidth={2}
                  fill="url(#aqiGradLiquid)"
                />
              </AreaChart>
            ) : chartView === "7d" ? (
              <AreaChart data={env.daily7d}>
                <defs>
                  <linearGradient id="dailyGradLiquid" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9CCBEE" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#9CCBEE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECF7" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name="Daily Avg AQI"
                  stroke="#17365D"
                  strokeWidth={2}
                  fill="url(#dailyGradLiquid)"
                />
              </AreaChart>
            ) : (
              <BarChart data={env.daily7d}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECF7" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="pm25" name="PM2.5 (µg/m³)" fill="#17365D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pm10" name="PM10 (µg/m³)" fill="#9CCBEE" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Today's Recommendations */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-[#102A43]">
            Today&apos;s Personalized Recommendations
          </h2>
          <span className="text-xs text-[#64748B]">
            Every action includes reason, effort &amp; data source
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {recommendations.map((rec) => {
            const meta = CATEGORY_META[rec.category];
            const Icon = meta.icon;
            return (
              <div
                key={rec.id}
                className="liquid-glass liquid-card rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${meta.accent}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {meta.label}
                    </span>
                    <span className="text-[11px] font-medium text-[#64748B]">
                      Effort: {rec.effort}
                    </span>
                  </div>

                  <h3 className="mt-3 text-sm font-semibold text-[#102A43]">
                    {rec.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed">
                    {rec.action}
                  </p>

                  <div className="mt-3 rounded-xl bg-[#EDF2F7]/80 border border-[#D9E8F5] p-3 text-xs space-y-1.5">
                    <div>
                      <span className="text-[#102A43] font-semibold">
                        Why it matters:{" "}
                      </span>
                      <span className="text-[#64748B]">{rec.reason}</span>
                    </div>
                    <div>
                      <span className="text-[#17365D] font-semibold">
                        Expected benefit:{" "}
                      </span>
                      <span className="text-[#64748B]">{rec.expectedBenefit}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-2 border-t border-[#D9E8F5]">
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
