import type {
  DailyTrendPoint,
  EnvironmentalDataset,
  HourlyTrendPoint,
} from "@/types/aeris";
import { getAQICategory } from "@/lib/utils/aqi";

export interface CityPreset {
  name: string;
  latitude: number;
  longitude: number;
  region: string;
}

export const PRESET_CITIES: CityPreset[] = [
  { name: "New Delhi", latitude: 28.6139, longitude: 77.209, region: "India" },
  { name: "Lahore", latitude: 31.5204, longitude: 74.3587, region: "Pakistan" },
  { name: "Bengaluru", latitude: 12.9716, longitude: 77.5946, region: "India" },
  { name: "London", latitude: 51.5072, longitude: -0.1276, region: "UK" },
  { name: "San Francisco", latitude: 37.7749, longitude: -122.4194, region: "USA" },
  { name: "Beijing", latitude: 39.9042, longitude: 116.4074, region: "China" },
];

export interface EnvironmentalProvider {
  name: string;
  fetchEnvironment(
    locationName: string,
    lat: number,
    lng: number
  ): Promise<EnvironmentalDataset>;
}

/**
 * Live adapter using Open-Meteo Air Quality & Weather APIs (no API key required).
 */
export class OpenMeteoProvider implements EnvironmentalProvider {
  name = "Open-Meteo Air Quality & Weather API";

  async fetchEnvironment(
    locationName: string,
    lat: number,
    lng: number
  ): Promise<EnvironmentalDataset> {
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,carbon_monoxide&hourly=us_aqi,pm2_5,pm10&past_days=3&forecast_days=4&timezone=auto`;
    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);

    try {
      const [aqRes, wxRes] = await Promise.all([
        fetch(aqUrl, { signal: controller.signal, next: { revalidate: 300 } }),
        fetch(wxUrl, { signal: controller.signal, next: { revalidate: 300 } }),
      ]);

      if (!aqRes.ok || !wxRes.ok) {
        throw new Error(`Upstream status ${aqRes.status}/${wxRes.status}`);
      }

      const aq = await aqRes.json();
      const wx = await wxRes.json();

      const curAq = aq.current ?? {};
      const curWx = wx.current ?? {};

      const aqi = Math.round(Number(curAq.us_aqi ?? 0));
      const hourlyTimes: string[] = aq.hourly?.time ?? [];
      const hourlyAqi: (number | null)[] = aq.hourly?.us_aqi ?? [];
      const hourlyPm25: (number | null)[] = aq.hourly?.pm2_5 ?? [];
      const hourlyPm10: (number | null)[] = aq.hourly?.pm10 ?? [];

      const nowIso = curAq.time ?? new Date().toISOString();
      const nowIndex = Math.max(
        0,
        hourlyTimes.findIndex((t) => t >= nowIso.slice(0, 13))
      );

      // Build 24h window (last 18h + next 6h forecast)
      const start24 = Math.max(0, nowIndex - 18);
      const end24 = Math.min(hourlyTimes.length, start24 + 24);
      const hourly24h: HourlyTrendPoint[] = [];
      for (let i = start24; i < end24; i++) {
        const t = hourlyTimes[i];
        hourly24h.push({
          time: t ? t.slice(11, 16) : `${i}:00`,
          aqi: Math.round(Number(hourlyAqi[i] ?? aqi)),
          pm25: Number((hourlyPm25[i] ?? curAq.pm2_5 ?? 0).toFixed(1)),
          pm10: Number((hourlyPm10[i] ?? curAq.pm10 ?? 0).toFixed(1)),
          isForecast: i > nowIndex,
        });
      }

      // Compute trend from 3 hours ago vs now
      const prevAqi =
        nowIndex >= 3 && hourlyAqi[nowIndex - 3] != null
          ? Number(hourlyAqi[nowIndex - 3])
          : aqi;
      const diff = aqi - prevAqi;
      const trend: "rising" | "falling" | "stable" =
        diff >= 8 ? "rising" : diff <= -8 ? "falling" : "stable";

      // Aggregate 7-day trend (past 3 days + today + 3 forecast days)
      const dayBuckets = new Map<
        string,
        { aqi: number[]; pm25: number[]; pm10: number[]; isForecast: boolean }
      >();
      const todayKey = nowIso.slice(0, 10);

      hourlyTimes.forEach((t, idx) => {
        const dayKey = t.slice(0, 10);
        if (!dayBuckets.has(dayKey)) {
          dayBuckets.set(dayKey, {
            aqi: [],
            pm25: [],
            pm10: [],
            isForecast: dayKey > todayKey,
          });
        }
        const b = dayBuckets.get(dayKey)!;
        if (hourlyAqi[idx] != null) b.aqi.push(Number(hourlyAqi[idx]));
        if (hourlyPm25[idx] != null) b.pm25.push(Number(hourlyPm25[idx]));
        if (hourlyPm10[idx] != null) b.pm10.push(Number(hourlyPm10[idx]));
      });

      const daily7d: DailyTrendPoint[] = Array.from(dayBuckets.entries())
        .slice(0, 7)
        .map(([dayKey, b]) => {
          const avg = (arr: number[]) =>
            arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;
          const d = new Date(dayKey + "T00:00:00");
          const label = d.toLocaleDateString("en-US", { weekday: "short" });
          return {
            day: b.isForecast ? `${label} (Fcst)` : label,
            aqi: Math.round(avg(b.aqi)),
            pm25: Number(avg(b.pm25).toFixed(1)),
            pm10: Number(avg(b.pm10).toFixed(1)),
            isForecast: b.isForecast,
          };
        });

      return {
        locationName,
        latitude: lat,
        longitude: lng,
        current: {
          aqi,
          category: getAQICategory(aqi),
          pm25: curAq.pm2_5 != null ? Number(curAq.pm2_5.toFixed(1)) : null,
          pm10: curAq.pm10 != null ? Number(curAq.pm10.toFixed(1)) : null,
          no2:
            curAq.nitrogen_dioxide != null
              ? Number(curAq.nitrogen_dioxide.toFixed(1))
              : null,
          o3: curAq.ozone != null ? Number(curAq.ozone.toFixed(1)) : null,
          co:
            curAq.carbon_monoxide != null
              ? Number(curAq.carbon_monoxide.toFixed(0))
              : null,
          temperatureC:
            curWx.temperature_2m != null
              ? Number(curWx.temperature_2m.toFixed(1))
              : null,
          humidityPct:
            curWx.relative_humidity_2m != null
              ? Math.round(curWx.relative_humidity_2m)
              : null,
          windSpeedKmh:
            curWx.wind_speed_10m != null
              ? Number(curWx.wind_speed_10m.toFixed(1))
              : null,
          trend,
          recordedAt: curAq.time
            ? new Date(curAq.time).toISOString()
            : new Date().toISOString(),
          sourceName: this.name,
          isDemoData: false,
        },
        hourly24h,
        daily7d,
        forecastAvailable: daily7d.some((d) => d.isForecast),
        forecastNote:
          "Model-based air quality forecast provided by Open-Meteo CAMS atmospheric model.",
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

/**
 * Clearly labelled fallback demo dataset used ONLY when live APIs are unreachable.
 */
export class DemoEnvironmentalProvider implements EnvironmentalProvider {
  name = "AERIS Demo Dataset (Offline / Fallback)";

  async fetchEnvironment(
    locationName: string,
    lat: number,
    lng: number
  ): Promise<EnvironmentalDataset> {
    const isHighSmogCity =
      locationName.toLowerCase().includes("delhi") ||
      locationName.toLowerCase().includes("lahore") ||
      locationName.toLowerCase().includes("beijing");

    const baseAqi = isHighSmogCity ? 186 : 64;
    const basePm25 = isHighSmogCity ? 112.4 : 18.2;
    const basePm10 = isHighSmogCity ? 194.0 : 34.5;

    const hourly24h: HourlyTrendPoint[] = Array.from({ length: 24 }, (_, i) => {
      const hour = (new Date().getHours() - 18 + i + 24) % 24;
      const diurnal = Math.sin((hour / 24) * Math.PI * 2) * (isHighSmogCity ? 28 : 10);
      const aqi = Math.max(15, Math.round(baseAqi + diurnal));
      return {
        time: `${String(hour).padStart(2, "0")}:00`,
        aqi,
        pm25: Number((basePm25 + diurnal * 0.6).toFixed(1)),
        pm10: Number((basePm10 + diurnal * 0.9).toFixed(1)),
        isForecast: i >= 18,
      };
    });

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri (Fcst)", "Sat (Fcst)", "Sun (Fcst)"];
    const daily7d: DailyTrendPoint[] = days.map((day, idx) => {
      const offset = (idx - 3) * (isHighSmogCity ? 9 : 4);
      return {
        day,
        aqi: Math.max(20, baseAqi + offset),
        pm25: Number(Math.max(8, basePm25 + offset * 0.55).toFixed(1)),
        pm10: Number(Math.max(15, basePm10 + offset * 0.85).toFixed(1)),
        isForecast: idx >= 4,
      };
    });

    return {
      locationName,
      latitude: lat,
      longitude: lng,
      current: {
        aqi: baseAqi,
        category: getAQICategory(baseAqi),
        pm25: basePm25,
        pm10: basePm10,
        no2: isHighSmogCity ? 48.2 : 19.4,
        o3: isHighSmogCity ? 31.0 : 44.8,
        co: isHighSmogCity ? 1240 : 410,
        temperatureC: isHighSmogCity ? 14.2 : 18.6,
        humidityPct: isHighSmogCity ? 72 : 58,
        windSpeedKmh: isHighSmogCity ? 5.4 : 14.2,
        trend: isHighSmogCity ? "rising" : "stable",
        recordedAt: new Date().toISOString(),
        sourceName: this.name,
        isDemoData: true,
      },
      hourly24h,
      daily7d,
      forecastAvailable: false,
      forecastNote:
        "Live forecast unavailable; displaying clearly labelled demo reference curves.",
    };
  }
}

export async function getEnvironmentalData(
  locationName: string,
  lat: number,
  lng: number
): Promise<EnvironmentalDataset> {
  const liveProvider = new OpenMeteoProvider();
  try {
    return await liveProvider.fetchEnvironment(locationName, lat, lng);
  } catch {
    const demoProvider = new DemoEnvironmentalProvider();
    return await demoProvider.fetchEnvironment(locationName, lat, lng);
  }
}
