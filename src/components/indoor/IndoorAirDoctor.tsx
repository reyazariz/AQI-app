"use client";

import React, { useState } from "react";
import {
  Camera,
  CheckSquare,
  Home,
  Info,
  Sparkles,
  Wind,
} from "lucide-react";
import type {
  EnvironmentalDataset,
  RoomDiagnosticResult,
  RoomInput,
  RoomType,
} from "@/types/aeris";
import { diagnoseIndoorRoom } from "@/lib/services/indoor-doctor";

interface IndoorAirDoctorProps {
  env: EnvironmentalDataset | null;
}

const ROOM_TABS: { id: RoomType; label: string; defaultL: number; defaultW: number }[] = [
  { id: "bedroom", label: "Bedroom", defaultL: 4.2, defaultW: 3.6 },
  { id: "living_room", label: "Living Room", defaultL: 5.5, defaultW: 4.5 },
  { id: "kitchen", label: "Kitchen", defaultL: 3.5, defaultW: 3.0 },
  { id: "study_room", label: "Study Room", defaultL: 3.4, defaultW: 3.2 },
];

export function IndoorAirDoctor({ env }: IndoorAirDoctorProps) {
  const outdoorAqi = env?.current.aqi ?? 140;
  const outdoorHumidityPct = env?.current.humidityPct ?? 60;

  const [roomInput, setRoomInput] = useState<RoomInput>({
    roomType: "bedroom",
    lengthM: 4.2,
    widthM: 3.6,
    heightM: 2.8,
    occupants: 2,
    ventilation: "closed_windows",
    hasPurifier: true,
    question: "",
    photoDataUrl: undefined,
  });

  const [result, setResult] = useState<RoomDiagnosticResult>(() =>
    diagnoseIndoorRoom(roomInput, outdoorAqi, outdoorHumidityPct)
  );
  const [analyzing, setAnalyzing] = useState(false);

  const handleRoomTab = (tab: (typeof ROOM_TABS)[number]) => {
    const next: RoomInput = {
      ...roomInput,
      roomType: tab.id,
      lengthM: tab.defaultL,
      widthM: tab.defaultW,
    };
    setRoomInput(next);
    setResult(diagnoseIndoorRoom(next, outdoorAqi, outdoorHumidityPct));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : undefined;
      setRoomInput((prev) => ({ ...prev, photoDataUrl: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalyzing(true);
    try {
      const res = await fetch("/api/indoor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomInput, outdoorAqi, outdoorHumidityPct }),
      });
      if (res.ok) {
        setResult(await res.json());
      } else {
        setResult(diagnoseIndoorRoom(roomInput, outdoorAqi, outdoorHumidityPct));
      }
    } catch {
      setResult(diagnoseIndoorRoom(roomInput, outdoorAqi, outdoorHumidityPct));
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
              <Home className="w-4 h-4" />
              AI Indoor Air Doctor
            </div>
            <h1 className="mt-1 text-xl font-semibold text-white">
              Room-Wise Indoor Environmental Diagnostics
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-[#060b14] p-1 rounded-xl border border-white/[0.08]">
            {ROOM_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleRoomTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  roomInput.roomType === tab.id
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Form */}
          <form onSubmit={handleAnalyze} className="lg:col-span-5 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1 text-xs">
                <span className="text-slate-400">Length (m)</span>
                <input
                  type="number"
                  step="0.1"
                  min={1.5}
                  max={25}
                  value={roomInput.lengthM}
                  onChange={(e) =>
                    setRoomInput({ ...roomInput, lengthM: Number(e.target.value) || 3 })
                  }
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-slate-400">Width (m)</span>
                <input
                  type="number"
                  step="0.1"
                  min={1.5}
                  max={25}
                  value={roomInput.widthM}
                  onChange={(e) =>
                    setRoomInput({ ...roomInput, widthM: Number(e.target.value) || 3 })
                  }
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-slate-400">Height (m)</span>
                <input
                  type="number"
                  step="0.1"
                  min={2}
                  max={6}
                  value={roomInput.heightM}
                  onChange={(e) =>
                    setRoomInput({ ...roomInput, heightM: Number(e.target.value) || 2.8 })
                  }
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs">
                <span className="text-slate-400">Occupants</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={roomInput.occupants}
                  onChange={(e) =>
                    setRoomInput({
                      ...roomInput,
                      occupants: Number(e.target.value) || 1,
                    })
                  }
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-slate-400">Ventilation</span>
                <select
                  value={roomInput.ventilation}
                  onChange={(e) =>
                    setRoomInput({
                      ...roomInput,
                      ventilation: e.target.value as RoomInput["ventilation"],
                    })
                  }
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
                >
                  <option value="closed_windows">Closed Windows</option>
                  <option value="single_window">Single Window</option>
                  <option value="cross_ventilation">Cross-Ventilation</option>
                  <option value="mechanical_exhaust">Mechanical Exhaust</option>
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={roomInput.hasPurifier}
                onChange={(e) =>
                  setRoomInput({ ...roomInput, hasPurifier: e.target.checked })
                }
                className="rounded accent-emerald-500"
              />
              Room has an Air Purifier
            </label>

            {/* Photo Upload */}
            <div className="rounded-xl bg-[#060b14] border border-dashed border-white/15 p-4">
              <label className="flex items-center justify-between cursor-pointer text-xs text-slate-300">
                <span className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-cyan-400" />
                  Upload room photograph (optional visual dust-trap check)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] text-slate-200">
                  Choose File
                </span>
              </label>
              {roomInput.photoDataUrl && (
                <img
                  src={roomInput.photoDataUrl}
                  alt="Uploaded room preview"
                  className="mt-3 h-28 w-full object-cover rounded-lg border border-white/10"
                />
              )}
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-slate-400">
                Ask Indoor Air Doctor a question
              </span>
              <input
                type="text"
                value={roomInput.question}
                onChange={(e) =>
                  setRoomInput({ ...roomInput, question: e.target.value })
                }
                placeholder="e.g., Should I open my bedroom window tonight?"
                className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </label>

            <button
              type="submit"
              disabled={analyzing}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {analyzing ? "Analyzing Room..." : "Run Indoor Air Diagnostic"}
            </button>
          </form>

          {/* Diagnostic Output */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#060b14] border border-white/[0.07] p-4">
                <div className="text-xs text-slate-400">Room Area</div>
                <div className="mt-1 text-lg font-mono font-semibold text-white">
                  {result.areaSqFt} sq ft
                </div>
              </div>
              <div className="rounded-xl bg-[#060b14] border border-white/[0.07] p-4">
                <div className="text-xs text-slate-400">Room Volume</div>
                <div className="mt-1 text-lg font-mono font-semibold text-white">
                  {result.roomVolumeM3} m³
                </div>
              </div>
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-4">
                <div className="text-xs text-emerald-300">Recommended CADR</div>
                <div className="mt-1 text-lg font-mono font-semibold text-emerald-200">
                  {result.recommendedCadrM3h} m³/h
                </div>
              </div>
            </div>

            {result.answer && (
              <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/25 p-4 text-sm text-cyan-100">
                <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-1">
                  Answer to your question
                </div>
                {result.answer}
              </div>
            )}

            <div className="rounded-xl bg-[#060b14]/80 border border-white/[0.07] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <Wind className="w-4 h-4 text-cyan-400" />
                Ventilation & Humidity Guidance
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {result.ventilationGuidance}
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                {result.humidityGuidance}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#060b14]/80 border border-white/[0.07] p-4">
                <div className="text-xs font-semibold text-slate-200 mb-2">
                  Potential Indoor Sources
                </div>
                <ul className="space-y-1.5 text-xs text-slate-400 list-disc list-inside">
                  {result.potentialSources.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-[#060b14]/80 border border-white/[0.07] p-4">
                <div className="text-xs font-semibold text-slate-200 mb-2">
                  Visual Observations (Non-Sensor)
                </div>
                <ul className="space-y-1.5 text-xs text-slate-400 list-disc list-inside">
                  {result.visualObservations.map((v, idx) => (
                    <li key={idx}>{v}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl bg-[#060b14]/80 border border-white/[0.07] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 mb-2.5">
                <CheckSquare className="w-4 h-4 text-emerald-400" />
                Personalized Improvement Checklist
              </div>
              <div className="space-y-2">
                {result.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-xs bg-white/[0.02] border border-white/[0.05] rounded-lg px-3 py-2"
                  >
                    <span className="text-slate-200">{item.task}</span>
                    <span className="px-2 py-0.5 rounded bg-white/[0.06] text-slate-300 shrink-0">
                      {item.priority}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-200">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{result.disclaimer}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
