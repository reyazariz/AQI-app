"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  HeartHandshake,
  PlusCircle,
  Trophy,
  Pencil,
  Check,
  X,
  Wind,
  UserCircle2,
  Sparkles,
} from "lucide-react";
import type { FamilyActivity, FamilyMember } from "@/types/aeris";

interface FamilyDashboardProps {
  members: FamilyMember[];
  activities: FamilyActivity[];
  onLogActivity: (activity: Omit<FamilyActivity, "id" | "loggedAt">) => void;
}

const CATEGORY_POINTS: Record<FamilyActivity["category"], number> = {
  transport: 15,
  habits: 10,
  energy: 8,
  indoor: 12,
  community: 10,
};

/* ── AQI colour helpers ─────────────────────────────── */
function aqiColor(aqi: number) {
  if (aqi <= 50) return { stroke: "#22c55e", glow: "#16a34a", label: "Good", text: "text-green-400" };
  if (aqi <= 100) return { stroke: "#facc15", glow: "#ca8a04", label: "Moderate", text: "text-yellow-400" };
  if (aqi <= 150) return { stroke: "#f97316", glow: "#ea580c", label: "Unhealthy (Sensitive)", text: "text-orange-400" };
  if (aqi <= 200) return { stroke: "#ef4444", glow: "#dc2626", label: "Unhealthy", text: "text-red-400" };
  if (aqi <= 300) return { stroke: "#a855f7", glow: "#9333ea", label: "Very Unhealthy", text: "text-purple-400" };
  return { stroke: "#7f1d1d", glow: "#991b1b", label: "Hazardous", text: "text-red-800" };
}

/* ── SVG Arc gauge ──────────────────────────────────── */
function AQIGauge({ aqi }: { aqi: number }) {
  const col = aqiColor(aqi);
  const maxAqi = 500;
  const fraction = Math.min(aqi / maxAqi, 1);

  // Arc from 210° to 330° (240° sweep) — displayed as SVG arcs
  const R = 72;
  const cx = 90;
  const cy = 90;
  const startAngle = 210; // degrees
  const totalArc = 240;

  function polarToXY(angleDeg: number, r: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describeArc(startDeg: number, endDeg: number, r: number) {
    const s = polarToXY(startDeg, r);
    const e = polarToXY(endDeg, r);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
  }

  const endAngle = startAngle + totalArc;
  const fillEnd = startAngle + fraction * totalArc;

  // needle
  const needleAngle = startAngle + fraction * totalArc;
  const needleTip = polarToXY(needleAngle, R - 10);
  const needleBase = polarToXY(needleAngle, 14);

  // Colour stops for the track gradient segments
  const segments = [
    { from: 0, to: 0.1, color: "#22c55e" },
    { from: 0.1, to: 0.2, color: "#84cc16" },
    { from: 0.2, to: 0.3, color: "#facc15" },
    { from: 0.3, to: 0.4, color: "#f97316" },
    { from: 0.4, to: 0.6, color: "#ef4444" },
    { from: 0.6, to: 0.8, color: "#a855f7" },
    { from: 0.8, to: 1.0, color: "#7f1d1d" },
  ];

  const [mounted, setMounted] = useState(false);
  const [hover, setHover] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMounted(true), 50); return () => clearTimeout(t); }, []);

  return (
    <div
      className="relative flex flex-col items-center select-none group"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <svg
        width={180}
        height={130}
        viewBox="0 0 180 130"
        className="overflow-visible"
        style={{ filter: hover ? `drop-shadow(0 0 18px ${col.glow}55)` : "none", transition: "filter 0.3s ease" }}
      >
        <defs>
          <filter id="gaugeGlow">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background track */}
        <path
          d={describeArc(startAngle, endAngle, R)}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth={12}
          strokeLinecap="round"
        />

        {/* Coloured segment arcs */}
        {segments.map((seg, i) => {
          const sDeg = startAngle + seg.from * totalArc;
          const eDeg = startAngle + seg.to * totalArc;
          return (
            <path
              key={i}
              d={describeArc(sDeg, eDeg, R)}
              fill="none"
              stroke={seg.color}
              strokeWidth={12}
              strokeLinecap={i === 0 ? "round" : i === segments.length - 1 ? "round" : "butt"}
              opacity={0.22}
            />
          );
        })}

        {/* Active fill arc */}
        {mounted && fraction > 0 && (
          <path
            d={describeArc(startAngle, fillEnd, R)}
            fill="none"
            stroke={col.stroke}
            strokeWidth={12}
            strokeLinecap="round"
            filter="url(#gaugeGlow)"
            style={{
              transition: "stroke 0.5s ease",
            }}
          />
        )}

        {/* Tick marks */}
        {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((f, i) => {
          const a = startAngle + f * totalArc;
          const inner = polarToXY(a, R - 20);
          const outer = polarToXY(a, R - 14);
          return (
            <line
              key={i}
              x1={inner.x} y1={inner.y}
              x2={outer.x} y2={outer.y}
              stroke="rgba(255,255,255,0.18)"
              strokeWidth={i % 5 === 0 ? 2 : 1}
            />
          );
        })}

        {/* Needle */}
        {mounted && (
          <line
            x1={needleBase.x}
            y1={needleBase.y}
            x2={needleTip.x}
            y2={needleTip.y}
            stroke={col.stroke}
            strokeWidth={2.5}
            strokeLinecap="round"
            style={{ transition: "x2 0.6s cubic-bezier(.34,1.56,.64,1), y2 0.6s cubic-bezier(.34,1.56,.64,1), stroke 0.5s ease" }}
          />
        )}
        {/* Needle pivot */}
        <circle cx={cx} cy={cy} r={6} fill={col.stroke} style={{ transition: "fill 0.5s" }} />
        <circle cx={cx} cy={cy} r={3} fill="#060b14" />

        {/* AQI value */}
        <text
          x={cx}
          y={cy + 26}
          textAnchor="middle"
          fontSize={22}
          fontWeight="700"
          fontFamily="monospace"
          fill={col.stroke}
          style={{ transition: "fill 0.5s" }}
        >
          {aqi}
        </text>
        <text x={cx} y={cy + 40} textAnchor="middle" fontSize={9} fill="rgba(255,255,255,0.4)" fontFamily="sans-serif">
          AQI
        </text>
      </svg>

      {/* Label pill */}
      <div
        className="mt-1 px-3 py-0.5 rounded-full text-xs font-semibold tracking-wide border"
        style={{
          color: col.stroke,
          borderColor: col.stroke + "44",
          background: col.stroke + "18",
          transition: "all 0.5s",
        }}
      >
        {col.label}
      </div>

      {/* AQI scale legend */}
      <div className="mt-3 flex items-center gap-1.5 text-[9px] text-slate-500 flex-wrap justify-center">
        {[
          { label: "Good", color: "#22c55e" },
          { label: "Moderate", color: "#facc15" },
          { label: "Unhealthy", color: "#f97316" },
          { label: "Very Unhealthy", color: "#a855f7" },
          { label: "Hazardous", color: "#7f1d1d" },
        ].map((s) => (
          <span key={s.label} className="flex items-center gap-0.5">
            <span className="w-2 h-2 rounded-full inline-block" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── Inline edit field ─────────────────────────────── */
function EditableField({
  value,
  onSave,
  placeholder,
  small,
}: {
  value: string;
  onSave: (v: string) => void;
  placeholder?: string;
  small?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) ref.current?.focus();
  }, [editing]);

  const commit = () => {
    if (draft.trim()) onSave(draft.trim());
    setEditing(false);
  };
  const cancel = () => { setDraft(value); setEditing(false); };

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1">
        <input
          ref={ref}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") cancel(); }}
          placeholder={placeholder}
          className={`iris-input rounded-lg bg-[#060b14] border border-emerald-500/40 px-2 py-0.5 text-white focus:outline-none ${small ? "text-xs w-28" : "text-sm w-36"}`}
        />
        <button onClick={commit} className="text-emerald-400 hover:text-emerald-300 iris-btn">
          <Check className="w-3.5 h-3.5" />
        </button>
        <button onClick={cancel} className="text-slate-500 hover:text-slate-400 iris-btn">
          <X className="w-3.5 h-3.5" />
        </button>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 cursor-pointer group/edit"
      onClick={() => { setDraft(value); setEditing(true); }}
    >
      <span>{value}</span>
      <Pencil className="w-3 h-3 opacity-0 group-hover/edit:opacity-60 text-emerald-400 transition-opacity" />
    </span>
  );
}

/* ── Main component ─────────────────────────────────── */
export function FamilyDashboard({
  members: initialMembers,
  activities,
  onLogActivity,
}: FamilyDashboardProps) {
  const [members, setMembers] = useState<FamilyMember[]>(initialMembers);
  const [memberId, setMemberId] = useState(initialMembers[0]?.id ?? "fm-1");
  const [category, setCategory] = useState<FamilyActivity["category"]>("transport");
  const [title, setTitle] = useState("");
  // Fake current AQI for demo (in real app this would come from env data)
  const [demoAqi] = useState(() => Math.floor(Math.random() * 180) + 40);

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

  const col = aqiColor(demoAqi);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="iris-card rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6 flex flex-wrap items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <HeartHandshake className="w-4 h-4" />
            Family Clean Air Score
          </div>
          <h1 className="mt-1 text-xl font-semibold text-white">
            Household Sustainability &amp; Clean-Air Action Tracker
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Transparency metric (0-100) based on verified sustainability actions — not a medical rating.
          </p>
        </div>
        <div className="flex items-center gap-4 rounded-2xl bg-[#060b14] border border-emerald-500/30 px-5 py-3.5 iris-stat">
          <div>
            <div className="text-[11px] text-slate-400">Family Score</div>
            <div className="text-3xl font-mono font-bold text-emerald-300">
              {familyScore}
              <span className="text-sm text-slate-500 font-normal">/100</span>
            </div>
          </div>
          <Trophy className="w-8 h-8 text-amber-400" />
        </div>
      </div>

      {/* ── Current AQI Gauge card ── */}
      <div className="iris-card rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Wind className={`w-4 h-4 ${col.text}`} style={{ transition: "color 0.5s" }} />
          <span className="text-sm font-semibold text-white">Current Outdoor AQI</span>
          <span className="ml-auto text-[10px] text-slate-500 italic">Hover gauge to interact</span>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-8">
          {/* Gauge */}
          <AQIGauge aqi={demoAqi} />

          {/* Quick health context */}
          <div className="flex-1 space-y-3">
            <div className="rounded-xl bg-[#060b14] border border-white/[0.07] p-4 iris-stat">
              <div className="text-[11px] text-slate-400 uppercase tracking-wider mb-1">Health Guidance</div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {demoAqi <= 50
                  ? "Air quality is satisfactory. Outdoor activities are safe for everyone including sensitive groups."
                  : demoAqi <= 100
                  ? "Acceptable air quality. Unusually sensitive individuals may experience minor symptoms."
                  : demoAqi <= 150
                  ? "Sensitive groups (children, elderly, asthma) should reduce prolonged outdoor exertion."
                  : demoAqi <= 200
                  ? "Everyone may begin to experience health effects. Limit prolonged outdoor activity."
                  : "Health emergency conditions. Avoid all outdoor activity — keep windows sealed."}
              </p>
            </div>
            {/* Coloured scale bar */}
            <div>
              <div className="text-[10px] text-slate-500 mb-1">AQI Scale</div>
              <div className="h-2.5 w-full rounded-full overflow-hidden" style={{
                background: "linear-gradient(to right, #22c55e, #84cc16, #facc15, #f97316, #ef4444, #a855f7, #7f1d1d)"
              }} />
              <div className="flex justify-between text-[9px] text-slate-500 mt-0.5">
                <span>0</span><span>50</span><span>100</span><span>150</span><span>200</span><span>300</span><span>500</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              Connect your location to load live AQI
            </div>
          </div>
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Log Action + Members */}
        <div className="lg:col-span-5 space-y-5">
          {/* Log form */}
          <form
            onSubmit={handleAdd}
            className="iris-card rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5 space-y-3"
          >
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              Log Family Clean-Air Action
            </h2>

            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="iris-input w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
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
              className="iris-input w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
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
              className="iris-input w-full rounded-xl bg-[#060b14] border border-white/10 px-3 py-2 text-sm text-white"
            />

            <button
              type="submit"
              className="iris-btn w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm"
            >
              Add Activity
            </button>
          </form>

          {/* Member contributions with inline edit */}
          <div className="iris-card rounded-2xl bg-[#0b1220] border border-white/[0.08] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <UserCircle2 className="w-4 h-4 text-cyan-400" />
              Family Members
              <span className="ml-auto text-[10px] text-slate-500">Click name or role to edit</span>
            </h2>
            {members.map((m) => (
              <div
                key={m.id}
                className="iris-row flex items-center justify-between rounded-xl bg-[#060b14] border border-white/[0.06] px-3.5 py-3 text-xs"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-slate-100">
                    <EditableField
                      value={m.name}
                      onSave={(v) => updateMemberName(m.id, v)}
                      placeholder="Name"
                    />
                  </span>
                  <span className="text-slate-400 italic">
                    <EditableField
                      value={m.role}
                      onSave={(v) => updateMemberRole(m.id, v)}
                      placeholder="Role"
                      small
                    />
                  </span>
                </div>
                <span className="font-mono text-emerald-300 font-semibold iris-badge">
                  {m.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="lg:col-span-7 iris-card rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6">
          <h2 className="text-base font-semibold text-white mb-4">
            Recent Household Actions
          </h2>
          <div className="space-y-3">
            {activities.length === 0 && (
              <div className="text-center text-slate-500 text-sm py-10">
                No activities logged yet — add your first action above.
              </div>
            )}
            {activities.map((act) => (
              <div
                key={act.id}
                className="iris-row flex items-center justify-between gap-3 rounded-xl bg-[#060b14]/80 border border-white/[0.07] px-4 py-3"
              >
                <div>
                  <div className="text-sm font-medium text-slate-100">{act.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {act.memberName} &bull; {act.category} &bull; {act.loggedAt}
                  </div>
                </div>
                <span className="iris-badge px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-xs font-mono text-emerald-300 shrink-0">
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
