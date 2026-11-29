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
  backgroundColor: "rgba(255, 255, 255, 0.96)",
  borderColor: "#D9E8F5",
  borderRadius: "12px",
  fontSize: "12px",
  color: "#102A43",
  boxShadow: "0 8px 24px rgba(23, 43, 69, 0.08)",
};

export function InsightsReports({
  env,
  profile,
  activities,
}: InsightsReportsProps) {
  const aqi = env?.current.aqi ?? null;
  const aqiToken = getAQIColorToken(aqi ?? 0);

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
    a.download = `iris-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hourlyData = env?.hourly24h ?? [];
  const dailyData = env?.daily7d ?? [];
  const totalPoints = activities.reduce((s, a) => s + a.points, 0);

  const catBreakdown = ["transport", "habits", "energy", "indoor", "community"].map(
    (cat) => ({
      category: cat.charAt(0).toUpperCase() + cat.slice(1),
      points: activities
        .filter((a) => a.category === cat)
        .reduce((s, a) => s + a.points, 0),
    })
  );

  const estimatedTransportCo2 = Math.round(
    activities.filter((a) => a.category === "transport").length * 18.4
  );

  const gaugeData = [
    { name: "AQI", value: Math.min(300, aqi ?? 0), fill: aqi != null ? aqiToken.accentHex : "#94A3B8" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="liquid-glass rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
            <BarChart3 className="w-4 h-4" />
            Insights &amp; Environmental Reports
          </div>
          <h1 className="mt-1 text-xl font-semibold text-[#102A43]">
            Clean Air Analytics Dashboard
          </h1>
          <p className="mt-1 text-xs text-[#64748B]">
            Measured data, exposure estimates and hypothetical scenarios are clearly distinguished.
          </p>
        </div>

        <div className="no-print flex items-center gap-2.5">
          <button
            onClick={handleDownloadJson}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-btn-secondary text-xs font-semibold"
          >
            <Download className="w-4 h-4 text-[#17365D]" />
            Export JSON
          </button>
          <button
            onClick={handlePrintPdf}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-btn-primary font-semibold text-xs"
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
            value: aqi != null ? aqi : "N/A",
            suffix: "",
            sub: env?.current.category ?? "Unavailable",
            accent: aqi != null ? aqiToken.accentHex : "#64748B",
          },
          {
            icon: Leaf,
            label: "Clean Air Actions",
            value: activities.length,
            suffix: " logged",
            sub: `${profile.familySize} members`,
            accent: "#16A34A",
          },
          {
            icon: TrendingDown,
            label: "Household Points",
            value: totalPoints,
            suffix: " pts",
            sub: "Sustainability score",
            accent: "#17365D",
          },
          {
            icon: Zap,
            label: "Est. CO₂ Avoided",
            value: estimatedTransportCo2,
            suffix: " kg/wk",
            sub: "Transport habit estimate",
            accent: "#D97706",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="liquid-glass liquid-card rounded-2xl p-5 flex flex-col gap-2"
            >
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4" style={{ color: kpi.accent }} />
                <span className="text-xs font-medium text-[#64748B]">{kpi.label}</span>
              </div>
              <div className="text-2xl font-mono font-bold text-[#102A43]">
                {kpi.value}
                <span className="text-sm font-normal text-[#64748B]">
                  {kpi.suffix}
                </span>
              </div>
              <div className="text-xs text-[#94A3B8]">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* AQI Trend + Radar row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="liquid-glass rounded-2xl p-5">
          <div className="text-sm font-semibold text-[#102A43] mb-4">
            24-Hour AQI Trend — {env?.locationName ?? "Unavailable"}
          </div>
          <div className="h-56" role="region" aria-label="Action distribution radar chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData}>
                <defs>
                  <linearGradient id="aqiGArctic" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#17365D" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#17365D" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECF7" />
                <XAxis dataKey="time" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={10} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  name="US AQI"
                  stroke="#17365D"
                  strokeWidth={2}
                  fill="url(#aqiGArctic)"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="liquid-glass rounded-2xl p-5">
          <div className="text-sm font-semibold text-[#102A43] mb-4">
            Household Activity Breakdown (Points)
          </div>
          <div className="h-56" role="region" aria-label="Action distribution radar chart">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={catBreakdown}>
                <PolarGrid stroke="#D9E8F5" />
                <PolarAngleAxis
                  dataKey="category"
                  tick={{ fill: "#64748B", fontSize: 11 }}
                />
                <Radar
                  name="Points"
                  dataKey="points"
                  stroke="#17365D"
                  fill="#9CCBEE"
                  fillOpacity={0.45}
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
        <div className="liquid-glass rounded-2xl p-5">
          <div className="text-sm font-semibold text-[#102A43] mb-4">
            7-Day Average AQI Trend
          </div>
          <div className="h-52" role="region" aria-label="7-Day average AQI trend bar chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECF7" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={10} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="aqi" name="AQI" radius={[6, 6, 0, 0]}>
                  {dailyData.map((entry, index) => {
                    const aqiVal = entry.aqi ?? 0;
                    return (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          entry.aqi === null
                            ? "#64748B"
                            : aqiVal <= 50
                              ? "#16A34A"
                              : aqiVal <= 100
                                ? "#D97706"
                                : aqiVal <= 150
                                  ? "#EA580C"
                                  : aqiVal <= 200
                                    ? "#DC2626"
                                    : "#9333EA"
                        }
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="liquid-glass rounded-2xl p-5">
          <div className="text-sm font-semibold text-[#102A43] mb-4">
            PM2.5 vs PM10 (µg/m³) — 7-Day
          </div>
          <div className="h-52" role="region" aria-label="7-Day average AQI trend bar chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData} barSize={14}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2ECF7" />
                <XAxis dataKey="day" stroke="#64748B" fontSize={10} />
                <YAxis stroke="#64748B" fontSize={10} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "11px", color: "#64748B" }} />
                <Bar
                  dataKey="pm25"
                  name="PM2.5"
                  fill="#17365D"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="pm10"
                  name="PM10"
                  fill="#9CCBEE"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AQI Gauge + Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="liquid-glass rounded-2xl p-5 flex flex-col items-center">
          <div className="text-sm font-semibold text-[#102A43] mb-2">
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
                  background={{ fill: "#EDF2F7" }}
                />
                <text
                  x="50%"
                  y="58%"
                  textAnchor="middle"
                  fill="#102A43"
                  fontSize={28}
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {aqi != null ? aqi : "—"}
                </text>
                <text
                  x="50%"
                  y="72%"
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize={10}
                >
                  {env?.current.category ?? "Unavailable"}
                </text>
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 liquid-glass rounded-2xl p-5">
          <div className="text-sm font-semibold text-[#102A43] mb-4">
            Recent Clean Air Activities ({activities.length} logged)
          </div>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {activities.length === 0 && (
              <div className="text-xs text-[#64748B] text-center py-8">
                No activities yet. Log actions in the Family Dashboard.
              </div>
            )}
            {activities.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between gap-3 rounded-xl arctic-surface px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-medium text-[#102A43]">
                    {act.title}
                  </span>
                  <span className="ml-2 text-[#64748B]">
                    — {act.memberName} · {act.category}
                  </span>
                </div>
                <span className="font-mono text-emerald-700 font-semibold shrink-0">
                  +{act.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Emissions estimate */}
      <div className="liquid-glass rounded-2xl p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43] mb-4">
          <Flame className="w-4 h-4 text-orange-600" />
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
              value: env?.current.sourceName ?? "Unavailable",
              note: env?.current.isDemoData ? "Demo fallback data" : env ? "Live API" : "Not loaded",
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
              className="rounded-xl arctic-surface p-3.5"
            >
              <div className="text-[#64748B]">{item.label}</div>
              <div className="mt-1 font-semibold text-[#102A43]">
                {item.value}
              </div>
              <div className="mt-1 text-[#94A3B8] text-[11px]">{item.note}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
