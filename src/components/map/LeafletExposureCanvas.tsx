"use client";

import React, { useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw, Layers, MapPin } from "lucide-react";
import type { MonitoringStation, RouteOption, PollutionHotspot, GreenSpace } from "@/types/aeris";

interface MapCanvasProps {
  centerLat: number;
  centerLng: number;
  locationName: string;
  stations: MonitoringStation[];
  routes: RouteOption[];
  hotspots?: PollutionHotspot[];
  greenSpaces?: GreenSpace[];
  onSelectStation?: (station: MonitoringStation) => void;
  selectedStationId?: string | null;
}

function latLngToTile(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

function latLngToPixel(
  lat: number,
  lng: number,
  zoom: number,
  tileCenterX: number,
  tileCenterY: number,
  canvasW: number,
  canvasH: number,
  panOffsetX: number,
  panOffsetY: number
) {
  const n = Math.pow(2, zoom);
  const tileSize = 256;
  const px = ((lng + 180) / 360) * n * tileSize;
  const latRad = (lat * Math.PI) / 180;
  const py =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) *
    n *
    tileSize;

  const centerPx = (tileCenterX + 0.5) * tileSize;
  const centerPy = (tileCenterY + 0.5) * tileSize;

  return {
    x: canvasW / 2 + (px - centerPx) + panOffsetX,
    y: canvasH / 2 + (py - centerPy) + panOffsetY,
  };
}

export default function MapCanvas({
  centerLat,
  centerLng,
  locationName,
  stations,
  routes,
  hotspots = [],
  greenSpaces = [],
  onSelectStation,
  selectedStationId,
}: MapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(12);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredStation, setHoveredStation] = useState<MonitoringStation | null>(null);
  const [activeLayer, setActiveLayer] = useState<"all" | "routes" | "stations" | "hotspots">("all");

  // Reset view
  const handleResetView = () => {
    setZoom(12);
    setPanOffset({ x: 0, y: 0 });
  };

  // Zoom controls
  const handleZoomIn = () => setZoom((z) => Math.min(16, z + 1));
  const handleZoomOut = () => setZoom((z) => Math.max(9, z - 1));

  // Mouse drag handlers for smooth pan
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (isDragging) {
      setPanOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }

    // Check hit test for stations
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const { x: cx, y: cy } = latLngToTile(centerLat, centerLng, zoom);
    let found: MonitoringStation | null = null;

    for (const st of stations) {
      const pt = latLngToPixel(
        st.lat,
        st.lng,
        zoom,
        cx,
        cy,
        canvas.width,
        canvas.height,
        panOffset.x,
        panOffset.y
      );
      const dist = Math.hypot(pt.x - mouseX, pt.y - mouseY);
      if (dist <= 18) {
        found = st;
        break;
      }
    }
    setHoveredStation(found);
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleClick = () => {
    if (hoveredStation && onSelectStation) {
      onSelectStation(hoveredStation);
    }
  };

  // Render canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const tileSize = 256;
    const tileRadius = 2;

    const { x: cx, y: cy } = latLngToTile(centerLat, centerLng, zoom);

    // Background fill
    ctx.fillStyle = "#EDF2F7";
    ctx.fillRect(0, 0, W, H);

    const proj = (lat: number, lng: number) =>
      latLngToPixel(lat, lng, zoom, cx, cy, W, H, panOffset.x, panOffset.y);

    const drawOverlays = () => {
      // 1. Draw Green Spaces
      if (activeLayer === "all" || activeLayer === "hotspots") {
        greenSpaces.forEach((gs) => {
          const lat = centerLat + (gs.y - 50) * 0.0008;
          const lng = centerLng + (gs.x - 50) * 0.001;
          const { x, y } = proj(lat, lng);
          ctx.beginPath();
          ctx.arc(x, y, 24, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(22, 163, 74, 0.18)";
          ctx.fill();
          ctx.strokeStyle = "rgba(22, 163, 74, 0.5)";
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = "#166534";
          ctx.font = "600 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`🌿 ${gs.name}`, x, y + 3);
        });
      }

      // 2. Draw Hotspots
      if (activeLayer === "all" || activeLayer === "hotspots") {
        hotspots.forEach((hs) => {
          const lat = centerLat + (hs.y - 50) * 0.0007;
          const lng = centerLng + (hs.x - 50) * 0.0009;
          const { x, y } = proj(lat, lng);

          ctx.beginPath();
          ctx.arc(x, y, 22, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(220, 38, 38, 0.18)";
          ctx.fill();
          ctx.strokeStyle = "#DC2626";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = "#991B1B";
          ctx.font = "bold 10px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`⚠️ ${hs.label}`, x, y - 24);
        });
      }

      // 3. Draw Routes
      if (activeLayer === "all" || activeLayer === "routes") {
        routes.forEach((route) => {
          if (!route.coordinates || route.coordinates.length < 2) return;
          const isAlt = route.id === "alternative";

          // Route halo / shadow
          ctx.beginPath();
          ctx.strokeStyle = isAlt ? "rgba(22, 163, 74, 0.25)" : "rgba(234, 88, 12, 0.25)";
          ctx.lineWidth = 10;
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          route.coordinates.forEach(([lat, lng], i) => {
            const { x, y } = proj(lat, lng);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();

          // Core route line
          ctx.beginPath();
          ctx.strokeStyle = isAlt ? "#16A34A" : "#EA580C";
          ctx.lineWidth = isAlt ? 4.5 : 4;
          ctx.setLineDash(isAlt ? [] : [10, 6]);
          ctx.lineJoin = "round";
          ctx.lineCap = "round";
          route.coordinates.forEach(([lat, lng], i) => {
            const { x, y } = proj(lat, lng);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.stroke();
          ctx.setLineDash([]);

          // Start & End markers
          const start = route.coordinates[0];
          const end = route.coordinates[route.coordinates.length - 1];
          [start, end].forEach(([lat, lng], markerIdx) => {
            const { x, y } = proj(lat, lng);
            ctx.beginPath();
            ctx.arc(x, y, 7, 0, Math.PI * 2);
            ctx.fillStyle = markerIdx === 0 ? "#17365D" : isAlt ? "#16A34A" : "#EA580C";
            ctx.fill();
            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = 2.5;
            ctx.stroke();
          });
        });
      }

      // 4. Draw Stations with live interactivity
      if (activeLayer === "all" || activeLayer === "stations") {
        stations.forEach((st) => {
          const { x, y } = proj(st.lat, st.lng);
          const aqi = st.aqi ?? 100;
          const isHovered = hoveredStation?.id === st.id;
          const isSelected = selectedStationId === st.id;

          const color =
            aqi <= 50
              ? "#16A34A"
              : aqi <= 100
                ? "#D97706"
                : aqi <= 150
                  ? "#EA580C"
                  : aqi <= 200
                    ? "#DC2626"
                    : "#9333EA";

          // Pulsing halo for selected or hovered
          ctx.beginPath();
          ctx.arc(x, y, isHovered || isSelected ? 22 : 16, 0, Math.PI * 2);
          ctx.fillStyle = color + (isHovered || isSelected ? "44" : "26");
          ctx.fill();

          // Center dot
          ctx.beginPath();
          ctx.arc(x, y, isHovered || isSelected ? 8.5 : 6.5, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Station pill badge
          ctx.font = isHovered || isSelected ? "bold 11px system-ui, sans-serif" : "600 11px system-ui, sans-serif";
          ctx.textAlign = "center";
          const label = `AQI ${aqi}`;
          const metrics = ctx.measureText(label);
          const bw = metrics.width + 12;

          ctx.fillStyle = isHovered || isSelected ? "#102A43" : "rgba(255,255,255,0.95)";
          ctx.beginPath();
          ctx.roundRect(x - bw / 2, y - 28, bw, 18, 5);
          ctx.fill();
          ctx.strokeStyle = isHovered || isSelected ? color : "#D9E8F5";
          ctx.lineWidth = isHovered || isSelected ? 2 : 1;
          ctx.stroke();

          ctx.fillStyle = isHovered || isSelected ? "#FFFFFF" : "#102A43";
          ctx.fillText(label, x, y - 15);
        });
      }

      // 5. Center Anchor Marker
      const { x: cx2, y: cy2 } = proj(centerLat, centerLng);
      ctx.beginPath();
      ctx.arc(cx2, cy2, 14, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(23, 54, 93, 0.25)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx2, cy2, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = "#17365D";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      const lw = ctx.measureText(locationName).width + 16;
      ctx.fillStyle = "rgba(16, 42, 67, 0.95)";
      ctx.beginPath();
      ctx.roundRect(cx2 - lw / 2, cy2 - 36, lw, 21, 6);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(locationName, cx2, cy2 - 21);

      // Attribution
      ctx.fillStyle = "rgba(16, 42, 67, 0.65)";
      ctx.font = "10px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("© OpenStreetMap • OSRM CleanAir Engine", W - 12, H - 8);
    };

    // Render tiles
    let loaded = 0;
    const total = (tileRadius * 2 + 1) * (tileRadius * 2 + 1);

    for (let tx = cx - tileRadius; tx <= cx + tileRadius; tx++) {
      for (let ty = cy - tileRadius; ty <= cy + tileRadius; ty++) {
        const sub = ["a", "b", "c"][Math.abs(tx + ty) % 3];
        const tileUrl = `https://${sub}.tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`;

        const tileX = W / 2 + (tx - cx) * tileSize + panOffset.x;
        const tileY = H / 2 + (ty - cy) * tileSize + panOffset.y;

        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = tileUrl;

        img.onload = () => {
          ctx.drawImage(img, tileX, tileY, tileSize, tileSize);
          loaded++;
          if (loaded === total) {
            drawOverlays();
          }
        };
        img.onerror = () => {
          ctx.fillStyle = "#EDF2F7";
          ctx.fillRect(tileX, tileY, tileSize, tileSize);
          ctx.strokeStyle = "#D9E8F5";
          ctx.strokeRect(tileX, tileY, tileSize, tileSize);
          loaded++;
          if (loaded === total) {
            drawOverlays();
          }
        };
      }
    }

    setTimeout(drawOverlays, 80);
  }, [centerLat, centerLng, zoom, panOffset, locationName, stations, routes, hotspots, greenSpaces, hoveredStation, selectedStationId, activeLayer]);

  return (
    <div className="relative w-full h-full min-h-[420px] select-none">
      <canvas
        ref={canvasRef}
        width={760}
        height={450}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleClick}
        className={`w-full h-full object-cover rounded-2xl ${isDragging ? "cursor-grabbing" : hoveredStation ? "cursor-pointer" : "cursor-grab"}`}
      />

      {/* Floating Interactive Controls Bar */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1.5 rounded-xl border border-[#D9E8F5] shadow-md z-10">
        <button
          onClick={handleZoomIn}
          className="p-1.5 rounded-lg text-[#102A43] hover:bg-[#DCEEFF] transition-colors"
          title="Zoom In"
          aria-label="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-1.5 rounded-lg text-[#102A43] hover:bg-[#DCEEFF] transition-colors"
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="w-[1px] h-4 bg-[#D9E8F5]" />
        <button
          onClick={handleResetView}
          className="p-1.5 rounded-lg text-[#102A43] hover:bg-[#DCEEFF] transition-colors"
          title="Reset View"
          aria-label="Reset Map View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Layer Visibility Toggle */}
      <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-white/90 backdrop-blur-md p-1 rounded-xl border border-[#D9E8F5] shadow-md z-10 text-[11px] font-medium">
        <Layers className="w-3.5 h-3.5 text-[#17365D] ml-1.5 mr-0.5" aria-hidden="true" />
        {(["all", "routes", "stations", "hotspots"] as const).map((layer) => (
          <button
            key={layer}
            onClick={() => setActiveLayer(layer)}
            aria-label={`Show ${layer} layer`}
            className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${
              activeLayer === layer
                ? "bg-[#17365D] text-white font-semibold"
                : "text-[#64748B] hover:text-[#102A43]"
            }`}
          >
            {layer}
          </button>
        ))}
      </div>

      {/* Hovered / Clicked Station Info Card Overlay */}
      {hoveredStation && (
        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md p-3 rounded-xl border border-[#9CCBEE] shadow-lg z-10 text-xs space-y-1 animate-in fade-in">
          <div className="font-semibold text-[#102A43] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#17365D]" />
            {hoveredStation.name}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-[#102A43]">AQI {hoveredStation.aqi}</span>
            <span className="text-[#64748B]">PM2.5: {hoveredStation.pm25} µg/m³</span>
          </div>
          <div className="text-[10px] text-[#64748B]">
            Source: {hoveredStation.source} (Click to inspect)
          </div>
        </div>
      )}
    </div>
  );
}
