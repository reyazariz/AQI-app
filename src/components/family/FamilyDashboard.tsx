"use client";

import React, { useState } from "react";
import {
  HeartHandshake,
  PlusCircle,
  Trophy,
  Wind,
  UserCircle2,
  Sparkles,
} from "lucide-react";
import type { FamilyActivity, FamilyMember } from "@/types/aeris";
import { AQIGauge } from "./AQIGauge";
import { EditableField } from "./EditableField";

interface FamilyDashboardProps {
  members: FamilyMember[];
  activities: FamilyActivity[];
  onLogActivity: (activity: Omit<FamilyActivity, "id" | "loggedAt">) => void;
  aqi?: number | null;
}

const CATEGORY_POINTS: Record<FamilyActivity["category"], number> = {
  transport: 15,
  habits: 10,
  energy: 8,
  indoor: 12,
  community: 10,
};

export function FamilyDashboard({
  members: initialMembers,
  activities,
  onLogActivity,
  aqi = null,
}: FamilyDashboardProps) {
  const [members, setMembers] = useState<FamilyMember[]>(initialMembers);
  const [memberId, setMemberId] = useState(initialMembers[0]?.id ?? "fm-1");
  const [category, setCategory] = useState<FamilyActivity["category"]>("transport");
  const [title, setTitle] = useState("");

  const totalPoints = activities.reduce((sum, a) => sum + a.points, 0);
  const familyScore = Math.min(100, Math.round(35 + totalPoints * 0.9));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const member = members.find((m) => m.id === memberId) ?? members[0];
    onLogActivity({
      memberId: member.id,
      memberName: member.name,
      category,
      title: title.trim(),
      points: CATEGORY_POINTS[category],
    });
    setTitle("");
  };

  const updateMemberName = (id: string, name: string) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, name } : m)));
  };
  const updateMemberRole = (id: string, role: string) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="liquid-glass rounded-2xl p-6 flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
            <HeartHandshake className="w-4 h-4" />
            Family Clean Air Score
          </div>
          <h1 className="mt-1 text-xl font-semibold text-[#102A43]">
            Household Sustainability &amp; Clean-Air Action Tracker
          </h1>
          <p className="mt-1 text-xs text-[#64748B]">
            Transparent activity score out of 100 (sustainability &amp; habit engagement metric—not a medical health rating).
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-2xl bg-[#DCEEFF]/65 border border-[#9CCBEE]/60 px-5 py-3.5">
          <div>
            <div className="text-[11px] font-medium text-[#17365D]">Family Score</div>
            <div className="text-3xl font-mono font-bold text-[#102A43]">
              {familyScore}
              <span className="text-sm text-[#64748B] font-normal">/100</span>
            </div>
          </div>
          <Trophy className="w-8 h-8 text-amber-600" />
        </div>
      </div>

      {/* Current AQI Gauge Card */}
      <div className="liquid-glass rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Wind className="w-4 h-4 text-[#17365D]" />
          <span className="text-sm font-semibold text-[#102A43]">Current Outdoor AQI Context</span>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-8">
          <AQIGauge aqi={aqi} />

          <div className="flex-1 space-y-3 w-full">
            <div className="rounded-xl arctic-surface p-4">
              <div className="text-[11px] font-semibold text-[#17365D] uppercase tracking-wider mb-1">
                Household Guidance
              </div>
              <p className="text-sm text-[#102A43] leading-relaxed">
                {aqi == null
                  ? "Outdoor AQI data is currently unavailable. Refresh or select a monitoring location in the header."
                  : aqi <= 50
                    ? "Air quality is good. Outdoor activities are appropriate for all household members."
                    : aqi <= 100
                      ? "Moderate air quality. Sensitive individuals should monitor symptoms during prolonged exertion."
                      : aqi <= 150
                        ? "Sensitive groups (children, elderly, respiratory conditions) should reduce prolonged outdoor exertion."
                        : aqi <= 200
                          ? "Poor air quality. Limit prolonged outdoor activity and keep windows closed."
                          : "Very poor / severe conditions. Avoid outdoor activity and run HEPA filtration indoors."}
              </p>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[#64748B] mb-1">AQI Severity Reference Scale</div>
              <div
                className="h-2.5 w-full rounded-full overflow-hidden border border-[#D9E8F5]"
                style={{
                  background: "linear-gradient(to right, #16A34A, #65A30D, #D97706, #EA580C, #DC2626, #9333EA)",
                }}
              />
              <div className="flex justify-between text-[10px] text-[#64748B] font-mono mt-1">
                <span>0</span>
                <span>50</span>
                <span>100</span>
                <span>150</span>
                <span>200</span>
                <span>300+</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <Sparkles className="w-3.5 h-3.5 text-[#17365D]" />
              Synchronized with your selected monitoring location
            </div>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={handleAdd} className="liquid-glass rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#102A43] flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#17365D]" />
              Log Family Clean-Air Action
            </h2>

            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="liquid-input w-full rounded-xl px-3 py-2 text-sm"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.role})
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FamilyActivity["category"])}
              className="liquid-input w-full rounded-xl px-3 py-2 text-sm"
            >
              <option value="transport">Low-Emission Transport (+15 pts)</option>
              <option value="indoor">Indoor Air Improvement (+12 pts)</option>
              <option value="habits">Sustainable Daily Habit (+10 pts)</option>
              <option value="community">Community Participation (+10 pts)</option>
              <option value="energy">Energy-Saving Action (+8 pts)</option>
            </select>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Took metro instead of car"
              required
              className="liquid-input w-full rounded-xl px-3 py-2 text-sm"
            />

            <button
              type="submit"
              className="liquid-btn-primary w-full py-2.5 rounded-xl font-semibold text-sm"
            >
              Add Activity
            </button>
          </form>

          <div className="liquid-glass rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#102A43] flex items-center gap-2">
              <UserCircle2 className="w-4 h-4 text-[#17365D]" />
              Family Members
              <span className="ml-auto text-[10px] font-normal text-[#64748B]">
                Click name or role to edit
              </span>
            </h2>
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl arctic-surface px-3.5 py-3 text-xs"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-[#102A43]">
                    <EditableField
                      value={m.name}
                      onSave={(v) => updateMemberName(m.id, v)}
                      placeholder="Name"
                    />
                  </span>
                  <span className="text-[#64748B]">
                    <EditableField
                      value={m.role}
                      onSave={(v) => updateMemberRole(m.id, v)}
                      placeholder="Role"
                      small
                    />
                  </span>
                </div>
                <span className="font-mono text-[#17365D] font-semibold px-2.5 py-1 rounded-lg bg-[#EDF2F7] border border-[#D9E8F5]">
                  {m.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="lg:col-span-7 liquid-glass rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#102A43] mb-4">
            Recent Household Actions
          </h2>
          <div className="space-y-3">
            {activities.length === 0 && (
              <div className="text-center text-[#64748B] text-sm py-10">
                No activities logged yet — add your first action above.
              </div>
            )}
            {activities.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between gap-3 rounded-xl arctic-surface px-4 py-3"
              >
                <div>
                  <div className="text-sm font-medium text-[#102A43]">{act.title}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    {act.memberName} • {act.category} • {act.loggedAt}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-mono font-semibold text-emerald-800 shrink-0">
                  +{act.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
