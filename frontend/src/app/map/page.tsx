"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as maplibregl from "maplibre-gl";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronRight,
  Crosshair,
  Filter,
  Layers3,
  LocateFixed,
  MapPin,
  Maximize2,
  Radio,
  Search,
  Shield,
  SlidersHorizontal,
  X,
  Zap,
} from "lucide-react";

maplibregl.setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
);

type CameraStatus = "ONLINE" | "STANDBY";

type CameraData = {
  id: string;
  name: string;
  zone: string;
  status: CameraStatus;
  coordinates: [number, number];
};

type Incident = {
  id: string;
  type: string;
  location: string;
  time: string;
  status: "PENDING REVIEW" | "VERIFIED" | "RESOLVED";
  coordinates: [number, number];
  severity: "HIGH" | "MEDIUM" | "LOW";
};

const cameras: CameraData[] = [
  {
    id: "CAM-001",
    name: "Marathahalli Junction",
    zone: "East Bengaluru",
    status: "ONLINE",
    coordinates: [77.6974, 12.9591],
  },
  {
    id: "CAM-002",
    name: "Indiranagar 100ft",
    zone: "Central-East",
    status: "ONLINE",
    coordinates: [77.6408, 12.9784],
  },
  {
    id: "CAM-003",
    name: "MG Road Crossing",
    zone: "Central Bengaluru",
    status: "ONLINE",
    coordinates: [77.6068, 12.9756],
  },
  {
    id: "CAM-004",
    name: "Hebbal Flyover",
    zone: "North Bengaluru",
    status: "ONLINE",
    coordinates: [77.5929, 13.0358],
  },
  {
    id: "CAM-005",
    name: "Silk Board Junction",
    zone: "South-East Bengaluru",
    status: "STANDBY",
    coordinates: [77.6233, 12.9177],
  },
];

const incidents: Incident[] = [
  {
    id: "AE-2026-0842",
    type: "Vehicle collision",
    location: "Outer Ring Road, Marathahalli",
    time: "16:42:08",
    status: "VERIFIED",
    coordinates: [77.6974, 12.9591],
    severity: "HIGH",
  },
  {
    id: "AE-2026-0841",
    type: "Motorcycle fall",
    location: "Indiranagar 100ft",
    time: "16:31:24",
    status: "PENDING REVIEW",
    coordinates: [77.6408, 12.9784],
    severity: "MEDIUM",
  },
  {
    id: "AE-2026-0840",
    type: "Pedestrian incident",
    location: "MG Road Crossing",
    time: "16:18:52",
    status: "PENDING REVIEW",
    coordinates: [77.6068, 12.9756],
    severity: "HIGH",
  },
  {
    id: "AE-2026-0839",
    type: "Road obstruction",
    location: "Hebbal Flyover",
    time: "15:54:16",
    status: "RESOLVED",
    coordinates: [77.5929, 13.0358],
    severity: "LOW",
  },
];

const navItems = [
  { label: "Command Centre", href: "/command" },
  { label: "Vision Network", href: "/vision" },
  { label: "Incident Registry", href: "/incidents" },
  { label: "City Intelligence Map", href: "/map" },
  { label: "Urban Insights", href: "/analytics" },
];

export default function CityIntelligenceMapPage() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRefs = useRef<Marker[]>([]);

  const [mapReady, setMapReady] = useState(false);
  const [showCameras, setShowCameras] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);
  const [selectedCamera, setSelectedCamera] = useState<CameraData | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(
    incidents[0],
  );
  const [search, setSearch] = useState("");
  const [sidebarTab, setSidebarTab] = useState<"INCIDENTS" | "CAMERAS">(
    "INCIDENTS",
  );
  const [showFilters, setShowFilters] = useState(false);

  const onlineCount = cameras.filter((camera) => camera.status === "ONLINE").length;

  const filteredIncidents = useMemo(() => {
    return incidents.filter(
      (incident) =>
        incident.id.toLowerCase().includes(search.toLowerCase()) ||
        incident.location.toLowerCase().includes(search.toLowerCase()) ||
        incident.type.toLowerCase().includes(search.toLowerCase()),
    );
  }, [search]);

  const filteredCameras = useMemo(() => {
    return cameras.filter(
      (camera) =>
        camera.id.toLowerCase().includes(search.toLowerCase()) ||
        camera.name.toLowerCase().includes(search.toLowerCase()),
    );
  }, [search]);

  function flyTo(coordinates: [number, number], zoom = 15) {
    mapRef.current?.flyTo({
      center: coordinates,
      zoom,
      speed: 1.1,
      essential: true,
    });
  }

  function selectIncident(incident: Incident) {
    setSelectedIncident(incident);
    setSelectedCamera(null);
    flyTo(incident.coordinates);
  }

  function selectCamera(camera: CameraData) {
    setSelectedCamera(camera);
    setSelectedIncident(null);
    flyTo(camera.coordinates);
  }

  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://tiles.openfreemap.org/styles/dark",
      center: [77.5946, 12.9716],
      zoom: 11.5,
      minZoom: 9,
      maxZoom: 19,
      attributionControl: false,
    });

    mapRef.current = map;

    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        showZoom: true,
        visualizePitch: false,
      }),
      "bottom-right",
    );

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
      }),
      "bottom-left",
    );

    map.on("load", () => {
      const style = map.getStyle();

      style.layers?.forEach((layer) => {
        const id = layer.id.toLowerCase();

        try {
          if (id.includes("background")) {
            map.setPaintProperty(layer.id, "background-color", "#0D1519");
          }

          if (id.includes("water")) {
            if (layer.type === "fill") {
              map.setPaintProperty(layer.id, "fill-color", "#101D24");
            }
            if (layer.type === "line") {
              map.setPaintProperty(layer.id, "line-color", "#172B32");
            }
          }

          if (id.includes("building")) {
            map.setPaintProperty(layer.id, "fill-color", "#172429");
            map.setPaintProperty(layer.id, "fill-opacity", 0.65);
          }

          if (
            id.includes("park") ||
            id.includes("landcover") ||
            id.includes("landuse")
          ) {
            if (layer.type === "fill") {
              map.setPaintProperty(layer.id, "fill-color", "#12201F");
            }
          }

          if (id.includes("road") || id.includes("transportation")) {
            if (layer.type === "line") {
              map.setPaintProperty(layer.id, "line-color", "#263B43");
            }
          }

          if (layer.type === "symbol") {
            map.setPaintProperty(layer.id, "text-color", "#8CA2A5");
            map.setPaintProperty(
              layer.id,
              "text-halo-color",
              "#0D1519",
            );
            map.setPaintProperty(
              layer.id,
              "text-halo-width",
              1.2,
            );
          }
        } catch {
          // Some style layers do not expose every paint property.
        }
      });

      setMapReady(true);
    });

    return () => {
      markerRefs.current.forEach((marker) => marker.remove());
      markerRefs.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !mapReady) return;

    markerRefs.current.forEach((marker) => marker.remove());
    markerRefs.current = [];

    if (showCameras) {
      cameras.forEach((camera) => {
        const element = document.createElement("button");

        element.className = `city-map-marker camera-map-marker ${
          camera.status === "STANDBY" ? "marker-standby" : ""
        }`;

        element.innerHTML = `
          <span class="marker-core">
            <span class="marker-pulse"></span>
            <span class="marker-symbol">✳</span>
          </span>
        `;

        element.title = `${camera.id} · ${camera.name}`;

        element.addEventListener("click", (event) => {
          event.stopPropagation();
          setSelectedCamera(camera);
          setSelectedIncident(null);
        });

        const marker = new maplibregl.Marker({
          element,
          anchor: "center",
        })
          .setLngLat(camera.coordinates)
          .addTo(map);

        markerRefs.current.push(marker);
      });
    }

    if (showIncidents) {
      incidents.forEach((incident) => {
        const element = document.createElement("button");

        element.className = `city-map-marker incident-map-marker severity-${incident.severity.toLowerCase()}`;

        element.innerHTML = `
          <span class="incident-marker-core">
            <span class="incident-marker-pulse"></span>
            <span class="incident-marker-icon">!</span>
          </span>
        `;

        element.title = `${incident.id} · ${incident.type}`;

        element.addEventListener("click", (event) => {
          event.stopPropagation();
          setSelectedIncident(incident);
          setSelectedCamera(null);
        });

        const marker = new maplibregl.Marker({
          element,
          anchor: "center",
        })
          .setLngLat(incident.coordinates)
          .addTo(map);

        markerRefs.current.push(marker);
      });
    }
  }, [mapReady, showCameras, showIncidents]);

  useEffect(() => {
    if (!mapReady) return;

    const timer = window.setTimeout(() => {
      mapRef.current?.resize();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [mapReady, sidebarTab]);

  return (
    <main className="city-map-page">
      <style jsx global>{`
        .city-map-page {
          --cm-bg: #080b0e;
          --cm-panel: #0d1317;
          --cm-panel2: #111a1f;
          --cm-border: rgba(255, 255, 255, 0.085);
          --cm-cyan: #75e8e1;
          --cm-muted: #7d8a8e;
          --cm-text: #edf2f3;
          min-height: 100vh;
          background: var(--cm-bg);
          color: var(--cm-text);
          font-family: var(--sans, "Space Grotesk", sans-serif);
        }

        .city-map-page * {
          box-sizing: border-box;
        }

        .cm-mono {
          font-family: "DM Mono", monospace;
        }

        .cm-topbar {
          height: 76px;
          padding: 0 34px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--cm-border);
          background: rgba(8, 11, 14, 0.97);
          position: relative;
          z-index: 20;
        }

        .cm-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          color: inherit;
          min-width: 215px;
        }

        .cm-brand-icon {
          width: 39px;
          height: 39px;
          border: 1px solid rgba(117, 232, 225, 0.35);
          background: rgba(117, 232, 225, 0.05);
          color: var(--cm-cyan);
          display: grid;
          place-items: center;
        }

        .cm-brand-name {
          font-size: 19px;
          font-weight: 700;
          letter-spacing: 1.4px;
          line-height: 1;
        }

        .cm-brand-name span {
          color: var(--cm-cyan);
        }

        .cm-brand-subtitle {
          color: var(--cm-muted);
          font: 8px "DM Mono", monospace;
          letter-spacing: 2px;
          margin-top: 5px;
        }

        .cm-nav {
          display: flex;
          align-items: center;
          height: 100%;
          gap: 3px;
        }

        .cm-nav a {
          display: flex;
          align-items: center;
          height: 100%;
          padding: 0 12px;
          color: #7f8c91;
          text-decoration: none;
          font-size: 10px;
          border-bottom: 2px solid transparent;
          transition: 0.2s;
          white-space: nowrap;
        }

        .cm-nav a:hover,
        .cm-nav a.active {
          color: var(--cm-cyan);
          border-bottom-color: var(--cm-cyan);
          background: rgba(117, 232, 225, 0.035);
        }

        .cm-top-state {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #91a1a2;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.8px;
        }

        .cm-top-state i {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--cm-cyan);
          box-shadow: 0 0 10px rgba(117, 232, 225, 0.7);
        }

        .cm-main {
          padding: 27px 34px 40px;
          max-width: 1800px;
          margin: 0 auto;
        }

        .cm-breadcrumb {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #68777b;
          font: 8px "DM Mono", monospace;
          letter-spacing: 1px;
          margin-bottom: 19px;
        }

        .cm-breadcrumb span:last-child {
          color: var(--cm-cyan);
        }

        .cm-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 24px;
        }

        .cm-eyebrow {
          display: flex;
          align-items: center;
          gap: 9px;
          color: var(--cm-cyan);
          font: 8px "DM Mono", monospace;
          letter-spacing: 2px;
          margin-bottom: 11px;
        }

        .cm-eyebrow::before {
          content: "";
          height: 1px;
          width: 18px;
          background: var(--cm-cyan);
        }

        .cm-heading h1 {
          margin: 0;
          font-size: clamp(29px, 4vw, 40px);
          letter-spacing: -1.7px;
          font-weight: 600;
        }

        .cm-heading h1 span {
          color: var(--cm-cyan);
        }

        .cm-heading p {
          color: var(--cm-muted);
          font-size: 11px;
          line-height: 1.6;
          margin: 10px 0 0;
          max-width: 540px;
        }

        .cm-heading-status {
          padding: 10px 13px;
          border: 1px solid var(--cm-border);
          background: var(--cm-panel);
          display: flex;
          align-items: center;
          gap: 9px;
          color: #a1b1b2;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.7px;
          white-space: nowrap;
        }

        .cm-heading-status svg {
          color: var(--cm-cyan);
        }

        .cm-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 11px;
          margin-bottom: 19px;
        }

        .cm-stat {
          padding: 15px 17px;
          background: linear-gradient(140deg, #11191e, #0c1115);
          border: 1px solid var(--cm-border);
        }

        .cm-stat-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: #87969a;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.8px;
        }

        .cm-stat-label svg {
          color: var(--cm-cyan);
        }

        .cm-stat-value {
          font-size: 27px;
          font-weight: 600;
          letter-spacing: -1px;
          margin-top: 11px;
        }

        .cm-stat-foot {
          color: #738186;
          font: 7px "DM Mono", monospace;
          margin-top: 5px;
        }

        .cm-workspace {
          display: grid;
          grid-template-columns: 315px minmax(0, 1fr);
          gap: 12px;
          align-items: stretch;
        }

        .cm-sidebar {
          border: 1px solid var(--cm-border);
          background: var(--cm-panel);
          min-width: 0;
          display: flex;
          flex-direction: column;
        }

        .cm-sidebar-header {
          padding: 15px;
          border-bottom: 1px solid var(--cm-border);
        }

        .cm-sidebar-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .cm-sidebar-heading h2 {
          font-size: 12px;
          font-weight: 600;
          margin: 0;
        }

        .cm-sidebar-heading span {
          color: var(--cm-cyan);
          font: 8px "DM Mono", monospace;
        }

        .cm-sidebar-search {
          display: flex;
          align-items: center;
          gap: 8px;
          height: 34px;
          border: 1px solid var(--cm-border);
          background: #080d10;
          padding: 0 9px;
          margin-top: 13px;
          color: #728086;
        }

        .cm-sidebar-search input {
          border: 0;
          outline: 0;
          background: transparent;
          color: white;
          width: 100%;
          font: 9px "DM Mono", monospace;
        }

        .cm-sidebar-search input::placeholder {
          color: #647176;
        }

        .cm-tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          padding: 0 14px;
          border-bottom: 1px solid var(--cm-border);
        }

        .cm-tabs button {
          height: 41px;
          background: transparent;
          border: 0;
          border-bottom: 2px solid transparent;
          color: #758389;
          font: 8px "DM Mono", monospace;
          cursor: pointer;
        }

        .cm-tabs button.active {
          color: var(--cm-cyan);
          border-bottom-color: var(--cm-cyan);
        }

        .cm-list {
          flex: 1;
          min-height: 300px;
          max-height: 515px;
          overflow-y: auto;
        }

        .cm-list-item {
          display: block;
          width: 100%;
          padding: 14px;
          text-align: left;
          border: 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.055);
          background: transparent;
          color: inherit;
          cursor: pointer;
          transition: 0.2s;
        }

        .cm-list-item:hover,
        .cm-list-item.selected {
          background: rgba(117, 232, 225, 0.055);
        }

        .cm-list-item.selected {
          box-shadow: inset 2px 0 var(--cm-cyan);
        }

        .cm-list-item-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .cm-list-id {
          color: var(--cm-cyan);
          font: 8px "DM Mono", monospace;
        }

        .cm-list-badge {
          font: 7px "DM Mono", monospace;
          padding: 4px 6px;
          border: 1px solid var(--cm-border);
          color: #a0adad;
        }

        .cm-list-badge.high {
          color: #ff777e;
          border-color: rgba(255, 83, 94, 0.25);
          background: rgba(255, 83, 94, 0.06);
        }

        .cm-list-badge.medium {
          color: #e7ba74;
          border-color: rgba(231, 186, 116, 0.25);
        }

        .cm-list-badge.low {
          color: #8de0ae;
          border-color: rgba(141, 224, 174, 0.2);
        }

        .cm-list-item h3 {
          margin: 10px 0 5px;
          font-size: 11px;
          font-weight: 600;
        }

        .cm-list-item p {
          margin: 0;
          color: #78868b;
          font-size: 9px;
        }

        .cm-list-item-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 12px;
          color: #738186;
          font: 7px "DM Mono", monospace;
        }

        .cm-map-area {
          min-width: 0;
          border: 1px solid var(--cm-border);
          background: #0c1317;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .cm-map-toolbar {
          min-height: 54px;
          padding: 0 15px;
          border-bottom: 1px solid var(--cm-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          background: #0d1418;
        }

        .cm-map-toolbar-title {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #c6d2d2;
          font-size: 10px;
          font-weight: 500;
        }

        .cm-map-toolbar-title svg {
          color: var(--cm-cyan);
        }

        .cm-map-tools {
          display: flex;
          align-items: center;
          gap: 7px;
        }

        .cm-map-tools button {
          min-height: 30px;
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 0 9px;
          border: 1px solid var(--cm-border);
          background: #111a1f;
          color: #91a0a2;
          font: 7px "DM Mono", monospace;
          cursor: pointer;
          transition: 0.2s;
        }

        .cm-map-tools button:hover,
        .cm-map-tools button.active {
          color: var(--cm-cyan);
          border-color: rgba(117, 232, 225, 0.4);
          background: rgba(117, 232, 225, 0.06);
        }

        .cm-map {
          position: relative;
          min-height: 560px;
          height: 620px;
          width: 100%;
          background: #0d1519;
        }

        .cm-map-loading {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 12px;
          z-index: 4;
          color: var(--cm-cyan);
          background: #0d1519;
          font: 8px "DM Mono", monospace;
          letter-spacing: 1px;
          pointer-events: none;
        }

        .cm-map-loading svg {
          animation: cmSpin 2s linear infinite;
        }

        @keyframes cmSpin {
          to {
            transform: rotate(360deg);
          }
        }

        .city-map-marker {
          border: 0;
          background: transparent;
          cursor: pointer;
          padding: 0;
          outline: none;
        }

        .camera-map-marker {
          width: 32px;
          height: 32px;
          position: relative;
        }

        .marker-core {
          width: 29px;
          height: 29px;
          position: relative;
          border: 1px solid rgba(117, 232, 225, 0.75);
          background: rgba(10, 25, 27, 0.9);
          color: var(--cm-cyan);
          display: grid;
          place-items: center;
          transform: rotate(45deg);
          box-shadow: 0 0 15px rgba(117, 232, 225, 0.2);
        }

        .marker-symbol {
          font-size: 17px;
          transform: rotate(-45deg);
        }

        .marker-pulse {
          position: absolute;
          inset: -5px;
          border: 1px solid rgba(117, 232, 225, 0.3);
          animation: markerPulse 2.4s ease-out infinite;
        }

        .marker-standby .marker-core {
          color: #e7ba74;
          border-color: rgba(231, 186, 116, 0.7);
        }

        .marker-standby .marker-pulse {
          border-color: rgba(231, 186, 116, 0.3);
        }

        .incident-map-marker {
          width: 34px;
          height: 34px;
        }

        .incident-marker-core {
          width: 30px;
          height: 30px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: rgba(255, 83, 94, 0.9);
          border: 1px solid #ff9298;
          color: #fff;
          position: relative;
          box-shadow: 0 0 20px rgba(255, 83, 94, 0.4);
        }

        .severity-medium .incident-marker-core {
          background: rgba(226, 167, 86, 0.9);
          border-color: #f0c98e;
        }

        .severity-low .incident-marker-core {
          background: rgba(102, 169, 127, 0.9);
          border-color: #9fe1b6;
        }

        .incident-marker-icon {
          font: 14px "DM Mono", monospace;
        }

        .incident-marker-pulse {
          position: absolute;
          inset: -5px;
          border: 1px solid rgba(255, 83, 94, 0.6);
          border-radius: 50%;
          animation: markerPulse 2s ease-out infinite;
        }

        @keyframes markerPulse {
          0% {
            transform: scale(0.8);
            opacity: 0.8;
          }
          100% {
            transform: scale(1.9);
            opacity: 0;
          }
        }

        .maplibregl-ctrl-group {
          border: 1px solid rgba(117, 232, 225, 0.2) !important;
          background: #111a1f !important;
          border-radius: 0 !important;
          overflow: hidden;
        }

        .maplibregl-ctrl-group button {
          background-color: #111a1f !important;
          border-color: rgba(255, 255, 255, 0.08) !important;
        }

        .maplibregl-ctrl-group button span {
          filter: invert(1);
        }

        .maplibregl-ctrl-attrib {
          background: rgba(8, 11, 14, 0.8) !important;
          color: #8b999d !important;
          font-size: 9px !important;
        }

        .maplibregl-ctrl-attrib a {
          color: #75e8e1 !important;
        }

        .cm-map-legend {
          position: absolute;
          bottom: 20px;
          left: 18px;
          z-index: 3;
          display: flex;
          flex-direction: column;
          gap: 9px;
          background: rgba(8, 13, 16, 0.9);
          border: 1px solid var(--cm-border);
          padding: 12px;
          backdrop-filter: blur(12px);
        }

        .cm-legend-title {
          color: #7d8b8e;
          font: 7px "DM Mono", monospace;
          letter-spacing: 1px;
          margin-bottom: 2px;
        }

        .cm-legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #b1bebe;
          font: 8px "DM Mono", monospace;
        }

        .cm-legend-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--cm-cyan);
          box-shadow: 0 0 8px rgba(117, 232, 225, 0.5);
        }

        .cm-legend-dot.red {
          background: #ff646e;
          box-shadow: 0 0 8px rgba(255, 83, 94, 0.5);
        }

        .cm-legend-dot.amber {
          background: #e7ba74;
          box-shadow: 0 0 8px rgba(231, 186, 116, 0.4);
        }

        .cm-selection-card {
          position: absolute;
          right: 17px;
          top: 17px;
          z-index: 5;
          width: min(275px, calc(100% - 34px));
          background: rgba(10, 17, 21, 0.96);
          border: 1px solid rgba(117, 232, 225, 0.28);
          padding: 15px;
          box-shadow: 0 15px 50px rgba(0, 0, 0, 0.45);
          backdrop-filter: blur(14px);
        }

        .cm-selection-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .cm-selection-top span {
          color: var(--cm-cyan);
          font: 8px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .cm-selection-close {
          border: 0;
          background: transparent;
          color: #829196;
          cursor: pointer;
        }

        .cm-selection-card h3 {
          margin: 15px 0 5px;
          font-size: 15px;
          font-weight: 600;
        }

        .cm-selection-card p {
          color: #89979a;
          font-size: 9px;
          line-height: 1.6;
          margin: 0;
        }

        .cm-selection-meta {
          border-top: 1px solid var(--cm-border);
          margin-top: 13px;
          padding-top: 12px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .cm-selection-meta span {
          display: block;
          color: #76858a;
          font: 7px "DM Mono", monospace;
        }

        .cm-selection-meta strong {
          display: block;
          margin-top: 5px;
          color: #d8e2e2;
          font: 10px "DM Mono", monospace;
        }

        .cm-selection-link {
          margin-top: 13px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px;
          background: rgba(117, 232, 225, 0.07);
          border: 1px solid rgba(117, 232, 225, 0.17);
          color: var(--cm-cyan);
          font: 8px "DM Mono", monospace;
          text-decoration: none;
        }

        .cm-map-footer {
          min-height: 41px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 0 14px;
          border-top: 1px solid var(--cm-border);
          background: #0d1418;
          color: #819095;
          font: 7px "DM Mono", monospace;
        }

        .cm-map-footer span:first-child {
          color: var(--cm-cyan);
        }

        .cm-disclaimer {
          margin-top: 17px;
          padding: 12px 14px;
          border: 1px solid rgba(117, 232, 225, 0.13);
          background: rgba(117, 232, 225, 0.035);
          color: #89999c;
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 9px;
          line-height: 1.6;
        }

        .cm-disclaimer svg {
          color: var(--cm-cyan);
          flex-shrink: 0;
        }

        .cm-disclaimer strong {
          color: #c3d0d0;
          font-weight: 500;
        }

        .cm-footer {
          display: flex;
          justify-content: space-between;
          padding-top: 22px;
          margin-top: 22px;
          border-top: 1px solid var(--cm-border);
          color: #657378;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.6px;
        }

        @media (max-width: 1200px) {
          .cm-topbar {
            padding: 0 20px;
          }

          .cm-nav a {
            padding: 0 7px;
            font-size: 9px;
          }

          .cm-main {
            padding-left: 20px;
            padding-right: 20px;
          }

          .cm-workspace {
            grid-template-columns: 270px minmax(0, 1fr);
          }
        }

        @media (max-width: 950px) {
          .cm-nav {
            display: none;
          }

          .cm-workspace {
            grid-template-columns: 1fr;
          }

          .cm-sidebar {
            order: 2;
          }

          .cm-map-area {
            order: 1;
          }

          .cm-list {
            max-height: 300px;
          }

          .cm-map {
            height: 530px;
            min-height: 450px;
          }
        }

        @media (max-width: 620px) {
          .cm-topbar {
            height: 65px;
            padding: 0 14px;
          }

          .cm-brand {
            min-width: 0;
          }

          .cm-top-state {
            font-size: 7px;
          }

          .cm-main {
            padding: 22px 13px 35px;
          }

          .cm-heading {
            flex-direction: column;
            align-items: flex-start;
          }

          .cm-heading-status {
            font-size: 7px;
          }

          .cm-stats {
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
          }

          .cm-stat {
            padding: 12px;
          }

          .cm-stat-value {
            font-size: 23px;
          }

          .cm-map-toolbar {
            align-items: flex-start;
            flex-direction: column;
            padding: 12px;
          }

          .cm-map-tools {
            width: 100%;
          }

          .cm-map-tools button {
            flex: 1;
            justify-content: center;
          }

          .cm-map {
            height: 440px;
            min-height: 440px;
          }

          .cm-map-legend {
            bottom: 14px;
            left: 10px;
            padding: 9px;
          }

          .cm-selection-card {
            top: 10px;
            right: 10px;
            padding: 11px;
          }

          .cm-map-footer {
            font-size: 6px;
          }

          .cm-footer {
            flex-direction: column;
            gap: 9px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .city-map-page *,
          .city-map-page *::before,
          .city-map-page *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <header className="cm-topbar">
        <Link href="/" className="cm-brand">
          <div className="cm-brand-icon">
            <Crosshair size={22} strokeWidth={1.5} />
          </div>
          <div>
            <div className="cm-brand-name">
              AEON<span>.</span>
            </div>
            <div className="cm-brand-subtitle">URBAN INTELLIGENCE</div>
          </div>
        </Link>

        <nav className="cm-nav">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={item.href === "/map" ? "active" : ""}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="cm-top-state">
          <i />
          DEMO ENVIRONMENT
        </div>
      </header>

      <div className="cm-main">
        <div className="cm-breadcrumb">
          OPERATIONS <ChevronRight size={11} /> CITY INTELLIGENCE MAP
        </div>

        <section className="cm-heading">
          <div>
            <div className="cm-eyebrow">GEOSPATIAL INTELLIGENCE SYSTEM</div>
            <h1>
              City <span>Intelligence.</span>
            </h1>
            <p>
              A geographical overview of Bengaluru's monitored camera
              network and recorded incident locations.
            </p>
          </div>

          <div className="cm-heading-status">
            <LocateFixed size={14} />
            BENGALURU · KARNATAKA, INDIA
          </div>
        </section>

        <section className="cm-stats">
          <div className="cm-stat">
            <div className="cm-stat-label">
              REGISTERED CAMERAS <Camera size={15} />
            </div>
            <div className="cm-stat-value">{cameras.length}</div>
            <div className="cm-stat-foot">DEMO NETWORK</div>
          </div>

          <div className="cm-stat">
            <div className="cm-stat-label">
              ONLINE CAMERAS <Radio size={15} />
            </div>
            <div className="cm-stat-value">{onlineCount}</div>
            <div className="cm-stat-foot">SIMULATED NETWORK STATUS</div>
          </div>

          <div className="cm-stat">
            <div className="cm-stat-label">
              RECORDED INCIDENTS <AlertTriangle size={15} />
            </div>
            <div className="cm-stat-value">{incidents.length}</div>
            <div className="cm-stat-foot">DEMO INCIDENT RECORDS</div>
          </div>

          <div className="cm-stat">
            <div className="cm-stat-label">
              VERIFIED INCIDENTS <CheckCircle2 size={15} />
            </div>
            <div className="cm-stat-value">
              {incidents.filter((item) => item.status === "VERIFIED").length}
            </div>
            <div className="cm-stat-foot">OPERATOR REVIEW STATUS</div>
          </div>
        </section>

        <section className="cm-workspace">
          <aside className="cm-sidebar">
            <div className="cm-sidebar-header">
              <div className="cm-sidebar-heading">
                <h2>Geospatial Index</h2>
                <span>NETWORK DATA</span>
              </div>

              <div className="cm-sidebar-search">
                <Search size={13} />
                <input
                  placeholder="Search locations, IDs..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>

            <div className="cm-tabs">
              <button
                className={sidebarTab === "INCIDENTS" ? "active" : ""}
                onClick={() => setSidebarTab("INCIDENTS")}
              >
                INCIDENTS ({incidents.length})
              </button>

              <button
                className={sidebarTab === "CAMERAS" ? "active" : ""}
                onClick={() => setSidebarTab("CAMERAS")}
              >
                CAMERAS ({cameras.length})
              </button>
            </div>

            <div className="cm-list">
              {sidebarTab === "INCIDENTS" ? (
                filteredIncidents.map((incident) => (
                  <button
                    key={incident.id}
                    className={`cm-list-item ${
                      selectedIncident?.id === incident.id ? "selected" : ""
                    }`}
                    onClick={() => selectIncident(incident)}
                  >
                    <div className="cm-list-item-top">
                      <span className="cm-list-id">{incident.id}</span>
                      <span
                        className={`cm-list-badge ${incident.severity.toLowerCase()}`}
                      >
                        {incident.severity}
                      </span>
                    </div>

                    <h3>{incident.type}</h3>
                    <p>{incident.location}</p>

                    <div className="cm-list-item-bottom">
                      <span>{incident.time}</span>
                      <span>{incident.status}</span>
                    </div>
                  </button>
                ))
              ) : (
                filteredCameras.map((camera) => (
                  <button
                    key={camera.id}
                    className={`cm-list-item ${
                      selectedCamera?.id === camera.id ? "selected" : ""
                    }`}
                    onClick={() => selectCamera(camera)}
                  >
                    <div className="cm-list-item-top">
                      <span className="cm-list-id">{camera.id}</span>
                      <span className="cm-list-badge">
                        {camera.status}
                      </span>
                    </div>

                    <h3>{camera.name}</h3>
                    <p>{camera.zone}</p>

                    <div className="cm-list-item-bottom">
                      <span>CAMERA NETWORK</span>
                      <span>VIEW LOCATION →</span>
                    </div>
                  </button>
                ))
              )}

              {sidebarTab === "INCIDENTS" && filteredIncidents.length === 0 && (
                <div style={{ padding: 20, color: "#819095", fontSize: 10 }}>
                  No matching incidents.
                </div>
              )}

              {sidebarTab === "CAMERAS" && filteredCameras.length === 0 && (
                <div style={{ padding: 20, color: "#819095", fontSize: 10 }}>
                  No matching cameras.
                </div>
              )}
            </div>
          </aside>

          <div className="cm-map-area">
            <div className="cm-map-toolbar">
              <div className="cm-map-toolbar-title">
                <Layers3 size={15} />
                BENGALURU · LIVE GEOSPATIAL VIEW
              </div>

              <div className="cm-map-tools">
                <button
                  className={showCameras ? "active" : ""}
                  onClick={() => setShowCameras(!showCameras)}
                >
                  <Camera size={12} />
                  CAMERAS
                </button>

                <button
                  className={showIncidents ? "active" : ""}
                  onClick={() => setShowIncidents(!showIncidents)}
                >
                  <AlertTriangle size={12} />
                  INCIDENTS
                </button>

                <button
                  onClick={() => {
                    setSelectedCamera(null);
                    setSelectedIncident(null);
                    flyTo([77.5946, 12.9716], 11.5);
                  }}
                >
                  <Crosshair size={12} />
                  RESET VIEW
                </button>
              </div>
            </div>

            <div className="cm-map" ref={mapContainer}>
              {!mapReady && (
                <div className="cm-map-loading">
                  <Activity size={25} />
                  INITIALISING GEOSPATIAL NETWORK
                </div>
              )}

              <div className="cm-map-legend">
                <div className="cm-legend-title">MAP LEGEND</div>
                <div className="cm-legend-item">
                  <span className="cm-legend-dot" />
                  ACTIVE CAMERA
                </div>
                <div className="cm-legend-item">
                  <span className="cm-legend-dot amber" />
                  STANDBY CAMERA
                </div>
                <div className="cm-legend-item">
                  <span className="cm-legend-dot red" />
                  INCIDENT LOCATION
                </div>
              </div>

              {(selectedIncident || selectedCamera) && (
                <div className="cm-selection-card">
                  <div className="cm-selection-top">
                    <span>
                      {selectedIncident ? "INCIDENT INSPECTOR" : "CAMERA INSPECTOR"}
                    </span>
                    <button
                      className="cm-selection-close"
                      onClick={() => {
                        setSelectedIncident(null);
                        setSelectedCamera(null);
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {selectedIncident && (
                    <>
                      <h3>{selectedIncident.type}</h3>
                      <p>{selectedIncident.location}</p>

                      <div className="cm-selection-meta">
                        <div>
                          <span>INCIDENT ID</span>
                          <strong>{selectedIncident.id}</strong>
                        </div>
                        <div>
                          <span>SEVERITY</span>
                          <strong>{selectedIncident.severity}</strong>
                        </div>
                        <div>
                          <span>DETECTION TIME</span>
                          <strong>{selectedIncident.time}</strong>
                        </div>
                        <div>
                          <span>REVIEW STATUS</span>
                          <strong>{selectedIncident.status}</strong>
                        </div>
                      </div>

                      <Link
                        href="/incidents"
                        className="cm-selection-link"
                      >
                        OPEN INCIDENT REGISTRY
                        <ArrowUpRight size={13} />
                      </Link>
                    </>
                  )}

                  {selectedCamera && (
                    <>
                      <h3>{selectedCamera.name}</h3>
                      <p>{selectedCamera.zone}, Bengaluru</p>

                      <div className="cm-selection-meta">
                        <div>
                          <span>CAMERA ID</span>
                          <strong>{selectedCamera.id}</strong>
                        </div>
                        <div>
                          <span>STATUS</span>
                          <strong>{selectedCamera.status}</strong>
                        </div>
                      </div>

                      <Link
                        href="/vision"
                        className="cm-selection-link"
                      >
                        OPEN VISION NETWORK
                        <ArrowUpRight size={13} />
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="cm-map-footer">
              <span>MAP ENGINE · MAPLIBRE GL</span>
              <span>COORDINATE SYSTEM · WGS84</span>
              <span>DATA · DEMONSTRATION RECORDS</span>
            </div>
          </div>
        </section>

        <div className="cm-disclaimer">
          <Shield size={16} />
          <div>
            <strong>DEMONSTRATION DATA.</strong>{" "}
            Camera and incident coordinates represent predefined demo
            locations in Bengaluru. Markers do not represent verified
            CCTV coverage, live accident reports or real-time emergency
            service positions.
          </div>
        </div>

        <footer className="cm-footer">
          <span>AEON · URBAN INTELLIGENCE NETWORK</span>
          <span>SEE. DETECT. RESPOND. · BENGALURU, INDIA</span>
        </footer>
      </div>
    </main>
  );
}