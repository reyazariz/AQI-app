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
      <div className="w-full h-[380px] rounded-2xl bg-[#060b14] border border-white/[0.08] flex items-center justify-center text-xs text-slate-400">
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

  const [origin, setOrigin] = useState(locationName);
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
    setOrigin(locationName);
    runCompare(locationName, destination, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationName, lat, lng]);

  const handleCompare = (e: React.FormEvent) => {
    e.preventDefault();
    runCompare(origin, destination, mode);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0b1220] border border-white/[0.08] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              Personal Pollution Exposure Map
            </div>
            <h1 className="mt-1 text-xl font-semibold text-white">
              {locationName} — Live Map, Stations & Real Route Exposure
            </h1>
          </div>
          <span className="text-xs px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-200">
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
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Starting location (e.g., Connaught Place)"
            className="md:col-span-4 rounded-xl bg-[#060b14] border border-white/10 px-3.5 py-2.5 text-sm text-white"
          />
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Destination (e.g., India Gate)"
            className="md:col-span-4 rounded-xl bg-[#060b14] border border-white/10 px-3.5 py-2.5 text-sm text-white"
          />
          <select
            value={mode}
            onChange={(e) =>
              setMode(e.target.value as "walk_cycle" | "transit" | "car")
            }
            className="md:col-span-2 rounded-xl bg-[#060b14] border border-white/10 px-3 py-2.5 text-sm text-white"
          >
            <option value="transit">Public Transit</option>
            <option value="walk_cycle">Walk / Cycle</option>
            <option value="car">Car</option>
          </select>
          <button
            type="submit"
            disabled={loadingRoute}
            className="md:col-span-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm px-4 py-2.5 transition-colors flex items-center justify-center gap-1.5"
          >
            <Navigation className="w-4 h-4" />
            {loadingRoute ? "Routing..." : "Compare"}
          </button>
        </form>

        {/* Real Leaflet Map + Route Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 relative rounded-2xl bg-[#060b14] border border-white/[0.08] overflow-hidden min-h-[380px]">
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
                      ? "bg-emerald-950/20 border-emerald-500/35"
                      : "bg-[#060b14]/80 border-white/[0.08]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">
                      {route.name}
                    </h3>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${
                        isAlt
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-orange-500/15 text-orange-300 border-orange-500/30"
                      }`}
                    >
                      {route.exposureLabel}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-400">{route.summary}</p>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-xl bg-white/[0.03] p-2.5">
                      <div className="text-slate-400">Distance</div>
                      <div className="font-mono font-semibold text-slate-100 mt-0.5">
                        {route.distanceKm} km
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] p-2.5">
                      <div className="text-slate-400">Est. Time</div>
                      <div className="font-mono font-semibold text-slate-100 mt-0.5">
                        {route.estimatedMinutes} min
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] p-2.5">
                      <div className="text-slate-400">Rel. Exposure</div>
                      <div className="font-mono font-semibold text-slate-100 mt-0.5">
                        {route.relativeExposureIndex} idx
                      </div>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1 text-[11px] text-slate-400 list-disc list-inside">
                    {route.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              );
            })}

            {comparison && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-200">
                {comparison.disclaimer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
