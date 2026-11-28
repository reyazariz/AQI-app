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
      <div className="liquid-glass rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
          <Settings className="w-4 h-4" />
          IRIS Platform Settings &amp; API Connections
        </div>

        {/* Interactive API Key Connection Card */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl arctic-surface p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
              <KeyRound className="w-4 h-4 text-[#17365D]" />
              Connect AI Assistant API Key
            </div>
            {apiKey ? (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Connected ({apiProvider === "gemini" ? "Gemini" : "OpenAI"})
              </span>
            ) : (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Using Built-in Context Mode
              </span>
            )}
          </div>

          <p className="text-xs text-[#64748B]">
            Paste your Google Gemini or OpenAI API key to power custom inquiries
            in <strong>IRIS Assistant</strong>. Your key is stored only in your
            browser&apos;s local storage and is never exposed in logs.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <select
              value={draftProvider}
              onChange={(e) =>
                setDraftProvider(e.target.value as "gemini" | "openai")
              }
              className="sm:col-span-3 rounded-xl liquid-input px-3 py-2.5 text-sm"
              aria-label="AI Provider"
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
                className="w-full rounded-xl liquid-input px-3.5 py-2.5 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#102A43]"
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
              className="sm:col-span-2 rounded-xl liquid-btn-primary font-semibold text-sm px-4 py-2.5"
            >
              Save Key
            </button>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              API key saved locally! Open IRIS Assistant to start querying.
            </div>
          )}
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl arctic-surface p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
              <Database className="w-4 h-4 text-[#17365D]" />
              Live Environmental &amp; Map Sources
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Live air quality &amp; weather data is fetched from{" "}
              <strong className="text-[#102A43]">Open-Meteo</strong> (no key required), geocoding via{" "}
              <strong className="text-[#102A43]">Nominatim / Open-Meteo</strong>, and map tiles &amp;
              routing via <strong className="text-[#102A43]">OpenStreetMap + OSRM</strong>.
            </p>
          </div>

          <div className="rounded-xl arctic-surface p-4 space-y-3">
            <div className="text-sm font-semibold text-[#102A43]">
              Offline &amp; Demo Controls
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={onToggleOffline}
                className="px-4 py-2 rounded-xl liquid-btn-secondary text-xs font-medium"
              >
                {offlineMode
                  ? "Disable Offline Emergency Mode"
                  : "Test Offline Emergency Mode"}
              </button>

              <button
                onClick={onResetDemo}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-semibold text-red-700 transition-colors"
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
