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

export function WhatIfSimulator() {
  const [params, setParams] = useState<SimulationParams>(
    SIMULATION_PRESETS[0].params
  );

  const result = useMemo(() => runWhatIfSimulation(params), [params]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider">
              <Sliders className="w-4 h-4" />
              What-If Pollution Simulator
            </div>
            <h1 className="mt-1 text-xl font-semibold text-white">
              Community & Household Emissions Scenario Engine
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {SIMULATION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => setParams(preset.params)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  params.scenarioId === preset.id
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/35"
                    : "bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/[0.08]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sliders */}
          <div className="lg:col-span-5 space-y-4 rounded-2xl bg-[#060b14]/80 border border-white/[0.07] p-5">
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
                  <span className="text-slate-300">{s.label}</span>
                  <span className="font-mono text-emerald-300 font-semibold">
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
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>
            ))}
          </div>

          {/* Results & Chart */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#060b14] border border-white/[0.07] p-3.5">
                <div className="text-[11px] text-slate-400">Baseline CO2</div>
                <div className="mt-1 text-base font-mono font-semibold text-slate-200">
                  {result.baselineCo2KgPerWeek.toLocaleString()} kg/wk
                </div>
              </div>
              <div className="rounded-xl bg-[#060b14] border border-white/[0.07] p-3.5">
                <div className="text-[11px] text-slate-400">Modified CO2</div>
                <div className="mt-1 text-base font-mono font-semibold text-cyan-300">
                  {result.modifiedCo2KgPerWeek.toLocaleString()} kg/wk
                </div>
              </div>
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5">
                <div className="text-[11px] text-emerald-300">CO2 Avoided</div>
                <div className="mt-1 text-base font-mono font-semibold text-emerald-200">
                  {result.co2AvoidedKgPerWeek.toLocaleString()} kg/wk
                </div>
              </div>
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5">
                <div className="text-[11px] text-emerald-300">% Reduction</div>
                <div className="mt-1 text-base font-mono font-semibold text-emerald-200">
                  -{result.percentageDifference}%
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#060b14]/80 border border-white/[0.07] p-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="metric" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0b1220",
                      borderColor: "rgba(255,255,255,0.12)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="baseline"
                    name="Baseline Scenario"
                    fill="#64748b"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="modified"
                    name="Modified Scenario"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="rounded-xl bg-[#060b14]/80 border border-white/[0.07] p-4 text-xs text-slate-300 leading-relaxed">
              {result.explanation}
            </div>

            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                <Info className="w-4 h-4" />
                Transparent Emission Factors & Assumptions
              </div>
              <ul className="text-[11px] text-amber-100/80 list-disc list-inside space-y-1">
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
