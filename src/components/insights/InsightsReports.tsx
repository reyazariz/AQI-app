"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Download,
  Flame,
  Leaf,
  Printer,
  TrendingDown,
  Wind,
  Zap,
} from "lucide-react";
import type {
  EnvironmentalDataset,
  FamilyActivity,
  HouseholdProfile,
} from "@/types/aeris";
import { getAQIColorToken } from "@/lib/utils/aqi";

interface InsightsReportsProps {
  env: EnvironmentalDataset | null;
  profile: HouseholdProfile;
  activities: FamilyActivity[];
}

const TOOLTIP_STYLE = {
  backgroundColor: "#0b1220",
  borderColor: "rgba(255,255,255,0.12)",
  borderRadius: "12px",
  fontSize: "12px",
  color: "#e2e8f0",
};

export function InsightsReports({
  env,
  profile,
  activities,
}: InsightsReportsProps) {
  const aqi = env?.current.aqi ?? 0;
  const aqiToken = getAQIColorToken(aqi);

  const handlePrintPdf = () => window.print();

  const handleDownloadJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      location: env?.locationName ?? profile.locationName,
      liveReading: env?.current ?? null,
      householdProfile: {
        name: profile.name,
        familySize: profile.familySize,
        transportPreference: profile.transportPreference,
      },
      cleanAirActivities: activities,
      methodologyNote:
        "Measured environmental readings are separated from modelled estimates and hypothetical simulations.",
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `iris-ai-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Derived chart data ────────────────────────────────────────────────────
  const hourlyData = env?.hourly24h ?? [];
  const dailyData = env?.daily7d ?? [];
  const totalPoints = activities.reduce((s, a) => s + a.points, 0);

  // Category breakdown for radar
  const catBreakdown = ["transport", "habits", "energy", "indoor", "community"].map(
    (cat) => ({
      category: cat.charAt(0).toUpperCase() + cat.slice(1),
      points: activities
        .filter((a) => a.category === cat)
        .reduce((s, a) => s + a.points, 0),
    })
  );

  // Activity category pie data
  const catPieData = catBreakdown.filter((c) => c.points > 0);

  // Estimated weekly transport CO2 (transparent assumption)
  const estimatedTransportCo2 = Math.round(
    activities.filter((a) => a.category === "transport").length * 18.4
  );

  // AQI gauge data
  const gaugeData = [
    { name: "AQI", value: Math.min(300, aqi), fill: aqiToken.accentHex },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <BarChart3 className="w-4 h-4" />
            Insights & Environmental Reports
          </div>
          <h1 className="mt-1 text-xl font-semibold text-white">
            Your Clean Air Analytics Dashboard
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Measured data, exposure estimates and hypothetical scenarios are
            clearly distinguished.
          </p>
        </div>

        <div className="no-print flex items-center gap-2.5">
          <button
            onClick={handleDownloadJson}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-slate-100"
          >
            <Download className="w-4 h-4 text-cyan-400" />
            Export Data
          </button>
          <button
            onClick={handlePrintPdf}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs"
          >
            <Printer className="w-4 h-4" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            icon: Wind,
            label: "Live AQI",
            value: aqi,
            suffix: "",
            sub: env?.current.category ?? "—",
            color: "text-white",
            accent: aqiToken.accentHex,
          },
          {
            icon: Leaf,
            label: "Clean Air Actions",
            value: activities.length,
            suffix: " logged",
            sub: `${profile.familySize} members`,
            color: "text-emerald-300",
            accent: "#10b981",
          },
          {
            icon: TrendingDown,
            label: "Household Points",
            value: totalPoints,
            suffix: " pts",
            sub: "Sustainability score",
            color: "text-cyan-300",
            accent: "#06b6d4",
          },
          {
            icon: Zap,
            label: "Est. CO₂ Avoided",
            value: estimatedTransportCo2,
            suffix: " kg/wk",
            sub: "Transport habit estimate",
            color: "text-amber-300",
            accent: "#fbbf24",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5 flex flex-col gap-2"
            >
              <div className="flex items-center gap-2">
                <Icon
                  className="w-4 h-4"
                  style={{ color: kpi.accent }}
                />
                <span className="text-xs text-slate-400">{kpi.label}</span>
              </div>
              <div className={`text-2xl font-mono font-bold ${kpi.color}`}>
                {kpi.value}
                <span className="text-sm font-normal text-slate-400">
                  {kpi.suffix}
                </span>
              </div>
              <div className="text-xs text-slate-500">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* AQI Trend + Radar row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 24h AQI Area */}
        <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5">
          <div className="text-sm font-semibold text-slate-100 mb-4">
            24-Hour AQI Trend — {env?.locationName ?? "—"}
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData}>
                <defs>
                  <linearGradient id="aqiG" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={aqiToken.accentHex}
                      stopOpacity={0.4}
                    />
                    <stop
                      offset="95%"
                      stopColor={aqiToken.accentHex}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                />
                <XAxis dataKey="time" stroke="#475569" fontSize={10} />
                <YAxis stroke="#475569" fontSize={10} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name="US AQI"
                  stroke={aqiToken.accentHex}
                  strokeWidth={2.5}
                  fill="url(#aqiG)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Activity Radar */}
        <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5">
          <div className="text-sm font-semibold text-slate-100 mb-4">
            Household Activity Breakdown (Points)
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={catBreakdown}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis
                  dataKey="category"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />
                <Radar
                  name="Points"
                  dataKey="points"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 7-day Bar + PM comparison row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 7-day AQI Bar */}
        <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5">
          <div className="text-sm font-semibold text-slate-100 mb-4">
            7-Day Average AQI Trend
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} barSize={28}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                />
                <XAxis dataKey="day" stroke="#475569" fontSize={10} />
                <YAxis stroke="#475569" fontSize={10} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="aqi" name="AQI" radius={[6, 6, 0, 0]}>
                  {dailyData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.aqi <= 50
                          ? "#10b981"
                          : entry.aqi <= 100
                            ? "#fbbf24"
                            : entry.aqi <= 150
                              ? "#f97316"
                              : "#f43f5e"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* PM2.5 vs PM10 */}
        <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5">
          <div className="text-sm font-semibold text-slate-100 mb-4">
            PM2.5 vs PM10 (µg/m³) — 7-Day
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} barSize={14}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.05)"
                />
                <XAxis dataKey="day" stroke="#475569" fontSize={10} />
                <YAxis stroke="#475569" fontSize={10} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend
                  wrapperStyle={{ fontSize: "11px", color: "#94a3b8" }}
                />
                <Bar
                  dataKey="pm25"
                  name="PM2.5"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="pm10"
                  name="PM10"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AQI Gauge + Category pie row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Radial AQI gauge */}
        <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5 flex flex-col items-center">
          <div className="text-sm font-semibold text-slate-100 mb-2">
            Current AQI Gauge
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="60%"
                innerRadius="55%"
                outerRadius="90%"
                startAngle={180}
                endAngle={0}
                data={gaugeData}
              >
                <RadialBar
                  dataKey="value"
                  cornerRadius={10}
                  background={{ fill: "rgba(255,255,255,0.05)" }}
                />
                <text
                  x="50%"
                  y="58%"
                  textAnchor="middle"
                  fill={aqiToken.accentHex}
                  fontSize={28}
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {aqi}
                </text>
                <text
                  x="50%"
                  y="72%"
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={10}
                >
                  {env?.current.category ?? ""}
                </text>
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Activity category radial */}
        <div className="lg:col-span-2 rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5">
          <div className="text-sm font-semibold text-slate-100 mb-4">
            Recent Clean Air Activities ({activities.length} logged)
          </div>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {activities.length === 0 && (
              <div className="text-xs text-slate-400 text-center py-8">
                No activities yet. Log actions in the Family Dashboard.
              </div>
            )}
            {activities.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#060b14]/80 border border-white/[0.06] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-medium text-slate-100">
                    {act.title}
                  </span>
                  <span className="ml-2 text-slate-400">
                    — {act.memberName} · {act.category}
                  </span>
                </div>
                <span className="font-mono text-emerald-300 font-semibold shrink-0">
                  +{act.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Emissions estimate */}
      <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 mb-4">
          <Flame className="w-4 h-4 text-orange-400" />
          Household Sustainability Summary (Transparent Estimates)
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {[
            {
              label: "Transport CO₂ Avoided",
              value: `~${estimatedTransportCo2} kg`,
              note: "Based on transit/carpool habit logs (18.4 kg/logged action)",
            },
            {
              label: "Data Source",
              value: env?.current.sourceName ?? "Demo",
              note: env?.current.isDemoData ? "Demo fallback data" : "Live API",
            },
            {
              label: "Location",
              value: env?.locationName ?? profile.locationName,
              note: `${env?.latitude?.toFixed(2) ?? "—"}, ${env?.longitude?.toFixed(2) ?? "—"}`,
            },
            {
              label: "Report Type",
              value: "Personal + Community",
              note: "Estimates ≠ guaranteed AQI improvements",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-[#060b14] border border-white/[0.07] p-3.5"
            >
              <div className="text-slate-400">{item.label}</div>
              <div className="mt-1 font-semibold text-slate-100">
                {item.value}
              </div>
              <div className="mt-1 text-slate-500 text-[11px]">{item.note}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
