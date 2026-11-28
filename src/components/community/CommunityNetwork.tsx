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
        <div className="lg:col-span-5 rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <Flag className="w-4 h-4" />
            Report Local Pollution Event
          </div>
          <p className="text-xs text-slate-400">
            Reports enter moderation review before public neighbourhood display.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as CommunityReport["category"])
              }
              className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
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
              className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
            />

            <input
              type="text"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder="Location / Landmark"
              required
              className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
            />

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Observed details..."
              rows={3}
              className="w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition-colors"
            >
              Submit for Moderation
            </button>
          </form>

          {submittedNotice && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs text-emerald-200 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Report queued for moderation review.
            </div>
          )}
        </div>

        {/* Feed & Challenges */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" />
                Neighbourhood Reports
              </h2>
              <span className="text-xs text-slate-400">
                Moderated community feed
              </span>
            </div>

            <div className="space-y-3">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl bg-[#060b14]/80 border border-white/[0.07] p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-100">
                        {r.title}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border ${
                          r.moderationStatus === "approved"
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/25"
                            : "bg-amber-500/15 text-amber-300 border-amber-500/25"
                        }`}
                      >
                        {r.moderationStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{r.description}</p>
                    <div className="mt-2 text-[11px] text-slate-500">
                      {r.locationLabel} • {r.createdAt}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6">
            <h2 className="text-base font-semibold text-white mb-4">
              Community Clean Air Challenges
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-xl bg-[#060b14]/80 border border-white/[0.07] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-100">
                      {ch.title}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{ch.description}</p>
                    <div className="mt-2 text-[11px] text-slate-500">
                      {ch.participants} participants • {ch.verifiedMetric}
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleChallenge(ch.id)}
                    className={`w-full py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-1.5 ${
                      ch.joined
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/35"
                        : "bg-white/[0.04] text-slate-200 border-white/10 hover:bg-white/[0.08]"
                    }`}
                  >
                    {ch.joined && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {ch.joined ? "Joined Challenge" : "Join Challenge"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Verified Participation Leaderboard */}
      <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Award className="w-4 h-4 text-amber-400" />
            Verified Participation Leaderboard
          </div>
          <span className="text-xs text-slate-400">
            Ranked by verified actions & participation—not unverified pollution claims
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] text-slate-400">
                <th className="py-2.5 px-3">Rank</th>
                <th className="py-2.5 px-3">Household</th>
                <th className="py-2.5 px-3">Neighbourhood</th>
                <th className="py-2.5 px-3">Verified Actions</th>
                <th className="py-2.5 px-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row) => (
                <tr
                  key={row.rank}
                  className="border-b border-white/[0.04] text-slate-200"
                >
                  <td className="py-2.5 px-3 font-mono text-emerald-400">
                    #{row.rank}
                  </td>
                  <td className="py-2.5 px-3 font-medium">{row.householdName}</td>
                  <td className="py-2.5 px-3 text-slate-400">
                    {row.neighbourhood}
                  </td>
                  <td className="py-2.5 px-3 font-mono">{row.verifiedActions}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-cyan-300">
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
