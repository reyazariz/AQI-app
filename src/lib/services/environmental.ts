import type {
  AQICategory,
  DailyTrendPoint,
  EnvironmentalDataset,
  HourlyTrendPoint,
} from "@/types/aeris";

function resolveAQICategory(aqi: number | null | undefined): AQICategory {
  if (aqi === null || aqi === undefined || !Number.isFinite(aqi) || aqi < 0) {
    return "Unavailable";
  }
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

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
 * Validates whether a numeric value is valid (non-null, finite, non-negative).
 * Returns null for missing or invalid readings.
 */
function parseSafeMetric(val: unknown, decimals = 1): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return Number(num.toFixed(decimals));
}

/**
 * Live adapter using Open-Meteo Air Quality & Weather APIs.
 * Open-Meteo provides atmospheric model estimates (CAMS/SILAM) rather than physical on-site sensor gauges.
 * NEVER fabricates fallback readings: missing values are returned strictly as null.
 */
export class OpenMeteoProvider implements EnvironmentalProvider {
  name = "Open-Meteo Atmospheric Model";

  async fetchEnvironment(
    locationName: string,
    lat: number,
    lng: number
  ): Promise<EnvironmentalDataset> {
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,carbon_monoxide&hourly=us_aqi,pm2_5,pm10&past_days=3&forecast_days=4&timezone=auto`;
    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7500);

    try {
      const [aqRes, wxRes] = await Promise.all([
        fetch(aqUrl, { signal: controller.signal, next: { revalidate: 300 } }),
        fetch(wxUrl, { signal: controller.signal, next: { revalidate: 300 } }),
      ]);

      if (!aqRes.ok || !wxRes.ok) {
        throw new Error(`Upstream status AQ=${aqRes.status}, WX=${wxRes.status}`);
      }

      const aq = await aqRes.json();
      const wx = await wxRes.json();

      const curAq = aq.current ?? {};
      const curWx = wx.current ?? {};

      // ── ACCURATE AQI & TIMESTAMP EXTRACTION ────────────────────────────────
      const hourlyTimes: string[] = Array.isArray(aq.hourly?.time) ? aq.hourly.time : [];
      const hourlyAqi: (number | null)[] = Array.isArray(aq.hourly?.us_aqi) ? aq.hourly.us_aqi : [];
      const hourlyPm25: (number | null)[] = Array.isArray(aq.hourly?.pm2_5) ? aq.hourly.pm2_5 : [];
      const hourlyPm10: (number | null)[] = Array.isArray(aq.hourly?.pm10) ? aq.hourly.pm10 : [];

      // Accurate hourly timestamp matching accounting for timezone
      let nowIndex = -1;
      if (curAq.time && hourlyTimes.length > 0) {
        // Open-Meteo current.time is formatted in the requested timezone (e.g. "2026-11-29T14:00")
        const targetPrefix = String(curAq.time).slice(0, 13);
        nowIndex = hourlyTimes.findIndex((t) => t && t.startsWith(targetPrefix));
      }

      const rawUsAqi = curAq.us_aqi;
      let finalAqi: number | null = null;
      if (rawUsAqi !== null && rawUsAqi !== undefined && Number.isFinite(Number(rawUsAqi))) {
        finalAqi = Math.round(Number(rawUsAqi));
      } else if (nowIndex >= 0 && hourlyAqi[nowIndex] !== null && hourlyAqi[nowIndex] !== undefined && Number.isFinite(Number(hourlyAqi[nowIndex]))) {
        finalAqi = Math.round(Number(hourlyAqi[nowIndex]));
      }

      // Build 24h window (past 18h + next 6h forecast) centered around nowIndex when available
      let start24 = 0;
      let end24 = 0;
      const hourly24h: HourlyTrendPoint[] = [];

      if (nowIndex >= 0) {
        start24 = Math.max(0, nowIndex - 18);
        end24 = Math.min(hourlyTimes.length, start24 + 24);
        for (let i = start24; i < end24; i++) {
          const t = hourlyTimes[i];
          const valAqi = hourlyAqi[i];
          hourly24h.push({
            time: t ? t.slice(11, 16) : `${i}:00`,
            aqi: valAqi !== null && valAqi !== undefined && Number.isFinite(Number(valAqi)) ? Math.round(Number(valAqi)) : null,
            pm25: parseSafeMetric(hourlyPm25[i]),
            pm10: parseSafeMetric(hourlyPm10[i]),
            isForecast: i > nowIndex,
          });
        }
      } else {
        // If nowIndex === -1 (unable to identify current hour reliably), take the most recent available 24 hours
        // and clearly mark isForecast as false rather than guessing future/past boundary.
        const total = hourlyTimes.length;
        start24 = Math.max(0, total - 24);
        end24 = total;
        for (let i = start24; i < end24; i++) {
          const t = hourlyTimes[i];
          const valAqi = hourlyAqi[i];
          hourly24h.push({
            time: t ? t.slice(11, 16) : `${i}:00`,
            aqi: valAqi !== null && valAqi !== undefined && Number.isFinite(Number(valAqi)) ? Math.round(Number(valAqi)) : null,
            pm25: parseSafeMetric(hourlyPm25[i]),
            pm10: parseSafeMetric(hourlyPm10[i]),
            isForecast: false,
          });
        }
      }

      // Compute atmospheric trend from 3 hours ago vs now
      let trend: "rising" | "falling" | "stable" = "stable";
      if (finalAqi !== null && nowIndex >= 3 && hourlyAqi[nowIndex - 3] != null) {
        const prev = Number(hourlyAqi[nowIndex - 3]);
        if (Number.isFinite(prev)) {
          const diff = finalAqi - prev;
          trend = diff >= 8 ? "rising" : diff <= -8 ? "falling" : "stable";
        }
      }

      // Aggregate 7-day trend (past 3 days + today + 3 forecast days)
      const dayBuckets = new Map<
        string,
        { aqi: number[]; pm25: number[]; pm10: number[]; isForecast: boolean }
      >();
      const todayKey = (curAq.time || new Date().toISOString()).slice(0, 10);

      hourlyTimes.forEach((t, idx) => {
        if (!t) return;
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
        if (hourlyAqi[idx] != null && Number.isFinite(Number(hourlyAqi[idx]))) b.aqi.push(Number(hourlyAqi[idx]));
        if (hourlyPm25[idx] != null && Number.isFinite(Number(hourlyPm25[idx]))) b.pm25.push(Number(hourlyPm25[idx]));
        if (hourlyPm10[idx] != null && Number.isFinite(Number(hourlyPm10[idx]))) b.pm10.push(Number(hourlyPm10[idx]));
      });

      const daily7d: DailyTrendPoint[] = Array.from(dayBuckets.entries())
        .slice(0, 7)
        .map(([dayKey, b]) => {
          const avg = (arr: number[]) =>
            arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : null;
          const avgDecimal = (arr: number[]) =>
            arr.length ? Number((arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(1)) : null;

          const d = new Date(dayKey + "T00:00:00");
          const label = d.toLocaleDateString("en-US", { weekday: "short" });
          return {
            day: b.isForecast ? `${label} (Fcst)` : label,
            aqi: avg(b.aqi),
            pm25: avgDecimal(b.pm25),
            pm10: avgDecimal(b.pm10),
            isForecast: b.isForecast,
          };
        });

      return {
        locationName,
        latitude: lat,
        longitude: lng,
        current: {
          aqi: finalAqi,
          category: resolveAQICategory(finalAqi),
          pm25: parseSafeMetric(curAq.pm2_5),
          pm10: parseSafeMetric(curAq.pm10),
          no2: parseSafeMetric(curAq.nitrogen_dioxide),
          o3: parseSafeMetric(curAq.ozone),
          co: parseSafeMetric(curAq.carbon_monoxide, 0),
          temperatureC: curWx.temperature_2m != null ? parseSafeMetric(curWx.temperature_2m) : null,
          humidityPct: curWx.relative_humidity_2m != null ? Math.round(Number(curWx.relative_humidity_2m)) : null,
          windSpeedKmh: curWx.wind_speed_10m != null ? parseSafeMetric(curWx.wind_speed_10m) : null,
          trend,
          recordedAt: curAq.time
            ? new Date(curAq.time).toISOString()
            : new Date().toISOString(),
          sourceName: "Open-Meteo Regional Atmospheric Model",
          isDemoData: false,
        },
        hourly24h,
        daily7d,
        forecastAvailable: daily7d.some((d) => d.isForecast),
        forecastNote:
          "Atmospheric model-based estimate derived from Copernicus/CAMS regional simulation, not direct physical station measurements.",
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

/**
 * Clearly labelled fallback reference dataset used ONLY when live APIs are unreachable or in offline mode.
 */
export class DemoEnvironmentalProvider implements EnvironmentalProvider {
  name = "IRIS Reference Dataset (Offline / Fallback)";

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
        category: resolveAQICategory(baseAqi),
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
      forecastAvailable: true,
      forecastNote:
        "Offline reference simulation. Connect to the internet for live Open-Meteo atmospheric estimates.",
    };
  }
}

const liveProvider = new OpenMeteoProvider();
const demoProvider = new DemoEnvironmentalProvider();

export async function getEnvironmentalData(
  locationName: string,
  lat: number,
  lng: number,
  forceDemo = false
): Promise<EnvironmentalDataset> {
  if (forceDemo) {
    return demoProvider.fetchEnvironment(locationName, lat, lng);
  }
  try {
    return await liveProvider.fetchEnvironment(locationName, lat, lng);
  } catch (err) {
    console.warn(`[IRIS Env Service] Live API unreachable (${String(err)}). Using fallback provider.`);
    return await demoProvider.fetchEnvironment(locationName, lat, lng);
  }
}
