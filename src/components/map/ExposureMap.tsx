"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Compass, Navigation } from "lucide-react";
import type {
  EnvironmentalDataset,
  RouteComparisonResult,
} from "@/types/aeris";
import { getMapEntities } from "@/lib/services/exposure";

const LeafletExposureCanvas = dynamic(
  () => import("@/components/map/LeafletExposureCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[380px] rounded-2xl bg-[#EDF2F7] border border-[#D9E8F5] flex items-center justify-center text-xs text-[#64748B]">
        Loading live OpenStreetMap tiles...
      </div>
    ),
  }
);

interface ExposureMapProps {
  env: EnvironmentalDataset | null;
}

export function ExposureMap({ env }: ExposureMapProps) {
  const baseAqi = env?.current.aqi ?? 140;
  const locationName = env?.locationName ?? "New Delhi";
  const lat = env?.latitude ?? 28.6139;
  const lng = env?.longitude ?? 77.209;
  const isDemo = env?.current.isDemoData ?? true;

  const [customOrigin, setCustomOrigin] = useState<string | null>(null);
  const origin = customOrigin ?? locationName;
  const [destination, setDestination] = useState("City Center");
  const [mode, setMode] = useState<"walk_cycle" | "transit" | "car">("transit");
  const [comparison, setComparison] = useState<RouteComparisonResult | null>(
    null
  );
  const [loadingRoute, setLoadingRoute] = useState(false);

  const entities = useMemo(
    () => getMapEntities(locationName, baseAqi, lat, lng, isDemo),
    [locationName, baseAqi, lat, lng, isDemo]
  );

  const runCompare = async (
    orig: string,
    dest: string,
    travelMode: "walk_cycle" | "transit" | "car"
  ) => {
    setLoadingRoute(true);
    try {
      const res = await fetch("/api/exposure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: orig,
          destination: dest,
          baseAqi,
          mode: travelMode,
          centerLat: lat,
          centerLng: lng,
        }),
      });
      if (res.ok) {
        setComparison(await res.json());
      }
    } finally {
      setLoadingRoute(false);
    }
  };

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/exposure", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin: locationName,
            destination,
            baseAqi,
            mode,
            centerLat: lat,
            centerLng: lng,
          }),
        });
        if (active && res.ok) {
          setComparison(await res.json());
        }
      } catch {
        // ignore background refresh error
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationName, lat, lng]);

  const handleCompare = (e: React.FormEvent) => {
    e.preventDefault();
    runCompare(origin, destination, mode);
  };

  return (
    <div className="space-y-6">
      <div className="liquid-glass rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2 text-[#17365D] text-xs font-semibold uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              Personal Pollution Exposure Map
            </div>
            <h1 className="mt-1 text-xl font-semibold text-[#102A43]">
              {locationName} — Live Map, Stations &amp; Real Route Exposure
            </h1>
          </div>
          <span className="text-xs font-medium px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
            OpenStreetMap + OSRM • No route is pollution-free
          </span>
        </div>

        {/* Route Comparison Form */}
        <form
          onSubmit={handleCompare}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-6"
        >
          <input
            type="text"
            value={origin}
            onChange={(e) => setCustomOrigin(e.target.value)}
            placeholder="Starting location (e.g., Connaught Place)"
            className="md:col-span-4 rounded-xl liquid-input px-3.5 py-2.5 text-sm"
          />
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Destination (e.g., India Gate)"
            className="md:col-span-4 rounded-xl liquid-input px-3.5 py-2.5 text-sm"
          />
          <select
            value={mode}
            onChange={(e) =>
              setMode(e.target.value as "walk_cycle" | "transit" | "car")
            }
            className="md:col-span-2 rounded-xl liquid-input px-3 py-2.5 text-sm"
          >
            <option value="transit">Public Transit</option>
            <option value="walk_cycle">Walk / Cycle</option>
            <option value="car">Car</option>
          </select>
          <button
            type="submit"
            disabled={loadingRoute}
            className="md:col-span-2 rounded-xl liquid-btn-primary font-semibold text-sm px-4 py-2.5 flex items-center justify-center gap-1.5"
          >
            <Navigation className="w-4 h-4" />
            {loadingRoute ? "Routing..." : "Compare"}
          </button>
        </form>

        {/* Map + Route Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 relative rounded-2xl bg-[#EDF2F7] border border-[#D9E8F5] overflow-hidden min-h-[380px] shadow-xs">
            <LeafletExposureCanvas
              centerLat={lat}
              centerLng={lng}
              locationName={locationName}
              stations={entities.stations}
              routes={comparison?.routes ?? []}
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            {comparison?.routes.map((route) => {
              const isAlt = route.id === "alternative";
              return (
                <div
                  key={route.id}
                  className={`rounded-2xl p-5 border ${
                    isAlt
                      ? "bg-emerald-50/75 border-emerald-200"
                      : "arctic-surface"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#102A43]">
                      {route.name}
                    </h3>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full border font-semibold ${
                        isAlt
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : "bg-orange-50 text-orange-800 border-orange-200"
                      }`}
                    >
                      {route.exposureLabel}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-[#64748B]">{route.summary}</p>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-xl bg-[#EDF2F7]/80 border border-[#D9E8F5] p-2.5">
                      <div className="text-[#64748B]">Distance</div>
                      <div className="font-mono font-semibold text-[#102A43] mt-0.5">
                        {route.distanceKm} km
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#EDF2F7]/80 border border-[#D9E8F5] p-2.5">
                      <div className="text-[#64748B]">Est. Time</div>
                      <div className="font-mono font-semibold text-[#102A43] mt-0.5">
                        {route.estimatedMinutes} min
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#EDF2F7]/80 border border-[#D9E8F5] p-2.5">
                      <div className="text-[#64748B]">Rel. Exposure</div>
                      <div className="font-mono font-semibold text-[#102A43] mt-0.5">
                        {route.relativeExposureIndex} idx
                      </div>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1 text-[11px] text-[#64748B] list-disc list-inside">
                    {route.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              );
            })}

            {comparison && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                {comparison.disclaimer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
