"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Settings,
} from "lucide-react";

interface SettingsViewProps {
  offlineMode: boolean;
  onToggleOffline: () => void;
  onResetDemo: () => void;
  apiKey: string;
  apiProvider: "gemini" | "openai";
  onSaveApiConfig: (key: string, provider: "gemini" | "openai") => void;
}

export function SettingsView({
  offlineMode,
  onToggleOffline,
  onResetDemo,
  apiKey,
  apiProvider,
  onSaveApiConfig,
}: SettingsViewProps) {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [draftProvider, setDraftProvider] = useState<"gemini" | "openai">(
    apiProvider
  );
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiConfig(draftKey.trim(), draftProvider);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6 space-y-6">
        <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider">
          <Settings className="w-4 h-4" />
          IRIS AI Platform Settings & API Connections
        </div>

        {/* Interactive API Key Connection Card */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-[#060b14] border border-cyan-500/25 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <KeyRound className="w-4 h-4 text-cyan-400" />
              Connect AI Assistant API Key
            </div>
            {apiKey ? (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Connected ({apiProvider === "gemini" ? "Gemini" : "OpenAI"})
              </span>
            ) : (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Using Built-in Context Mode
              </span>
            )}
          </div>

          <p className="text-xs text-slate-400">
            Paste your Google Gemini or OpenAI API key to power open-ended
            conversations in <strong>IRIS Assistant</strong>. Your key is stored
            only in your browser&apos;s local storage.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <select
              value={draftProvider}
              onChange={(e) =>
                setDraftProvider(e.target.value as "gemini" | "openai")
              }
              className="sm:col-span-3 rounded-xl bg-[#0b1220] border border-white/10 px-3 py-2.5 text-sm text-white"
            >
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI</option>
            </select>

            <div className="sm:col-span-7 relative">
              <input
                type={showKey ? "text" : "password"}
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder={
                  draftProvider === "gemini"
                    ? "Enter Gemini API Key (AIza...)"
                    : "Enter OpenAI API Key (sk-...)"
                }
                className="w-full rounded-xl bg-[#0b1220] border border-white/10 px-3.5 py-2.5 pr-10 text-sm text-white"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label="Toggle API key visibility"
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            <button
              type="submit"
              className="sm:col-span-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm px-4 py-2.5 transition-colors"
            >
              Save Key
            </button>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              API key saved! Open IRIS Assistant to start chatting.
            </div>
          )}
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#060b14] border border-white/[0.07] p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Database className="w-4 h-4 text-emerald-400" />
              Live Environmental & Map Sources
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Live air quality & weather data is fetched from{" "}
              <strong>Open-Meteo</strong> (no key required), geocoding via{" "}
              <strong>Nominatim / Open-Meteo</strong>, and real map tiles &
              routing via <strong>OpenStreetMap + OSRM</strong>.
            </p>
          </div>

          <div className="rounded-xl bg-[#060b14] border border-white/[0.07] p-4 space-y-3">
            <div className="text-sm font-semibold text-white">
              Offline & Demo Controls
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={onToggleOffline}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-slate-100"
              >
                {offlineMode
                  ? "Disable Offline Emergency Mode"
                  : "Test Offline Emergency Mode"}
              </button>

              <button
                onClick={onResetDemo}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-medium text-rose-200"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reset Local State
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
