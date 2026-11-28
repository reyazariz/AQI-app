"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  XCircle,
  SkipForward,
} from "lucide-react";
import type {
  EnvironmentalDataset,
  HouseholdProfile,
  TwinActionStatus,
} from "@/types/aeris";
import { generateTwinSchedule } from "@/lib/services/twin";

interface CleanAirTwinProps {
  env: EnvironmentalDataset | null;
  profile: HouseholdProfile;
  onUpdateProfile: (next: HouseholdProfile) => void;
  actionStatuses: Record<string, TwinActionStatus>;
  onUpdateStatus: (id: string, status: TwinActionStatus) => void;
}

const BLOCK_ICONS = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
};

export function CleanAirTwin({
  env,
  profile,
  onUpdateProfile,
  actionStatuses,
  onUpdateStatus,
}: CleanAirTwinProps) {
  const [editingProfile, setEditingProfile] = useState(!profile.onboarded);
  const [draft, setDraft] = useState<HouseholdProfile>(profile);

  const schedule = useMemo(() => {
    if (!env) return [];
    return generateTwinSchedule(env, profile).map((item) => ({
      ...item,
      status: actionStatuses[item.id] ?? item.status,
    }));
  }, [env, profile, actionStatuses]);

  const completedCount = schedule.filter((s) => s.status === "completed").length;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({ ...draft, onboarded: true });
    setEditingProfile(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0b1220] to-[#0f1c30] border border-emerald-500/20 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            AI Clean Air Twin • Household Digital Assistant
          </div>
          <h1 className="mt-1.5 text-xl sm:text-2xl font-semibold text-white">
            {profile.name} — Adaptive Daily Routine
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Dynamically calibrated to {env?.locationName ?? profile.locationName}{" "}
            (AQI {env?.current.aqi ?? "—"}), {profile.familySize} family members,
            and your {profile.homeType.replace("_", " ")} setup.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08]">
            <div className="text-[11px] text-slate-400">Routine Progress</div>
            <div className="text-sm font-semibold text-emerald-300 font-mono">
              {completedCount} / {schedule.length} completed
            </div>
          </div>
          <button
            onClick={() => {
              setDraft(profile);
              setEditingProfile((v) => !v);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-sm font-medium text-slate-100 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4 text-cyan-400" />
            {editingProfile ? "Close Profile" : "Customize Twin"}
          </button>
        </div>
      </div>

      {/* Onboarding / Profile Editor */}
      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-[#0b1220] border border-cyan-500/25 p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">
              Household Environmental Profile
            </h2>
            <span className="text-xs text-slate-400">
              Changes immediately adapt your schedule
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300">Household Name</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300">Family Size</span>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.familySize}
                onChange={(e) =>
                  setDraft({ ...draft, familySize: Number(e.target.value) || 1 })
                }
                className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300">Home Type</span>
              <select
                value={draft.homeType}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    homeType: e.target.value as HouseholdProfile["homeType"],
                  })
                }
                className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="apartment">Apartment</option>
                <option value="independent_house">Independent House</option>
                <option value="townhouse">Townhouse</option>
                <option value="studio">Studio</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300">Transport Preference</span>
              <select
                value={draft.transportPreference}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    transportPreference: e.target
                      .value as HouseholdProfile["transportPreference"],
                  })
                }
                className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="mixed">Mixed (Transit + Car)</option>
                <option value="public_transit">Public Transit</option>
                <option value="carpool">Carpool</option>
                <option value="cycling_walk">Cycling / Walking</option>
                <option value="car">Private Car</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="text-slate-300">Ventilation Arrangement</span>
              <select
                value={draft.ventilationType}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    ventilationType: e.target
                      .value as HouseholdProfile["ventilationType"],
                  })
                }
                className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="cross_ventilation">Cross-Ventilation Windows</option>
                <option value="natural_windows">Single-Side Windows</option>
                <option value="exhaust_only">Mechanical Exhaust</option>
                <option value="sealed_ac">Sealed AC / Filtered</option>
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1.5 text-xs">
                <span className="text-slate-300">Morning</span>
                <input
                  type="time"
                  value={draft.morningRoutineTime}
                  onChange={(e) =>
                    setDraft({ ...draft, morningRoutineTime: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 px-2 py-2 text-xs text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="text-slate-300">Commute</span>
                <input
                  type="time"
                  value={draft.commuteTime}
                  onChange={(e) =>
                    setDraft({ ...draft, commuteTime: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 px-2 py-2 text-xs text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="text-slate-300">Return</span>
                <input
                  type="time"
                  value={draft.returnTime}
                  onChange={(e) =>
                    setDraft({ ...draft, returnTime: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#060b14] border border-white/10 px-2 py-2 text-xs text-white"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.hasPurifier}
                onChange={(e) =>
                  setDraft({ ...draft, hasPurifier: e.target.checked })
                }
                className="rounded accent-emerald-500"
              />
              Indoor HEPA Air Purifier Available
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.hasSensitiveMembers}
                onChange={(e) =>
                  setDraft({ ...draft, hasSensitiveMembers: e.target.checked })
                }
                className="rounded accent-emerald-500"
              />
              Children, Elderly, or Sensitive Members
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition-colors"
            >
              Save & Regenerate Twin Schedule
            </button>
          </div>
        </form>
      )}

      {/* Morning-to-Night Adaptive Timeline */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {schedule.map((item) => {
          const BlockIcon = BLOCK_ICONS[item.timeBlock];
          const isCompleted = item.status === "completed";
          const isSkipped = item.status === "skipped";
          const isIrrelevant = item.status === "irrelevant";

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-5 transition-all flex flex-col justify-between gap-4 ${
                isCompleted
                  ? "bg-emerald-950/25 border-emerald-500/30"
                  : isSkipped || isIrrelevant
                    ? "bg-[#0b1220]/50 border-white/[0.05] opacity-70"
                    : "bg-[#0b1220]/90 border-white/[0.08]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-cyan-300">
                      <BlockIcon className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                        {item.timeBlock}
                      </span>
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <Clock className="w-3 h-3" />
                        {item.timeRange}
                      </div>
                    </div>
                  </div>

                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-slate-300 capitalize">
                    {item.status}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold text-slate-100">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                  {item.action}
                </p>

                <div className="mt-3 rounded-xl bg-[#060b14]/70 border border-white/[0.05] p-3 text-xs space-y-1">
                  <div>
                    <span className="text-emerald-400 font-medium">Reason: </span>
                    <span className="text-slate-300">{item.reason}</span>
                  </div>
                  <div>
                    <span className="text-cyan-400 font-medium">Benefit: </span>
                    <span className="text-slate-300">{item.expectedBenefit}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 pt-1">
                    Source: {item.dataSourceOrAssumption}
                  </div>
                </div>
              </div>

              {/* Feedback Controls */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                <button
                  onClick={() =>
                    onUpdateStatus(
                      item.id,
                      item.status === "completed" ? "pending" : "completed"
                    )
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isCompleted
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                      : "bg-white/[0.04] text-slate-300 border-white/10 hover:bg-emerald-500/15 hover:text-emerald-300"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </button>

                <button
                  onClick={() =>
                    onUpdateStatus(
                      item.id,
                      item.status === "skipped" ? "pending" : "skipped"
                    )
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isSkipped
                      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                      : "bg-white/[0.04] text-slate-400 border-white/10 hover:text-slate-200"
                  }`}
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Skip
                </button>

                <button
                  onClick={() =>
                    onUpdateStatus(
                      item.id,
                      item.status === "irrelevant" ? "pending" : "irrelevant"
                    )
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isIrrelevant
                      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      : "bg-white/[0.04] text-slate-400 border-white/10 hover:text-slate-200"
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Irrelevant
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
