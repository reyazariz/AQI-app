"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Info, Sliders } from "lucide-react";
import type { SimulationParams } from "@/types/aeris";
import {
  runWhatIfSimulation,
  SIMULATION_PRESETS,
} from "@/lib/services/simulator";

const CHART_TOOLTIP_STYLE = {
  backgroundColor: "rgba(255, 255, 255, 0.96)",
  borderColor: "#D9E8F5",
  borderRadius: "12px",
  fontSize: "12px",
  color: "#102A43",
  boxShadow: "0 8px 24px rgba(23, 43, 69, 0.08)",
};

export function WhatIfSimulator() {
  const [params, setParams] = useState<SimulationParams>(
    SIMULATION_PRESETS[0].params
  );

  const result = useMemo(() => runWhatIfSimulation(params), [params]);

  return (
    <div className="space-y-6">
      <div className="liquid-glass rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
              <Sliders className="w-4 h-4" />
              What-If Pollution Simulator • Hypothetical Model
            </div>
            <h1 className="mt-1 text-xl font-semibold text-[#102A43]">
              Community &amp; Household Emissions Scenario Engine
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {SIMULATION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => setParams(preset.params)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  params.scenarioId === preset.id
                    ? "bg-[#DCEEFF] text-[#102A43] border-[#9CCBEE] font-semibold"
                    : "liquid-btn-secondary"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sliders */}
          <div className="lg:col-span-5 space-y-4 rounded-2xl arctic-surface p-5">
            {[
              {
                label: "Participating Households",
                value: params.householdsCount,
                min: 10,
                max: 1000,
                step: 10,
                suffix: " families",
                onChange: (v: number) =>
                  setParams({ ...params, scenarioId: "custom", householdsCount: v }),
              },
              {
                label: "Carpool Adoption",
                value: params.carpoolAdoptionPct,
                min: 0,
                max: 100,
                step: 5,
                suffix: "%",
                onChange: (v: number) =>
                  setParams({
                    ...params,
                    scenarioId: "custom",
                    carpoolAdoptionPct: v,
                  }),
              },
              {
                label: "Public Transit Switch",
                value: params.transitSwitchPct,
                min: 0,
                max: 100,
                step: 5,
                suffix: "%",
                onChange: (v: number) =>
                  setParams({
                    ...params,
                    scenarioId: "custom",
                    transitSwitchPct: v,
                  }),
              },
              {
                label: "Idling Reduction",
                value: params.idlingReductionMinutesPerDay,
                min: 0,
                max: 15,
                step: 1,
                suffix: " min/day",
                onChange: (v: number) =>
                  setParams({
                    ...params,
                    scenarioId: "custom",
                    idlingReductionMinutesPerDay: v,
                  }),
              },
              {
                label: "School/Work Cycling Days",
                value: params.cyclingDaysPerWeek,
                min: 0,
                max: 5,
                step: 1,
                suffix: " days/wk",
                onChange: (v: number) =>
                  setParams({
                    ...params,
                    scenarioId: "custom",
                    cyclingDaysPerWeek: v,
                  }),
              },
              {
                label: "Unnecessary Electricity Reduction",
                value: params.electricityReductionPct,
                min: 0,
                max: 50,
                step: 5,
                suffix: "%",
                onChange: (v: number) =>
                  setParams({
                    ...params,
                    scenarioId: "custom",
                    electricityReductionPct: v,
                  }),
              },
            ].map((s) => (
              <div key={s.label} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[#102A43]">{s.label}</span>
                  <span className="font-mono text-[#17365D] font-semibold">
                    {s.value}
                    {s.suffix}
                  </span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.value}
                  onChange={(e) => s.onChange(Number(e.target.value))}
                  aria-label={s.label}
                  className="w-full accent-[#17365D] cursor-pointer"
                />
              </div>
            ))}
          </div>

          {/* Results & Chart */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl arctic-surface p-3.5">
                <div className="text-[11px] text-[#64748B]">Baseline CO2</div>
                <div className="mt-1 text-base font-mono font-semibold text-[#102A43]">
                  {result.baselineCo2KgPerWeek.toLocaleString()} kg/wk
                </div>
              </div>
              <div className="rounded-xl arctic-surface p-3.5">
                <div className="text-[11px] text-[#64748B]">Simulated CO2</div>
                <div className="mt-1 text-base font-mono font-semibold text-[#17365D]">
                  {result.modifiedCo2KgPerWeek.toLocaleString()} kg/wk
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5">
                <div className="text-[11px] font-medium text-emerald-700">CO2 Avoided</div>
                <div className="mt-1 text-base font-mono font-semibold text-emerald-800">
                  {result.co2AvoidedKgPerWeek.toLocaleString()} kg/wk
                </div>
              </div>
              <div className="rounded-xl bg-[#DCEEFF]/70 border border-[#9CCBEE]/60 p-3.5">
                <div className="text-[11px] font-medium text-[#17365D]">% Reduction</div>
                <div className="mt-1 text-base font-mono font-semibold text-[#102A43]">
                  -{result.percentageDifference}%
                </div>
              </div>
            </div>

            <div className="rounded-2xl arctic-surface p-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2ECF7" />
                  <XAxis dataKey="metric" stroke="#64748B" fontSize={11} />
                  <YAxis stroke="#64748B" fontSize={11} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: "12px", color: "#64748B" }} />
                  <Bar
                    dataKey="baseline"
                    name="Baseline Scenario"
                    fill="#94A3B8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="modified"
                    name="Simulated Scenario"
                    fill="#17365D"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl arctic-surface p-4 text-xs text-[#102A43] leading-relaxed">
              {result.explanation}
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <Info className="w-4 h-4 text-amber-700" />
                Hypothetical Outcome — Emission Factors &amp; Assumptions
              </div>
              <ul className="text-[11px] text-amber-800 list-disc list-inside space-y-1">
                {result.assumptions.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
