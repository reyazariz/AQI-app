"use client";

import React from "react";
import {
  Database,
  KeyRound,
  RefreshCw,
  Server,
  Settings,
  ShieldCheck,
} from "lucide-react";

interface SettingsViewProps {
  offlineMode: boolean;
  onToggleOffline: () => void;
  onResetDemo: () => void;
}

export function SettingsView({
  offlineMode,
  onToggleOffline,
  onResetDemo,
}: SettingsViewProps) {
  return (
    <div className="space-y-6">
      <div className="liquid-glass rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
          <Settings className="w-4 h-4" />
          IRIS Platform Settings &amp; Server Architecture
        </div>

        {/* Server-Side Credentials Card */}
        <div className="rounded-2xl arctic-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
              <Server className="w-4 h-4 text-[#17365D]" />
              Secure Server-Side AI Intelligence
            </div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Environment Secured
            </span>
          </div>

          <p className="text-xs text-[#64748B] leading-relaxed">
            In accordance with zero-trust application security standards, API credentials for Google Gemini (and optional OpenAI) are managed <strong>strictly on the server</strong> via environment variables (<code className="px-1.5 py-0.5 rounded bg-[#EDF2F7] text-[#102A43] font-mono text-[11px]">.env.local</code>). Client browsers never store or transmit secret API keys.
          </p>

          <div className="rounded-xl bg-[#F8FAFD] border border-[#D9E8F5] p-3 text-xs space-y-2">
            <div className="font-semibold text-[#102A43] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#17365D]" />
              Configuring Upstream Model Keys (Server-Side)
            </div>
            <p className="text-[#64748B]">
              To enable streaming AI vision and reasoning, define the keys in your server host environment:
            </p>
            <div className="bg-[#102A43] text-[#DCEEFF] font-mono text-[11px] p-2.5 rounded-lg select-all overflow-x-auto">
              <div>GEMINI_API_KEY=your_gemini_api_key_here</div>
              <div>OPENAI_API_KEY=your_openai_api_key_here  # optional</div>
            </div>
            <p className="text-[11px] text-[#64748B]">
              When unconfigured, IRIS Assistant automatically operates in <strong>Built-in Offline Intelligence</strong> mode, answering health, ventilation, travel, and purifier questions instantly with zero external network dependencies.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl arctic-surface p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
              <Database className="w-4 h-4 text-[#17365D]" />
              Live Environmental &amp; Map Sources
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Live atmospheric telemetry is retrieved from{" "}
              <strong className="text-[#102A43]">Open-Meteo</strong> (Copernicus CAMS &amp; NOAA GFS models), geocoding via{" "}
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