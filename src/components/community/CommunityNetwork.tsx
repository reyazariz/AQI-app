"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, Flag, ShieldCheck, Users } from "lucide-react";
import type {
  CommunityChallenge,
  CommunityReport,
  LeaderboardEntry,
} from "@/types/aeris";

interface CommunityNetworkProps {
  reports: CommunityReport[];
  onSubmitReport: (report: CommunityReport) => void;
  challenges: CommunityChallenge[];
  onToggleChallenge: (id: string) => void;
  leaderboard: LeaderboardEntry[];
}

export function CommunityNetwork({
  reports,
  onSubmitReport,
  challenges,
  onToggleChallenge,
  leaderboard,
}: CommunityNetworkProps) {
  const [category, setCategory] =
    useState<CommunityReport["category"]>("vehicle_idling");
  const [title, setTitle] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [description, setDescription] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locationLabel.trim()) return;
    onSubmitReport({
      id: `rep-${Date.now()}`,
      category,
      title: title.trim(),
      description: description.trim() || "Reported via Community Clean Air Network.",
      locationLabel: locationLabel.trim(),
      moderationStatus: "pending",
      createdAt: "Just now",
      hasPhoto: false,
    });
    setTitle("");
    setLocationLabel("");
    setDescription("");
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Community Reporting */}
        <div className="lg:col-span-5 liquid-glass rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
            <Flag className="w-4 h-4" />
            Report Local Pollution Event
          </div>
          <p className="text-xs text-[#64748B]">
            Reports enter moderation review before public neighbourhood display.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as CommunityReport["category"])
              }
              className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
            >
              <option value="vehicle_idling">Excessive Vehicle Idling</option>
              <option value="waste_burning">Open Waste Burning</option>
              <option value="dust_activity">Dust-Generating Activity</option>
              <option value="pollution_hotspot">Local Pollution Hotspot</option>
            </select>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short report title"
              required
              className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
            />

            <input
              type="text"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder="Location / Landmark"
              required
              className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Observed details..."
              rows={3}
              className="w-full rounded-xl liquid-input px-3 py-2 text-sm"
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl liquid-btn-primary font-semibold text-sm"
            >
              Submit for Moderation
            </button>
          </form>

          {submittedNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
              Report queued for moderation review.
            </div>
          )}
        </div>

        {/* Feed & Challenges */}
        <div className="lg:col-span-7 space-y-6">
          <div className="liquid-glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h2 className="text-base font-semibold text-[#102A43] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#17365D]" />
                Neighbourhood Reports
              </h2>
              <span className="text-xs text-[#64748B]">
                Moderated community feed
              </span>
            </div>

            <div className="space-y-3">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl arctic-surface p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-[#102A43]">
                        {r.title}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${
                          r.moderationStatus === "approved"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {r.moderationStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">{r.description}</p>
                    <div className="mt-2 text-[11px] text-[#94A3B8]">
                      {r.locationLabel} • {r.createdAt}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="liquid-glass rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[#102A43] mb-4">
              Community Clean Air Challenges
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-xl arctic-surface p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#102A43]">
                      {ch.title}
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">{ch.description}</p>
                    <div className="mt-2 text-[11px] text-[#94A3B8]">
                      {ch.participants} participants • {ch.verifiedMetric}
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleChallenge(ch.id)}
                    className={`w-full py-1.5 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                      ch.joined
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "liquid-btn-secondary"
                    }`}
                  >
                    {ch.joined && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    {ch.joined ? "Joined Challenge" : "Join Challenge"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Verified Participation Leaderboard */}
      <div className="liquid-glass rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#102A43]">
            <Award className="w-4 h-4 text-amber-600" />
            Verified Participation Leaderboard
          </div>
          <span className="text-xs text-[#64748B]">
            Ranked by verified actions &amp; participation—not unverified pollution claims
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D9E8F5] text-[#64748B]">
                <th className="py-2.5 px-3 font-semibold">Rank</th>
                <th className="py-2.5 px-3 font-semibold">Household</th>
                <th className="py-2.5 px-3 font-semibold">Neighbourhood</th>
                <th className="py-2.5 px-3 font-semibold">Verified Actions</th>
                <th className="py-2.5 px-3 text-right font-semibold">Points</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row) => (
                <tr
                  key={row.rank}
                  className="border-b border-[#EDF2F7] text-[#102A43] hover:bg-[#EDF2F7]/60 transition-colors"
                >
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#17365D]">
                    #{row.rank}
                  </td>
                  <td className="py-2.5 px-3 font-medium">{row.householdName}</td>
                  <td className="py-2.5 px-3 text-[#64748B]">
                    {row.neighbourhood}
                  </td>
                  <td className="py-2.5 px-3 font-mono">{row.verifiedActions}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#102A43]">
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
