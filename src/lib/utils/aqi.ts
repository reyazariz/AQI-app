import type { AQICategory } from "@/types/aeris";

export function getAQICategory(aqi: number): AQICategory {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

export function getAQIColorToken(aqi: number): {
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  accentHex: string;
  glowClass: string;
} {
  if (aqi <= 50) {
    return {
      badgeBg: "bg-emerald-500/15",
      badgeText: "text-emerald-300",
      badgeBorder: "border-emerald-500/30",
      accentHex: "#10b981",
      glowClass: "shadow-[0_0_24px_-6px_rgba(16,185,129,0.4)]",
    };
  }
  if (aqi <= 100) {
    return {
      badgeBg: "bg-amber-400/15",
      badgeText: "text-amber-300",
      badgeBorder: "border-amber-400/30",
      accentHex: "#fbbf24",
      glowClass: "shadow-[0_0_24px_-6px_rgba(251,191,36,0.35)]",
    };
  }
  if (aqi <= 150) {
    return {
      badgeBg: "bg-orange-500/15",
      badgeText: "text-orange-300",
      badgeBorder: "border-orange-500/30",
      accentHex: "#f97316",
      glowClass: "shadow-[0_0_24px_-6px_rgba(249,115,22,0.35)]",
    };
  }
  if (aqi <= 200) {
    return {
      badgeBg: "bg-rose-500/15",
      badgeText: "text-rose-300",
      badgeBorder: "border-rose-500/30",
      accentHex: "#f43f5e",
      glowClass: "shadow-[0_0_24px_-6px_rgba(244,63,94,0.35)]",
    };
  }
  return {
    badgeBg: "bg-purple-500/15",
    badgeText: "text-purple-300",
    badgeBorder: "border-purple-500/30",
    accentHex: "#a855f7",
    glowClass: "shadow-[0_0_24px_-6px_rgba(168,85,247,0.4)]",
  };
}

export function formatTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
