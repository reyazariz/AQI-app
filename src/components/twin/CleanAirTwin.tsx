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
      <div className="liquid-glass rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            AI Clean Air Twin • Household Digital Assistant
          </div>
          <h1 className="mt-1.5 text-xl sm:text-2xl font-semibold text-[#102A43]">
            {profile.name} — Adaptive Daily Routine
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Calibrated to {env?.locationName ?? profile.locationName}{" "}
            (AQI {env?.current.aqi ?? "Unavailable"}), {profile.familySize} family members,
            and your {profile.homeType.replace("_", " ")} setup.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="text-right px-3.5 py-2 rounded-xl bg-[#EDF2F7] border border-[#D9E8F5]">
            <div className="text-[11px] font-medium text-[#64748B]">Routine Progress</div>
            <div className="text-sm font-semibold text-[#102A43] font-mono">
              {completedCount} / {schedule.length} completed
            </div>
          </div>
          <button
            onClick={() => {
              setDraft(profile);
              setEditingProfile((v) => !v);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-btn-secondary text-sm font-medium"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#17365D]" />
            {editingProfile ? "Close Profile" : "Customize Twin"}
          </button>
        </div>
      </div>

      {/* Onboarding / Profile Editor */}
      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="liquid-glass-elevated rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-base font-semibold text-[#102A43]">
              Household Environmental Profile
            </h2>
            <span className="text-xs text-[#64748B]">
              Changes immediately adapt your simulated daily schedule
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Household Name</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Family Size</span>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.familySize}
                onChange={(e) =>
                  setDraft({ ...draft, familySize: Number(e.target.value) || 1 })
                }
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Home Type</span>
              <select
                value={draft.homeType}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    homeType: e.target.value as HouseholdProfile["homeType"],
                  })
                }
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
              >
                <option value="apartment">Apartment</option>
                <option value="independent_house">Independent House</option>
                <option value="townhouse">Townhouse</option>
                <option value="studio">Studio</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Transport Preference</span>
              <select
                value={draft.transportPreference}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    transportPreference: e.target
                      .value as HouseholdProfile["transportPreference"],
                  })
                }
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
              >
                <option value="mixed">Mixed (Transit + Car)</option>
                <option value="public_transit">Public Transit</option>
                <option value="carpool">Carpool</option>
                <option value="cycling_walk">Cycling / Walking</option>
                <option value="car">Private Car</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Ventilation Arrangement</span>
              <select
                value={draft.ventilationType}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    ventilationType: e.target
                      .value as HouseholdProfile["ventilationType"],
                  })
                }
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
              >
                <option value="cross_ventilation">Cross-Ventilation Windows</option>
                <option value="natural_windows">Single-Side Windows</option>
                <option value="exhaust_only">Mechanical Exhaust</option>
                <option value="sealed_ac">Sealed AC / Filtered</option>
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[#102A43]">Morning</span>
                <input
                  type="time"
                  value={draft.morningRoutineTime}
                  onChange={(e) =>
                    setDraft({ ...draft, morningRoutineTime: e.target.value })
                  }
                  className="w-full rounded-xl liquid-input px-2 py-2 text-xs"
                />
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[#102A43]">Commute</span>
                <input
                  type="time"
                  value={draft.commuteTime}
                  onChange={(e) =>
                    setDraft({ ...draft, commuteTime: e.target.value })
                  }
                  className="w-full rounded-xl liquid-input px-2 py-2 text-xs"
                />
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[#102A43]">Return</span>
                <input
                  type="time"
                  value={draft.returnTime}
                  onChange={(e) =>
                    setDraft({ ...draft, returnTime: e.target.value })
                  }
                  className="w-full rounded-xl liquid-input px-2 py-2 text-xs"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="flex items-center gap-2 text-sm text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.hasPurifier}
                onChange={(e) =>
                  setDraft({ ...draft, hasPurifier: e.target.checked })
                }
                className="rounded accent-[#17365D]"
              />
              Indoor HEPA Air Purifier Available
            </label>

            <label className="flex items-center gap-2 text-sm text-[#102A43] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.hasSensitiveMembers}
                onChange={(e) =>
                  setDraft({ ...draft, hasSensitiveMembers: e.target.checked })
                }
                className="rounded accent-[#17365D]"
              />
              Children, Elderly, or Sensitive Members
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl liquid-btn-primary font-semibold text-sm"
            >
              Save &amp; Regenerate Twin Schedule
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
                  ? "bg-emerald-50/75 border-emerald-200 shadow-xs"
                  : isSkipped || isIrrelevant
                    ? "bg-[#EDF2F7]/65 border-[#D9E8F5] opacity-75"
                    : "liquid-glass liquid-card"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-[#DCEEFF] border border-[#9CCBEE]/50 text-[#102A43]">
                      <BlockIcon className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="text-xs uppercase tracking-wider text-[#17365D] font-semibold">
                        {item.timeBlock}
                      </span>
                      <div className="flex items-center gap-1 text-xs text-[#64748B]">
                        <Clock className="w-3 h-3" />
                        {item.timeRange}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border capitalize ${
                      isCompleted
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : isSkipped
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : isIrrelevant
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-[#EDF2F7] text-[#17365D] border-[#D9E8F5]"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold text-[#102A43]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#64748B] leading-relaxed">
                  {item.action}
                </p>

                <div className="mt-3 rounded-xl bg-[#EDF2F7]/80 border border-[#D9E8F5] p-3 text-xs space-y-1">
                  <div>
                    <span className="text-[#102A43] font-semibold">Reason: </span>
                    <span className="text-[#64748B]">{item.reason}</span>
                  </div>
                  <div>
                    <span className="text-[#17365D] font-semibold">Benefit: </span>
                    <span className="text-[#64748B]">{item.expectedBenefit}</span>
                  </div>
                  <div className="text-[11px] text-[#94A3B8] pt-1">
                    Source: {item.dataSourceOrAssumption}
                  </div>
                </div>
              </div>

              {/* Feedback Controls */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#D9E8F5]">
                <button
                  onClick={() =>
                    onUpdateStatus(
                      item.id,
                      item.status === "completed" ? "pending" : "completed"
                    )
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isCompleted
                      ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                      : "liquid-btn-secondary hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200"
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
                      ? "bg-amber-100 text-amber-800 border-amber-300"
                      : "liquid-btn-secondary"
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
                      ? "bg-red-100 text-red-800 border-red-300"
                      : "liquid-btn-secondary"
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
