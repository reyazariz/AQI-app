import React, { useState, useEffect } from "react";
import { getAQICategory, getAQIColorToken } from "@/lib/utils/aqi";

interface AQIGaugeProps {
  aqi: number | null;
}

export function AQIGauge({ aqi }: AQIGaugeProps) {
  const hasReading = aqi != null;
  const safeAqi = aqi ?? 0;
  const token = getAQIColorToken(safeAqi);
  const category = hasReading ? getAQICategory(safeAqi) : "Unavailable";
  const maxAqi = 500;
  const fraction = hasReading ? Math.min(safeAqi / maxAqi, 1) : 0;

  const R = 72;
  const cx = 90;
  const cy = 90;
  const startAngle = 210;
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
  const needleAngle = startAngle + fraction * totalArc;
  const needleTip = polarToXY(needleAngle, R - 10);
  const needleBase = polarToXY(needleAngle, 14);

  const segments = [
    { from: 0, to: 0.1, color: "#16A34A" },
    { from: 0.1, to: 0.2, color: "#D97706" },
    { from: 0.2, to: 0.3, color: "#EA580C" },
    { from: 0.3, to: 0.4, color: "#DC2626" },
    { from: 0.4, to: 0.6, color: "#9333EA" },
    { from: 0.6, to: 1.0, color: "#7E22CE" },
  ];

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(t);
  }, []);

  const strokeColor = hasReading ? token.accentHex : "#94A3B8";

  return (
    <div className="relative flex flex-col items-center select-none">
      <svg width={180} height={130} viewBox="0 0 180 130" className="overflow-visible">
        <path
          d={describeArc(startAngle, endAngle, R)}
          fill="none"
          stroke="#DCEEFF"
          strokeWidth={12}
          strokeLinecap="round"
        />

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

        {mounted && fraction > 0 && (
          <path
            d={describeArc(startAngle, fillEnd, R)}
            fill="none"
            stroke={strokeColor}
            strokeWidth={12}
            strokeLinecap="round"
          />
        )}

        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((f, i) => {
          const a = startAngle + f * totalArc;
          const inner = polarToXY(a, R - 20);
          const outer = polarToXY(a, R - 14);
          return (
            <line
              key={i}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#94A3B8"
              strokeWidth={1.5}
            />
          );
        })}

        {mounted && hasReading && (
          <line
            x1={needleBase.x}
            y1={needleBase.y}
            x2={needleTip.x}
            y2={needleTip.y}
            stroke="#102A43"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        )}
        <circle cx={cx} cy={cy} r={6} fill="#102A43" />
        <circle cx={cx} cy={cy} r={2.5} fill="#FFFFFF" />

        <text
          x={cx}
          y={cy + 26}
          textAnchor="middle"
          fontSize={22}
          fontWeight="700"
          fontFamily="monospace"
          fill="#102A43"
        >
          {hasReading ? safeAqi : "—"}
        </text>
        <text x={cx} y={cy + 40} textAnchor="middle" fontSize={9} fill="#64748B" fontFamily="sans-serif">
          US AQI
        </text>
      </svg>

      <div
        className={`mt-1 px-3 py-0.5 rounded-full text-xs font-semibold border ${
          hasReading
            ? `${token.badgeBg} ${token.badgeText} ${token.badgeBorder}`
            : "bg-[#EDF2F7] text-[#64748B] border-[#D9E8F5]"
        }`}
      >
        {category}
      </div>

      <div className="mt-3 flex items-center gap-2 text-[10px] text-[#64748B] flex-wrap justify-center">
        {[
          { label: "Good", color: "#16A34A" },
          { label: "Moderate", color: "#D97706" },
          { label: "Poor", color: "#EA580C" },
          { label: "Very Poor", color: "#DC2626" },
          { label: "Severe", color: "#9333EA" },
        ].map((s) => (
          <span key={s.label} className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full inline-block" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
