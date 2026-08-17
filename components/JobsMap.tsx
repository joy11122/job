"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

export interface MapJob {
  id: string;
  title: string;
  businessName: string | null;
  lat: number;
  lng: number;
  distanceLabel?: string;
}

interface JobsMapProps {
  center: { lat: number; lng: number };
  jobs: MapJob[];
}

/**
 * Renders jobs on an interactive Leaflet map using free OpenStreetMap
 * tiles, so it works with zero API keys/tokens (the previous version was a
 * static placeholder telling people to configure MAPBOX_TOKEN, which
 * nobody had set — so "Map" view never showed an actual map).
 */
export default function JobsMap({ center, jobs }: JobsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  // Mirrors the `jobs` prop for the map-creation effect below, which
  // intentionally only depends on `center` (see comment there) but still
  // needs the latest jobs when it draws the initial marker set.
  const jobsRef = useRef<MapJob[]>(jobs);
  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current || mapRef.current) return;

      // Leaflet's default marker icon points at image files relative to
      // the package, which breaks under bundlers like webpack/Turbopack
      // (you get broken-image markers). Point it at the CDN copies
      // instead, matching the leaflet version installed.
      delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
        ._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(containerRef.current).setView(
        [center.lat, center.lng],
        14
      );

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // "You are here" marker, visually distinct from job markers.
      L.circleMarker([center.lat, center.lng], {
        radius: 8,
        color: "#fff",
        weight: 2,
        fillColor: "#2563eb",
        fillOpacity: 1,
      })
        .addTo(map)
        .bindPopup("You are here");

      mapRef.current = map;
      renderMarkers(L, map, jobsRef.current, markersRef);
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markersRef.current = [];
    };
    // Only rebuild the map itself when the center changes; markers are
    // handled by the effect below so re-searching doesn't recreate the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center.lat, center.lng]);

  // Update markers whenever the job list changes, without recreating the map.
  useEffect(() => {
    if (!mapRef.current) return;
    jobsRef.current = jobs;
    import("leaflet").then((L) => {
      if (mapRef.current) renderMarkers(L, mapRef.current, jobs, markersRef);
    });
  }, [jobs]);

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border h-80 overflow-hidden"
      style={{ borderColor: "var(--line)" }}
      role="img"
      aria-label={`Map showing ${jobs.length} job${jobs.length === 1 ? "" : "s"} near you`}
    />
  );
}

function renderMarkers(
  L: typeof import("leaflet"),
  map: LeafletMap,
  jobs: MapJob[],
  markersRef: React.MutableRefObject<Marker[]>
) {
  markersRef.current.forEach((m) => m.remove());
  markersRef.current = jobs.map((job) => {
    const marker = L.marker([job.lat, job.lng]).addTo(map);
    const label = job.businessName ? `${job.title} — ${job.businessName}` : job.title;
    marker.bindPopup(
      `<strong>${escapeHtml(label)}</strong>${
        job.distanceLabel ? `<br/>${escapeHtml(job.distanceLabel)}` : ""
      }`
    );
    return marker;
  });
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
