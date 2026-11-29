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
  dotColor: string;
  glowClass: string;
} {
  if (aqi <= 50) {
    // Good — Green
    return {
      badgeBg: "bg-emerald-50",
      badgeText: "text-emerald-800",
      badgeBorder: "border-emerald-200",
      accentHex: "#16A34A",
      dotColor: "bg-emerald-500",
      glowClass: "",
    };
  }
  if (aqi <= 100) {
    // Moderate — Yellow / Amber (high contrast for light theme)
    return {
      badgeBg: "bg-amber-50",
      badgeText: "text-amber-800",
      badgeBorder: "border-amber-200",
      accentHex: "#D97706",
      dotColor: "bg-amber-500",
      glowClass: "",
    };
  }
  if (aqi <= 150) {
    // Unhealthy for Sensitive Groups / Poor — Orange
    return {
      badgeBg: "bg-orange-50",
      badgeText: "text-orange-800",
      badgeBorder: "border-orange-200",
      accentHex: "#EA580C",
      dotColor: "bg-orange-500",
      glowClass: "",
    };
  }
  if (aqi <= 200) {
    // Unhealthy / Very Poor — Red
    return {
      badgeBg: "bg-red-50",
      badgeText: "text-red-800",
      badgeBorder: "border-red-200",
      accentHex: "#DC2626",
      dotColor: "bg-red-500",
      glowClass: "",
    };
  }
  // Very Unhealthy / Severe — Purple
  return {
    badgeBg: "bg-purple-50",
    badgeText: "text-purple-800",
    badgeBorder: "border-purple-200",
    accentHex: "#9333EA",
    dotColor: "bg-purple-600",
    glowClass: "",
  };
}

export function formatTimestamp(iso: string): string {
  if (!iso) return "Unavailable";
  try {
    const date = new Date(iso);
    if (isNaN(date.getTime())) return "Unavailable";
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Unavailable";
  }
}
