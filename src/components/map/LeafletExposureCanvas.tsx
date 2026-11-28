"use client";

import React, { useEffect, useRef, useState } from "react";
import type { MonitoringStation, RouteOption } from "@/types/aeris";

interface MapCanvasProps {
  centerLat: number;
  centerLng: number;
  locationName: string;
  stations: MonitoringStation[];
  routes: RouteOption[];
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
  canvasH: number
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
    x: canvasW / 2 + (px - centerPx),
    y: canvasH / 2 + (py - centerPy),
  };
}

export default function MapCanvas({
  centerLat,
  centerLng,
  locationName,
  stations,
  routes,
}: MapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tilesLoaded, setTilesLoaded] = useState(0);
  const [zoom] = useState(12);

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

    ctx.fillStyle = "#EDF3FA";
    ctx.fillRect(0, 0, W, H);

    const proj = (lat: number, lng: number) =>
      latLngToPixel(lat, lng, zoom, cx, cy, W, H);

    let loaded = 0;
    const total = (tileRadius * 2 + 1) * (tileRadius * 2 + 1);

    const drawOverlays = () => {
      routes.forEach((route) => {
        if (!route.coordinates || route.coordinates.length < 2) return;
        const isAlt = route.id === "alternative";
        ctx.beginPath();
        ctx.strokeStyle = isAlt ? "#16A34A" : "#EA580C";
        ctx.lineWidth = isAlt ? 5 : 4;
        ctx.setLineDash(isAlt ? [] : [12, 8]);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.92;

        route.coordinates.forEach(([lat, lng], i) => {
          const { x, y } = proj(lat, lng);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        const start = route.coordinates[0];
        const end = route.coordinates[route.coordinates.length - 1];
        [start, end].forEach(([lat, lng], markerIdx) => {
          const { x, y } = proj(lat, lng);
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fillStyle =
            markerIdx === 0
              ? "#27476B"
              : isAlt
                ? "#16A34A"
                : "#EA580C";
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      });

      stations.forEach((st) => {
        const { x, y } = proj(st.lat, st.lng);
        const aqi = st.aqi ?? 100;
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

        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fillStyle = color + "26";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = "600 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        const label = `AQI ${aqi}`;
        const metrics = ctx.measureText(label);
        const bw = metrics.width + 10;
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.beginPath();
        ctx.roundRect(x - bw / 2, y - 28, bw, 16, 4);
        ctx.fill();
        ctx.strokeStyle = "#D8E5F2";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = "#172B45";
        ctx.fillText(label, x, y - 16);
      });

      const { x: cx2, y: cy2 } = proj(centerLat, centerLng);
      ctx.beginPath();
      ctx.arc(cx2, cy2, 12, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(39, 71, 107, 0.2)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx2, cy2, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#172B45";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = "600 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      const lw = ctx.measureText(locationName).width + 14;
      ctx.fillStyle = "rgba(23, 43, 69, 0.9)";
      ctx.beginPath();
      ctx.roundRect(cx2 - lw / 2, cy2 - 34, lw, 19, 6);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(locationName, cx2, cy2 - 20);

      ctx.fillStyle = "rgba(23, 43, 69, 0.7)";
      ctx.font = "10px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("© OpenStreetMap contributors", W - 8, H - 6);
    };

    for (let tx = cx - tileRadius; tx <= cx + tileRadius; tx++) {
      for (let ty = cy - tileRadius; ty <= cy + tileRadius; ty++) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        const sub = ["a", "b", "c"][Math.abs(tx + ty) % 3];
        img.src = `https://${sub}.tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`;

        const tileX = W / 2 + (tx - cx) * tileSize;
        const tileY = H / 2 + (ty - cy) * tileSize;

        img.onload = () => {
          ctx.drawImage(img, tileX, tileY, tileSize, tileSize);
          loaded++;
          if (loaded === total) {
            drawOverlays();
            setTilesLoaded(loaded);
          }
        };
        img.onerror = () => {
          ctx.fillStyle = "#EDF3FA";
          ctx.fillRect(tileX, tileY, tileSize, tileSize);
          ctx.strokeStyle = "#D8E5F2";
          ctx.strokeRect(tileX, tileY, tileSize, tileSize);
          loaded++;
          if (loaded === total) {
            drawOverlays();
            setTilesLoaded(loaded);
          }
        };
      }
    }

    setTimeout(drawOverlays, 100);
  }, [centerLat, centerLng, zoom, locationName, stations, routes, tilesLoaded]);

  return (
    <div className="relative w-full h-full min-h-[380px]">
      <canvas
        ref={canvasRef}
        width={700}
        height={420}
        className="w-full h-full object-cover rounded-2xl"
        style={{ imageRendering: "auto" }}
      />
      {/* Fallback readable OSM iframe behind canvas */}
      <div className="absolute inset-0 rounded-2xl overflow-hidden -z-10">
        <iframe
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${centerLng - 0.12}%2C${centerLat - 0.09}%2C${centerLng + 0.12}%2C${centerLat + 0.09}&layer=mapnik&marker=${centerLat}%2C${centerLng}`}
          width="100%"
          height="100%"
          style={{ border: "none" }}
          title="OpenStreetMap"
          loading="lazy"
        />
      </div>
    </div>
  );
}
