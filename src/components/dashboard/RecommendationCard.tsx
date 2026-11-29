import React from "react";
import {
  Car,
  HeartPulse,
  Home,
  Leaf,
  ShieldCheck,
} from "lucide-react";
import type { RecommendationCategory, RecommendationItem } from "@/types/aeris";

export const CATEGORY_META: Record<
  RecommendationCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }
> = {
  health_outdoor: {
    label: "Health & Outdoor",
    icon: HeartPulse,
    accent: "text-rose-700 bg-rose-50 border-rose-200",
  },
  transportation: {
    label: "Transportation",
    icon: Car,
    accent: "text-[#17365D] bg-[#DCEEFF] border-[#9CCBEE]",
  },
  home_environment: {
    label: "Home Environment",
    icon: Home,
    accent: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  family_safety: {
    label: "Family Safety",
    icon: ShieldCheck,
    accent: "text-amber-800 bg-amber-50 border-amber-200",
  },
  sustainable_lifestyle: {
    label: "Sustainable Lifestyle",
    icon: Leaf,
    accent: "text-[#102A43] bg-[#EDF2F7] border-[#D9E8F5]",
  },
};

interface RecommendationCardProps {
  item: RecommendationItem;
}

export function RecommendationCard({ item }: RecommendationCardProps) {
  const meta = CATEGORY_META[item.category];
  const Icon = meta.icon;

  return (
    <div
      key={item.id}
      className="liquid-glass liquid-card rounded-2xl p-5 flex flex-col justify-between gap-4"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${meta.accent}`}
          >
            <Icon className="w-3.5 h-3.5" />
            {meta.label}
          </span>
          <span className="text-[11px] font-medium text-[#64748B]">
            Effort: {item.effort}
          </span>
        </div>

        <h3 className="mt-3 text-sm font-semibold text-[#102A43]">
          {item.title}
        </h3>
        <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed">
          {item.action}
        </p>

        <div className="mt-3 rounded-xl bg-[#EDF2F7]/80 border border-[#D9E8F5] p-3 text-xs space-y-1.5">
          <div>
            <span className="text-[#102A43] font-semibold">
              Why it matters:{" "}
            </span>
            <span className="text-[#64748B]">{item.reason}</span>
          </div>
          <div>
            <span className="text-[#17365D] font-semibold">
              Expected benefit:{" "}
            </span>
            <span className="text-[#64748B]">{item.expectedBenefit}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-2 border-t border-[#D9E8F5]">
        <span>Window: {item.timeWindow}</span>
        <span className="truncate max-w-[160px]" title={item.dataSourceOrAssumption}>
          {item.dataSourceOrAssumption}
        </span>
      </div>
    </div>
  );
}
