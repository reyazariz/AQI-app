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
  RotateCcw,
  Zap,
  Filter,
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
  const [activeFilter, setActiveFilter] = useState<"all" | "morning" | "afternoon" | "evening" | "night">("all");

  // Keep draft in sync when opening editor or external profile changes
  const [prevProfile, setPrevProfile] = useState(profile);
  if (prevProfile !== profile) {
    setPrevProfile(profile);
    setDraft(profile);
  }

  const schedule = useMemo(() => {
    if (!env) return [];
    return generateTwinSchedule(env, profile).map((item) => ({
      ...item,
      status: actionStatuses[item.id] ?? item.status,
    }));
  }, [env, profile, actionStatuses]);

  const filteredSchedule = useMemo(() => {
    if (activeFilter === "all") return schedule;
    return schedule.filter((s) => s.timeBlock === activeFilter);
  }, [schedule, activeFilter]);

  const completedCount = schedule.filter((s) => s.status === "completed").length;
  const skippedCount = schedule.filter((s) => s.status === "skipped").length;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({ ...draft, onboarded: true });
    setEditingProfile(false);
  };

  const handleQuickTogglePurifier = () => {
    const next = { ...profile, hasPurifier: !profile.hasPurifier };
    onUpdateProfile(next);
  };

  const handleQuickToggleSensitive = () => {
    const next = { ...profile, hasSensitiveMembers: !profile.hasSensitiveMembers };
    onUpdateProfile(next);
  };

  const handleQuickTransportChange = (transport: HouseholdProfile["transportPreference"]) => {
    const next = { ...profile, transportPreference: transport };
    onUpdateProfile(next);
  };

  return (
    <div className="space-y-6">
      {/* Header with Adaptive Metrics */}
      <div className="liquid-glass rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            AI Clean Air Twin • Adaptive Digital Companion
          </div>
          <h1 className="mt-1.5 text-xl sm:text-2xl font-semibold text-[#102A43]">
            {profile.name} — Real-time Calibrated Schedule
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Dynamically recalculates tasks as conditions shift in {env?.locationName ?? profile.locationName}{" "}
            (AQI {env?.current.aqi ?? "Unavailable"}), currently modeling {schedule.length} proactive tasks for {profile.familySize} family member{profile.familySize > 1 ? "s" : ""}.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="text-right px-3.5 py-2 rounded-xl bg-[#EDF2F7] border border-[#D9E8F5]">
            <div className="text-[11px] font-medium text-[#64748B]">Tasks Completed</div>
            <div className="text-sm font-semibold text-[#102A43] font-mono">
              {completedCount} / {schedule.length} done {skippedCount > 0 && `(${skippedCount} skipped)`}
            </div>
          </div>
          <button
            onClick={() => {
              setDraft(profile);
              setEditingProfile((v) => !v);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl liquid-btn-secondary text-sm font-medium shadow-xs"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#17365D]" />
            {editingProfile ? "Close Profile" : "Customize Household Twin"}
          </button>
        </div>
      </div>

      {/* Quick Condition Toggles (Directly alters task count & action text!) */}
      <div className="rounded-2xl liquid-glass p-4 border border-[#D9E8F5] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#102A43]">
          <Zap className="w-4 h-4 text-[#17365D]" />
          <span>Quick Household Simulator Toggles:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Purifier Toggle */}
          <button
            type="button"
            onClick={handleQuickTogglePurifier}
            className={`px-3 py-1.5 rounded-xl border font-medium transition-all ${
              profile.hasPurifier
                ? "bg-[#DCEEFF] text-[#102A43] border-[#9CCBEE] font-semibold"
                : "bg-white text-[#64748B] border-[#D9E8F5] hover:border-[#9CCBEE]"
            }`}
          >
            Purifier: {profile.hasPurifier ? "HEPA Active" : "None"}
          </button>

          {/* Sensitive Members Toggle */}
          <button
            type="button"
            onClick={handleQuickToggleSensitive}
            className={`px-3 py-1.5 rounded-xl border font-medium transition-all ${
              profile.hasSensitiveMembers
                ? "bg-amber-50 text-amber-900 border-amber-200 font-semibold"
                : "bg-white text-[#64748B] border-[#D9E8F5] hover:border-[#9CCBEE]"
            }`}
          >
            Sensitive Members: {profile.hasSensitiveMembers ? "Yes (+Task)" : "No"}
          </button>

          {/* Commute Selector */}
          <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-[#D9E8F5]">
            {(["car", "public_transit", "cycling_walk", "carpool"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleQuickTransportChange(m)}
                className={`px-2 py-1 rounded-lg text-[11px] capitalize transition-colors ${
                  profile.transportPreference === m
                    ? "bg-[#17365D] text-white font-semibold"
                    : "text-[#64748B] hover:text-[#102A43]"
                }`}
              >
                {m === "cycling_walk" ? "Cycle/Walk" : m.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Onboarding / Profile Editor Form */}
      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="liquid-glass-elevated rounded-2xl p-6 space-y-5 shadow-lg border border-[#D9E8F5]"
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#102A43]">
                Household Environmental Profile &amp; Calibrated Parameters
              </h2>
              <p className="text-xs text-[#64748B]">
                Updating family size, home layout, or commute mode instantly adapts the number and content of your daily tasks.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraft(profile)}
              className="text-xs text-[#17365D] hover:underline flex items-center gap-1 font-medium"
            >
              <RotateCcw className="w-3 h-3" />
              Reset to current
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Household / Alias</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Family Size (Affects CO2 &amp; Cooking tasks)</span>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.familySize}
                onChange={(e) =>
                  setDraft({ ...draft, familySize: Math.max(1, Number(e.target.value) || 1) })
                }
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm font-mono"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Home Architecture</span>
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
                <option value="apartment">Apartment (High-rise / Multi-story)</option>
                <option value="independent_house">Independent House (Ground level)</option>
                <option value="townhouse">Townhouse / Row Home</option>
                <option value="studio">Studio / Compact Living</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Primary Transport Preference</span>
              <select
                value={draft.transportPreference}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    transportPreference: e.target.value as HouseholdProfile["transportPreference"],
                  })
                }
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
              >
                <option value="car">Private Car (Cabin Recirculation Mode)</option>
                <option value="public_transit">Public Transit (Metro / Bus)</option>
                <option value="cycling_walk">Cycling / Walking (Active commute)</option>
                <option value="carpool">Carpool / Shared Cab</option>
                <option value="mixed">Mixed (Transit + Car)</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs">
              <span className="font-medium text-[#102A43]">Ventilation Arrangement</span>
              <select
                value={draft.ventilationType}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    ventilationType: e.target.value as HouseholdProfile["ventilationType"],
                  })
                }
                className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
              >
                <option value="cross_ventilation">Cross-Ventilation Windows (Dual aspect)</option>
                <option value="natural_windows">Single-Side Windows</option>
                <option value="exhaust_only">Mechanical Exhaust Only</option>
                <option value="sealed_ac">Sealed AC / Filtered Envelope</option>
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1.5 text-xs">
                <span className="font-medium text-[#102A43]">Wakeup</span>
                <input
                  type="time"
                  value={draft.morningRoutineTime}
                  onChange={(e) =>
                    setDraft({ ...draft, morningRoutineTime: e.target.value })
                  }
                  className="w-full rounded-xl liquid-input px-2 py-2 text-xs font-mono"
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
                  className="w-full rounded-xl liquid-input px-2 py-2 text-xs font-mono"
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
                  className="w-full rounded-xl liquid-input px-2 py-2 text-xs font-mono"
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
              <span>Indoor HEPA Air Purifier Available</span>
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
              <span>Children, Elderly, or Respiratory Sensitive Members (Triggers extra shield protocol)</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#D9E8F5]">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="px-4 py-2 rounded-xl liquid-btn-secondary text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl liquid-btn-primary font-semibold text-sm shadow-md"
            >
              Apply Changes &amp; Recalculate Twin
            </button>
          </div>
        </form>
      )}

      {/* Filter Strip */}
      <div className="flex items-center justify-between flex-wrap gap-2 pt-2">
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-[#17365D]" />
          <span className="text-xs font-semibold text-[#102A43]">Time Filter:</span>
          {(["all", "morning", "afternoon", "evening", "night"] as const).map((block) => (
            <button
              key={block}
              onClick={() => setActiveFilter(block)}
              className={`px-3 py-1 rounded-xl text-xs font-medium capitalize transition-all ${
                activeFilter === block
                  ? "bg-[#17365D] text-white font-semibold shadow-xs"
                  : "bg-white/80 text-[#64748B] hover:text-[#102A43] border border-[#D9E8F5]"
              }`}
            >
              {block === "all" ? `All Tasks (${schedule.length})` : block}
            </button>
          ))}
        </div>

        <span className="text-xs text-[#64748B]">
          Showing {filteredSchedule.length} of {schedule.length} active tasks
        </span>
      </div>

      {/* Morning-to-Night Adaptive Timeline Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSchedule.map((item) => {
          const BlockIcon = BLOCK_ICONS[item.timeBlock];
          const isCompleted = item.status === "completed";
          const isSkipped = item.status === "skipped";
          const isIrrelevant = item.status === "irrelevant";

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-5 transition-all flex flex-col justify-between gap-4 ${
                isCompleted
                  ? "bg-emerald-50/80 border-emerald-300 shadow-xs"
                  : isSkipped || isIrrelevant
                    ? "bg-[#EDF2F7]/70 border-[#D9E8F5] opacity-75"
                    : "liquid-glass liquid-card"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-[#DCEEFF] border border-[#9CCBEE] text-[#102A43] shadow-xs">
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
                        ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                        : isSkipped
                          ? "bg-amber-50 text-amber-800 border-amber-300"
                          : isIrrelevant
                            ? "bg-red-50 text-red-700 border-red-300"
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
                  <div className="text-[11px] text-[#64748B] pt-1">
                    Condition anchor: {item.dataSourceOrAssumption}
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
                      ? "bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold"
                      : "liquid-btn-secondary hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {isCompleted ? "Completed" : "Mark Done"}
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
                      ? "bg-amber-100 text-amber-800 border-amber-300 font-semibold"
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
                      ? "bg-red-100 text-red-800 border-red-300 font-semibold"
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
