"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
maplibregl.setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString()
);
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Crosshair,
  Eye,
  Layers3,
  LocateFixed,
  MapPin,
  Maximize2,
  Menu,
  Radio,
  Search,
  Settings2,
  Shield,
  Siren,
  Wifi,
  X,
  Zap,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_AEON_API_URL || "http://127.0.0.1:8000";

type IncidentStatus = "ACTIVE" | "VERIFYING" | "RESOLVED";

type Incident = {
  id: string;
  type: string;
  location: string;
  time: string;
  confidence: number;
  status: IncidentStatus;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  coordinates: [number, number];
  description: string;
};

const incidents: Incident[] = [
  {
    id: "AE-2026-0842",
    type: "Vehicle collision",
    location: "Outer Ring Road, Marathahalli",
    time: "16:42:08",
    confidence: 96,
    status: "ACTIVE",
    severity: "CRITICAL",
    coordinates: [77.6974, 12.9591],
    description:
      "Possible two-wheeler and passenger vehicle collision detected. Operator verification required.",
  },
  {
    id: "AE-2026-0841",
    type: "Motorcycle fall",
    location: "Indiranagar 100 Feet Road",
    time: "16:38:21",
    confidence: 91,
    status: "VERIFYING",
    severity: "HIGH",
    coordinates: [77.6408, 12.9784],
    description:
      "A possible motorcycle fall was detected. Post-event movement is being monitored.",
  },
  {
    id: "AE-2026-0840",
    type: "Road obstruction",
    location: "MG Road, Bengaluru",
    time: "16:31:45",
    confidence: 88,
    status: "ACTIVE",
    severity: "MEDIUM",
    coordinates: [77.6068, 12.9756],
    description:
      "Stationary object detected in the roadway. Potential traffic obstruction.",
  },
  {
    id: "AE-2026-0839",
    type: "Possible collision",
    location: "Hebbal Flyover",
    time: "16:24:12",
    confidence: 84,
    status: "RESOLVED",
    severity: "HIGH",
    coordinates: [77.5929, 13.0358],
    description:
      "Potential collision flagged for review. This demonstration incident has been marked resolved.",
  },
];

const cameras = [
  {
    id: "CAM-001",
    name: "Marathahalli Junction",
    location: "East Bengaluru",
    status: "ONLINE",
    coordinates: [77.6974, 12.9591] as [number, number],
  },
  {
    id: "CAM-002",
    name: "Indiranagar 100ft",
    location: "Central-East",
    status: "ONLINE",
    coordinates: [77.6408, 12.9784] as [number, number],
  },
  {
    id: "CAM-003",
    name: "MG Road Crossing",
    location: "Central Bengaluru",
    status: "ONLINE",
    coordinates: [77.6068, 12.9756] as [number, number],
  },
  {
    id: "CAM-004",
    name: "Hebbal Flyover",
    location: "North Bengaluru",
    status: "ONLINE",
    coordinates: [77.5929, 13.0358] as [number, number],
  },
  {
    id: "CAM-005",
    name: "Silk Board Junction",
    location: "South-East Bengaluru",
    status: "STANDBY",
    coordinates: [77.6233, 12.9177] as [number, number],
  },
];

const filters = ["ALL", "ACTIVE", "VERIFYING", "RESOLVED"] as const;

const CAMERA_ASSOCIATION_RADIUS_METERS = 1000;

function getDistanceMeters(
  first: [number, number],
  second: [number, number]
): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadiusMeters = 6371000;

  const [firstLng, firstLat] = first;
  const [secondLng, secondLat] = second;

  const latitudeDifference = toRadians(secondLat - firstLat);
  const longitudeDifference = toRadians(secondLng - firstLng);

  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(firstLat)) *
      Math.cos(toRadians(secondLat)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return (
    2 *
    earthRadiusMeters *
    Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}


export default function CommandPage() {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);

  const [selectedIncident, setSelectedIncident] = useState<Incident>(
    incidents[0]
  );
  const [activeFilter, setActiveFilter] =
    useState<(typeof filters)[number]>("ALL");
  const [search, setSearch] = useState("");
  const [clock, setClock] = useState("--:--:--");
  const [mapReady, setMapReady] = useState(false);
  const [showCameras, setShowCameras] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [liveNotifications, setLiveNotifications] = useState<
    Array<{ id: number; incident_id: string; channel: string; note: string; createdAt: string }>
  >([]);
  const [selectedCamera, setSelectedCamera] = useState<string | null>(null);

  const nearbyCameras = useMemo(
    () =>
      cameras
        .map((camera) => ({
          ...camera,
          distanceMeters: getDistanceMeters(
            selectedIncident.coordinates,
            camera.coordinates
          ),
        }))
        .filter(
          (camera) =>
            camera.distanceMeters <= CAMERA_ASSOCIATION_RADIUS_METERS
        )
        .sort((a, b) => a.distanceMeters - b.distanceMeters),
    [selectedIncident]
  );

  const nearbyCameraIds = useMemo(
    () => new Set(nearbyCameras.map((camera) => camera.id)),
    [nearbyCameras]
  );

  const activeCamera = cameras.find((camera) => camera.id === selectedCamera) ?? null;
  const cameraIncidents = activeCamera
    ? incidents
        .map((incident) => ({
          ...incident,
          distanceMeters: getDistanceMeters(
            activeCamera.coordinates,
            incident.coordinates
          ),
        }))
        .filter((incident) => incident.distanceMeters <= CAMERA_ASSOCIATION_RADIUS_METERS)
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
    : [];

  useEffect(() => {
    let active = true;
    const loadNotifications = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/notifications?limit=15`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data?.notifications)) {
          setLiveNotifications(data.notifications);
        }
      } catch {
        // Ignore transient network errors
      }
    };
    loadNotifications();
    const timer = setInterval(loadNotifications, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!selectedCamera) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedCamera(null);
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [selectedCamera]);

  // Live local clock
  useEffect(() => {
    const updateClock = () => {
      setClock(
        new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date())
      );
    };

    updateClock();
    const interval = window.setInterval(updateClock, 1000);

    return () => window.clearInterval(interval);
  }, []);

  // Initialize MapLibre
 useEffect(() => {
  if (!mapContainer.current || mapRef.current) return;

  

  const map = new maplibregl.Map({
    container: mapContainer.current,
    style: "https://tiles.openfreemap.org/styles/dark",
    center: [77.5946, 12.9716],
    zoom: 11.7,
    pitch: 38,
    bearing: -15,
    attributionControl: false,
  });

  // ==========================================
// AEON CUSTOM MAP THEME
// ==========================================

map.on("style.load", () => {
  const layers = map.getStyle().layers ?? [];

  layers.forEach((layer) => {
    const id = layer.id.toLowerCase();
    const sourceLayer = (layer as any)["source-layer"]?.toLowerCase() ?? "";

    // BACKGROUND
    if (layer.type === "background") {
      map.setPaintProperty(
        layer.id,
        "background-color",
        "#0D1519"
      );
    }

    // WATER
    if (
      id.includes("water") ||
      sourceLayer === "water"
    ) {
      if (layer.type === "fill") {
        map.setPaintProperty(
          layer.id,
          "fill-color",
          "#101D24"
        );
      }

      if (layer.type === "line") {
        map.setPaintProperty(
          layer.id,
          "line-color",
          "#172B32"
        );
      }
    }

    // BUILDINGS
    if (
      id.includes("building") ||
      sourceLayer === "building"
    ) {
      if (layer.type === "fill") {
        map.setPaintProperty(
          layer.id,
          "fill-color",
          "#111E22"
        );
      }
    }

    // PARKS AND GREEN AREAS
    if (
      id.includes("park") ||
      id.includes("landcover") ||
      id.includes("landuse")
    ) {
      if (layer.type === "fill") {
        map.setPaintProperty(
          layer.id,
          "fill-color",
          "#12201F"
        );
      }
    }

   // ==========================================
// AEON ROAD NETWORK
// ==========================================

if (
  id.includes("road") ||
  id.includes("transportation") ||
  id.includes("highway") ||
  id.includes("street")
) {
  if (layer.type === "line") {
    const isMajor =
      id.includes("major") ||
      id.includes("motorway") ||
      id.includes("trunk") ||
      id.includes("primary");

    map.setPaintProperty(
      layer.id,
      "line-color",
      isMajor ? "#263B43" : "#19282E"
    );

    map.setPaintProperty(
      layer.id,
      "line-opacity",
      isMajor ? 0.9 : 0.75
    );
  }
}
    // LABELS
    if (layer.type === "symbol") {
      try {
        map.setPaintProperty(
          layer.id,
          "text-color",
          "#78949B"
        );

        map.setPaintProperty(
          layer.id,
          "text-halo-color",
          "#0D1519"
        );

        map.setPaintProperty(
          layer.id,
          "text-halo-width",
          1.2
        );
      } catch {
        // Ignore layers that do not support text styling.
      }
    }
  });
});


    mapRef.current = map;

    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        showZoom: true,
        visualizePitch: true,
      }),
      "top-right"
    );

    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
      }),
      "bottom-right"
    );

    map.on("load", () => {
      setMapReady(true);
    });

    map.on("error", (event) => {
      console.warn("MapLibre event:", event.error);
    });

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];

      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Add incident and camera markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    incidents.forEach((incident) => {
      const element = document.createElement("button");

      element.className = `aeon-map-marker incident-marker ${incident.severity.toLowerCase()} ${
        selectedIncident.id === incident.id ? "incident-marker-selected" : ""
      }`;
      element.setAttribute("aria-label", `View ${incident.type}`);

      element.innerHTML = `
        <span class="marker-pulse"></span>
        <span class="marker-core"></span>
      `;

      element.addEventListener("click", () => {
        setSelectedIncident(incident);
        setSelectedCamera(null);

        map.flyTo({
          center: incident.coordinates,
          zoom: 16,
          pitch: 52,
          bearing: -15,
          duration: 1600,
          essential: true,
        });
      });

      const marker = new maplibregl.Marker({
        element,
        anchor: "center",
      })
        .setLngLat(incident.coordinates)
        .addTo(map);

      markersRef.current.push(marker);
    });

    if (showCameras) {
      cameras.forEach((camera) => {
        const element = document.createElement("button");
        const isNearby = nearbyCameraIds.has(camera.id);
        const isStandby = camera.status === "STANDBY";

        element.className = [
          "aeon-map-marker",
          "camera-marker",
          isNearby ? "camera-marker-nearby" : "camera-marker-dimmed",
          isStandby ? "camera-marker-standby" : "camera-marker-online",
        ].join(" ");
        element.setAttribute("aria-label", `${camera.name}, ${camera.status}${
          isNearby ? ", within 1 kilometre of selected incident" : ""
        }`);
        element.setAttribute("data-camera-id", camera.id);
        element.setAttribute("data-status", camera.status);

        element.innerHTML = `
          <span class="camera-marker-core">
            <span></span>
          </span>
        `;

        element.addEventListener("click", () => {
          setSelectedCamera(camera.id);

          map.flyTo({
            center: camera.coordinates,
            zoom: 15.5,
            pitch: 48,
            duration: 1200,
            essential: true,
          });
        });

        const marker = new maplibregl.Marker({
          element,
          anchor: "center",
        })
          .setLngLat(camera.coordinates)
          .addTo(map);

        markersRef.current.push(marker);
      });
    }

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [mapReady, showCameras, selectedIncident, nearbyCameraIds]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      const matchesFilter =
        activeFilter === "ALL" || incident.status === activeFilter;

      const query = search.toLowerCase();

      const matchesSearch =
        incident.id.toLowerCase().includes(query) ||
        incident.type.toLowerCase().includes(query) ||
        incident.location.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, search]);

  const focusIncident = (incident: Incident) => {
    setSelectedIncident(incident);
    setSelectedCamera(null);

    mapRef.current?.flyTo({
      center: incident.coordinates,
      zoom: 15.5,
      pitch: 48,
      bearing: -15,
      duration: 1400,
      essential: true,
    });
  };

  const resetMap = () => {
    setSelectedCamera(null);

    mapRef.current?.flyTo({
      center: [77.5946, 12.9716],
      zoom: 11.7,
      pitch: 38,
      bearing: -15,
      duration: 1500,
      essential: true,
    });
  };

  const focusCamera = (camera: (typeof cameras)[number]) => {
    setSelectedCamera(camera.id);

    mapRef.current?.flyTo({
      center: camera.coordinates,
      zoom: 15.5,
      pitch: 48,
      duration: 1200,
      essential: true,
    });
  };

  return (
    <main className="command-shell">
      {/* SIDEBAR */}
      <aside className={`command-sidebar ${sidebarOpen ? "" : "sidebar-hidden"}`}>
        <div className="sidebar-brand">
          <div className="brand-symbol">
            <Crosshair size={22} strokeWidth={1.7} />
          </div>

         <div>
  <div className="brand-name">
    AEON<span>.</span>
  </div>
  <div className="brand-subtitle">
    URBAN INTELLIGENCE
  </div>
</div>

          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(false)}
            aria-label="Collapse sidebar"
          >
            <Menu size={17} />
          </button>
        </div>

        <div className="sidebar-section-label">OPERATIONS</div>

        <nav className="sidebar-nav">
          <a href="/command" className="nav-item active">
            <Activity size={17} />
            <span>Command Centre</span>
            <span className="nav-active-indicator" />
          </a>

          <a href="/vision" className="nav-item">
            <Eye size={17} />
            <span>Vision Network</span>
          </a>

          <a href="/incidents" className="nav-item">
            <AlertTriangle size={17} />
            <span>Incident Registry</span>
            <span className="nav-count">04</span>
          </a>

          <a href="/map" className="nav-item">
            <MapPin size={17} />
            <span>City Intelligence Map</span>
          </a>

          <a href="/analytics" className="nav-item">
            <Layers3 size={17} />
            <span>Urban Insights</span>
          </a>

          <a href="/settings" className="nav-item">
            <Settings2 size={17} />
            <span>System Settings</span>
          </a>
        </nav>

        <div className="sidebar-section-label network-label">
          NETWORK
        </div>

        <div className="network-status-card">
          <div className="network-status-heading">
            <span className="online-dot" />
            <span>NETWORK OPERATIONAL</span>
          </div>

          <div className="network-status-value">05</div>
          <div className="network-status-caption">Registered demo cameras</div>

          <div className="network-progress">
            <span />
          </div>

          <div className="network-status-footer">
            <span>4 online</span>
            <span>1 standby</span>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="operator-avatar">OP</div>

          <div className="operator-info">
            <strong>Control Operator</strong>
            <span>COMMAND ACCESS</span>
          </div>

          <Settings2 size={17} className="operator-settings" />
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="command-main">
        {/* TOP BAR */}
        <header className="command-topbar">
          <div className="topbar-left">
            {!sidebarOpen && (
              <button
                className="icon-button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
              >
                <Menu size={18} />
              </button>
            )}

            <div className="breadcrumb">
              <span>AEON</span>
              <ChevronRight size={13} />
              <strong>COMMAND CENTRE</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="topbar-network">
              <span className="online-dot" />
              <span>SYSTEM ONLINE</span>
            </div>

            <div className="topbar-clock">
              <Clock3 size={14} />
              <span>{clock}</span>
              <span className="clock-zone">IST</span>
            </div>

            <button
              className="icon-button notification-button"
              onClick={() => setNotificationOpen(!notificationOpen)}
              aria-label="Notifications"
            >
              <Bell size={17} />
              <span />
            </button>

            <div className="topbar-location">
              <MapPin size={14} />
              BENGALURU, IN
            </div>
          </div>
        </header>

        {/* PAGE HEADING */}
        <div className="command-heading">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-line" />
              LIVE OPERATIONS / BENGALURU
            </div>

            <h1>
              Command <span>Centre.</span>
            </h1>

            <p>
              A unified view of urban incidents, vision systems and emergency
              intelligence.
            </p>
          </div>

          <div className="heading-right">
            <div className="live-indicator">
              <span className="live-pulse" />
              LIVE MONITORING
            </div>

            <button className="export-button" onClick={resetMap}>
              <Crosshair size={15} />
              RECENTER MAP
            </button>
          </div>
        </div>

        {/* METRICS */}
        <div className="metrics-grid">
          <MetricCard
            label="TOTAL INCIDENTS"
            value="04"
            change="DEMO DATA"
            icon={<Activity size={17} />}
            trend="neutral"
          />

          <MetricCard
            label="ACTIVE INCIDENTS"
            value="02"
            change="REQUIRES REVIEW"
            icon={<Siren size={17} />}
            trend="danger"
          />

          <MetricCard
            label="CAMERAS ONLINE"
            value="04/05"
            change="80% AVAILABILITY"
            icon={<Camera size={17} />}
            trend="positive"
          />

          <MetricCard
            label="AI DETECTION ENGINE"
            value="98.2%"
            change="DEMO PERFORMANCE"
            icon={<Zap size={17} />}
            trend="positive"
          />
        </div>

        {/* WORKSPACE */}
        <div className="command-workspace">
          {/* MAP */}
          <section className="map-panel">
            <div className="panel-header">
              <div className="panel-title">
                <div className="panel-icon">
                  <Crosshair size={17} />
                </div>

                <div>
                  <h2>City Operations Map</h2>
                  <span>GEOSPATIAL INCIDENT INTELLIGENCE</span>
                </div>
              </div>

              <div className="map-header-actions">
                <button
                  className={`map-action ${showCameras ? "map-action-active" : ""}`}
                  onClick={() => setShowCameras(!showCameras)}
                >
                  <Camera size={14} />
                  CAMERAS
                </button>

                <button className="map-action" onClick={resetMap}>
                  <LocateFixed size={14} />
                  RESET
                </button>

                <button
                  className="map-action"
                  onClick={() => {
                    mapRef.current?.easeTo({
                      pitch: 0,
                      bearing: 0,
                      duration: 900,
                    });
                  }}
                  title="Flatten map"
                >
                  <Maximize2 size={14} />
                </button>
              </div>
            </div>

            <div className="map-stage">
              <div ref={mapContainer} className="map-canvas" />

              {!mapReady && (
                <div className="map-loading">
                  <div className="loading-ring" />
                  <span>INITIALISING CITY MAP</span>
                </div>
              )}

              <div className="map-coordinate">
                <span>LAT 12.9716° N</span>
                <span>LNG 77.5946° E</span>
              </div>

              <div className="map-live-label">
                <span className="live-pulse" />
                CITY MONITORING ACTIVE
              </div>

              <div className="map-legend">
                <div className="legend-title">MAP LEGEND</div>

                <div>
                  <span className="legend-dot red" />
                  Critical incident
                </div>

                <div>
                  <span className="legend-dot orange" />
                  High priority
                </div>

                <div>
                  <span className="legend-dot cyan" />
                  Camera network
                </div>
              </div>

              {selectedCamera && (
                <div className="map-selection-card">
                  <button
                    className="selection-close"
                    onClick={() => setSelectedCamera(null)}
                  >
                    <X size={14} />
                  </button>

                  <span className="selection-label">SELECTED CAMERA</span>

                  <strong>
                    {cameras.find((camera) => camera.id === selectedCamera)?.name}
                  </strong>

                  <span>{selectedCamera}</span>
                </div>
              )}
            </div>

            <div className="map-footer">
              <div>
                <span className="map-footer-dot" />
                MAP ENGINE OPERATIONAL
              </div>

              <span>OPENFREEMAP / MAPLIBRE</span>

              <span>DEMONSTRATION ENVIRONMENT</span>
            </div>
          </section>

          {/* INCIDENT FEED */}
          <section className="incident-panel">
            <div className="panel-header incident-header">
              <div className="panel-title">
                <div className="panel-icon alert-panel-icon">
                  <Siren size={17} />
                </div>

                <div>
                  <h2>Incident Feed</h2>
                  <span>DETECTION EVENTS</span>
                </div>
              </div>

              <span className="incident-total">04 EVENTS</span>
            </div>

            <div className="incident-search">
              <Search size={15} />
              <input
                type="text"
                placeholder="Search incidents..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            </div>

            <div className="incident-filters">
              {filters.map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={activeFilter === filter ? "filter-active" : ""}
                >
                  {filter}
                </button>
              ))}
            </div>

            <div className="incident-list">
              {filteredIncidents.length === 0 ? (
                <div className="empty-incidents">
                  <Search size={22} />
                  <span>No matching incidents</span>
                </div>
              ) : (
                filteredIncidents.map((incident) => (
                  <button
                    key={incident.id}
                    className={`incident-item ${
                      selectedIncident.id === incident.id
                        ? "incident-selected"
                        : ""
                    }`}
                    onClick={() => focusIncident(incident)}
                  >
                    <div className="incident-item-top">
                      <div
                        className={`incident-severity ${incident.severity.toLowerCase()}`}
                      />

                      <span className="incident-id">{incident.id}</span>

                      <span
                        className={`incident-status ${incident.status.toLowerCase()}`}
                      >
                        {incident.status}
                      </span>
                    </div>

                    <h3>{incident.type}</h3>

                    <div className="incident-location">
                      <MapPin size={12} />
                      {incident.location}
                    </div>

                    <div className="incident-item-bottom">
                      <span>
                        <Clock3 size={11} />
                        {incident.time}
                      </span>

                      <span className="incident-confidence">
                        {incident.confidence}% CONFIDENCE
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>

            <a href="/incidents" className="view-all-incidents">
              VIEW INCIDENT REGISTRY
              <ArrowUpRight size={15} />
            </a>
          </section>
        </div>

        {/* BOTTOM SECTION */}
        <div className="bottom-grid">
          {/* SELECTED INCIDENT */}
          <section className="detail-panel">
            <div className="bottom-panel-heading">
              <div>
                <span className="section-kicker">SELECTED EVENT</span>
                <h2>Incident Overview</h2>
              </div>

              <span className="detail-reference">
                {selectedIncident.id}
              </span>
            </div>

            <div className="selected-incident-content">
              <div className="selected-incident-icon">
                <AlertTriangle size={22} />
              </div>

              <div className="selected-incident-main">
                <div className="selected-incident-heading">
                  <h3>{selectedIncident.type}</h3>

                  <span
                    className={`incident-status ${selectedIncident.status.toLowerCase()}`}
                  >
                    {selectedIncident.status}
                  </span>
                </div>

                <p>{selectedIncident.description}</p>

                <div className="selected-incident-meta">
                  <span>
                    <MapPin size={13} />
                    {selectedIncident.location}
                  </span>

                  <span>
                    <Clock3 size={13} />
                    {selectedIncident.time}
                  </span>
                </div>
              </div>

              <div className="confidence-box">
                <span>AI CONFIDENCE</span>
                <strong>{selectedIncident.confidence}%</strong>
                <div className="confidence-track">
                  <span
                    style={{
                      width: `${selectedIncident.confidence}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="incident-disclaimer">
              <Shield size={14} />
              AI-generated detection. Operator verification is required before
              external emergency notifications.
            </div>
          </section>

          {/* CAMERA NETWORK */}
          <section className="camera-panel">
            <div className="bottom-panel-heading">
              <div>
                <span className="section-kicker">VISION INFRASTRUCTURE</span>
                <h2>Camera Network</h2>
              </div>

              <span className="camera-count">
                {nearbyCameras.length.toString().padStart(2, "0")} NEARBY / 1 KM
              </span>
            </div>

            <div className="camera-association-note">
              <span className="camera-association-pulse" />
              PROXIMITY MATCH FOR {selectedIncident.id}
            </div>

            <div className="camera-list">
              {cameras.map((camera) => {
                const distanceMeters = getDistanceMeters(
                  selectedIncident.coordinates,
                  camera.coordinates
                );
                const isNearby =
                  distanceMeters <= CAMERA_ASSOCIATION_RADIUS_METERS;

                return (
                  <button
                    key={camera.id}
                    className={`camera-row ${
                      selectedCamera === camera.id ? "camera-row-selected" : ""
                    } ${isNearby ? "camera-row-nearby" : "camera-row-unrelated"}`}
                    onClick={() => focusCamera(camera)}
                  >
                    <div className="camera-row-icon">
                      <Camera size={16} />
                    </div>

                    <div className="camera-row-info">
                      <strong>{camera.name}</strong>
                      <span>
                        {camera.id} / {camera.location}
                      </span>
                    </div>

                    <div className="camera-row-state">
                      {isNearby && (
                        <span className="camera-nearby-badge">
                          {camera.status === "STANDBY" ? "NEARBY · STANDBY" : "NEARBY"}
                        </span>
                      )}
                      <span
                        className={`camera-status ${
                          camera.status === "ONLINE" ? "camera-online" : ""
                        }`}
                      >
                        <span />
                        {camera.status}
                      </span>
                      <span className="camera-distance">
                        {distanceMeters < 1000
                          ? `${Math.round(distanceMeters)} M`
                          : `${(distanceMeters / 1000).toFixed(1)} KM`}
                      </span>
                    </div>

                    <ChevronRight size={14} className="camera-chevron" />
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* FOOTER */}
        <footer className="command-footer">
          <div>
            <span className="footer-crosshair">
              <Crosshair size={14} />
            </span>
            AEON <span className="footer-version">V 1.0.0 / PROTOTYPE</span>
          </div>

          <div className="footer-system">
            <span />
            ALL SYSTEMS NOMINAL
          </div>

          <span className="footer-message">
            SEE. DETECT. RESPOND.
          </span>
        </footer>
      </section>

      {/* NOTIFICATION POPOVER */}
      {notificationOpen && (
        <div className="notification-popover" style={{ maxHeight: "420px", overflowY: "auto" }}>
          <div className="notification-popover-heading">
            <strong>Notifications</strong>

            <button
              onClick={() => setNotificationOpen(false)}
              aria-label="Close notifications"
            >
              <X size={16} />
            </button>
          </div>

          
          {liveNotifications.length > 0 ? (
            liveNotifications.map((item) => (
              <div className="notification-entry" key={item.id}>
                <span className="notification-entry-icon">
                  <AlertTriangle size={16} />
                </span>
                <div>
                  <strong>{item.channel} ? {item.incident_id}</strong>
                  <p>{item.note}</p>
                  <p>{new Date(item.createdAt).toLocaleTimeString()}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="notification-entry">
              <span className="notification-entry-icon">
                <AlertTriangle size={16} />
              </span>
              <div>
                <strong>No alerts dispatched yet</strong>
                <p>Dispatch an emergency alert from Vision or Incident Registry to log it here.</p>
              </div>
            </div>
          )}


          <div className="notification-demo-note">
            Demonstration notifications. No external emergency services are
            connected.
          </div>
        </div>
               )}

          {activeCamera && (
            <div
              className="camera-intel-backdrop"
              role="presentation"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setSelectedCamera(null);
              }}
            >
              <section
                className="camera-intel-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="camera-intel-title"
              >
                <header className="camera-intel-header">
                  <div className="camera-intel-heading">
                    <div className="camera-intel-heading-icon">
                      <Camera size={19} />
                    </div>
                    <div>
                      <span className="camera-intel-kicker">VISION NETWORK / DEVICE INSPECTOR</span>
                      <h2 id="camera-intel-title">{activeCamera.name}</h2>
                      <span className="camera-intel-id">{activeCamera.id} · {activeCamera.location}</span>
                    </div>
                  </div>
                  <div className="camera-intel-header-actions">
                    <span className={`camera-intel-status ${activeCamera.status === "ONLINE" ? "is-online" : "is-standby"}`}>
                      <span />
                      {activeCamera.status}
                    </span>
                    <button
                      className="camera-intel-close"
                      onClick={() => setSelectedCamera(null)}
                      aria-label="Close camera inspector"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </header>

                <div className="camera-intel-body">
                  <div className="camera-intel-main">
                    <div className="camera-feed-frame">
                      <div className="camera-feed-topline">
                        <span><span className="feed-record-dot" /> {activeCamera.status === "ONLINE" ? "PREVIEW ACTIVE" : "SIGNAL UNAVAILABLE"}</span>
                        <span>{activeCamera.id} / CH-01</span>
                      </div>

                      {activeCamera.status === "ONLINE" ? (
                        <div className="camera-scene" aria-label="Simulated CCTV street scene">
                          <div className="scene-skyline">
                            <i /><i /><i /><i /><i /><i /><i />
                          </div>
                          <div className="scene-horizon" />
                          <div className="scene-road">
                            <span className="scene-lane-mark lane-one" />
                            <span className="scene-lane-mark lane-two" />
                            <span className="scene-car scene-car-one" />
                            <span className="scene-car scene-car-two" />
                            <span className="scene-bike" />
                          </div>
                          <div className="scene-detection-box detection-one"><span>VEHICLE 0.94</span></div>
                          <div className="scene-detection-box detection-two"><span>TRACK 02</span></div>
                          <div className="scene-crosshair"><span /><i /></div>
                          <div className="scene-scanline" />
                          <div className="camera-feed-vignette" />
                          <div className="camera-feed-overlay">
                            <span>AEON / SIMULATED OPTICAL FEED</span>
                            <span>{activeCamera.coordinates[1].toFixed(4)} N · {activeCamera.coordinates[0].toFixed(4)} E</span>
                          </div>
                        </div>
                      ) : (
                        <div className="camera-feed-offline">
                          <div className="offline-camera-icon"><Camera size={30} /></div>
                          <strong>CAMERA ON STANDBY</strong>
                          <span>This demo device is registered but is not currently streaming.</span>
                          <small>NO VIDEO SIGNAL · WAITING FOR ACTIVATION</small>
                        </div>
                      )}

                      <div className="camera-feed-footer">
                        <span><Clock3 size={12} /> {clock} IST</span>
                        <span>{activeCamera.status === "ONLINE" ? "SIMULATED FEED · NOT A LIVE CCTV STREAM" : "STREAM INACTIVE"}</span>
                      </div>
                    </div>

                    <div className="camera-intel-disclaimer">
                      <Shield size={14} />
                      Visual preview is synthetic demonstration content. No municipal CCTV feed is connected.
                    </div>

                    <div className="camera-nearby-incidents">
                      <div className="camera-section-heading">
                        <div>
                          <span className="section-kicker">LOCAL EVENT CORRELATION</span>
                          <h3>Incidents near this camera</h3>
                        </div>
                        <span className="camera-nearby-count">{cameraIncidents.length.toString().padStart(2, "0")} WITHIN 1 KM</span>
                      </div>

                      {cameraIncidents.length ? (
                        <div className="camera-related-list">
                          {cameraIncidents.map((incident) => (
                            <button
                              className="camera-related-item"
                              key={incident.id}
                              onClick={() => {
                                setSelectedIncident(incident);
                                setSelectedCamera(null);
                                mapRef.current?.flyTo({
                                  center: incident.coordinates,
                                  zoom: 16,
                                  pitch: 52,
                                  bearing: -15,
                                  duration: 1400,
                                  essential: true,
                                });
                              }}
                            >
                              <span className={`related-severity ${incident.severity.toLowerCase()}`} />
                              <span className="related-incident-copy">
                                <strong>{incident.type}</strong>
                                <small>{incident.id} · {incident.location}</small>
                              </span>
                              <span className="related-distance">{Math.round(incident.distanceMeters)} M</span>
                              <ChevronRight size={14} />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="camera-no-incidents">No registered demo incidents within 1 km of this camera.</div>
                      )}
                    </div>
                  </div>

                  <aside className="camera-intel-sidebar">
                    <div className="camera-device-card">
                      <span className="camera-side-label">DEVICE CONDITION</span>
                      <div className="camera-device-state">
                        <span className={`device-state-icon ${activeCamera.status === "ONLINE" ? "healthy" : "standby"}`}>
                          {activeCamera.status === "ONLINE" ? <CheckCircle2 size={18} /> : <Radio size={18} />}
                        </span>
                        <div>
                          <strong>{activeCamera.status === "ONLINE" ? "Operational" : "Standby mode"}</strong>
                          <small>{activeCamera.status === "ONLINE" ? "Demo connection established" : "Stream is not active"}</small>
                        </div>
                      </div>
                      <div className="device-health-row">
                        <span>Connection health</span>
                        <strong>{activeCamera.status === "ONLINE" ? "98%" : "—"}</strong>
                      </div>
                      <div className="device-health-track">
                        <span style={{ width: activeCamera.status === "ONLINE" ? "98%" : "0%" }} />
                      </div>
                      <div className="device-spec-grid">
                        <div><span>DEVICE ID</span><strong>{activeCamera.id}</strong></div>
                        <div><span>CHANNEL</span><strong>CH-01</strong></div>
                        <div><span>LOCATION</span><strong>{activeCamera.location}</strong></div>
                        <div><span>COORDINATES</span><strong>{activeCamera.coordinates[1].toFixed(4)}, {activeCamera.coordinates[0].toFixed(4)}</strong></div>
                      </div>
                    </div>

                    <div className="camera-coverage-card">
                      <span className="camera-side-label">SPATIAL CONTEXT</span>
                      <div className="coverage-radar">
                        <span className="coverage-ring ring-outer" />
                        <span className="coverage-ring ring-middle" />
                        <span className="coverage-ring ring-inner" />
                        <span className="coverage-center"><Camera size={16} /></span>
                        <span className="coverage-sweep" />
                      </div>
                      <div className="coverage-caption">
                        <strong>{cameraIncidents.length} nearby event{cameraIncidents.length === 1 ? "" : "s"}</strong>
                        <span>Coordinate proximity only · not verified camera coverage</span>
                      </div>
                    </div>

                    <button
                      className="camera-focus-map"
                      onClick={() => {
                        mapRef.current?.flyTo({
                          center: activeCamera.coordinates,
                          zoom: 16,
                          pitch: 52,
                          bearing: -15,
                          duration: 1400,
                          essential: true,
                        });
                        setSelectedCamera(null);
                      }}
                    >
                      <Crosshair size={15} />
                      FOCUS ON CITY MAP
                    </button>
                  </aside>
                </div>
              </section>
            </div>
          )}

          <style jsx global>{styles}</style>
        </main>
      );
    }

function MetricCard({
  label,
  value,
  change,
  icon,
  trend,
}: {
  label: string;
  value: string;
  change: string;
  icon: React.ReactNode;
  trend: "positive" | "danger" | "neutral";
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <div className="metric-icon">{icon}</div>
      </div>

      <div className="metric-value">{value}</div>

      <div className={`metric-change ${trend}`}>
        {trend === "danger" ? (
          <ArrowUpRight size={13} />
        ) : trend === "positive" ? (
          <CheckCircle2 size={13} />
        ) : (
          <ArrowDownRight size={13} />
        )}

        {change}
      </div>
    </div>
  );
}

/* =========================================================
   AEON COMMAND CENTRE STYLES
========================================================= */

const styles = `
.command-shell {
  --aeon-cyan: #75e8e1;
  --aeon-bg: #080d10;
  --aeon-panel: #0d1519;
  --aeon-panel-2: #101b20;
  --aeon-border: rgba(157, 192, 195, 0.12);
  --aeon-muted: #71868b;
  --aeon-text: #e5eeee;
  --aeon-red: #ff5e64;
  min-height: 100vh;
  display: flex;
  color: var(--aeon-text);
  background: var(--aeon-bg);
  font-family: var(--sans);
  position: relative;
  overflow: hidden;
}

.command-shell * {
  box-sizing: border-box;
}

.command-shell button,
.command-shell a {
  font: inherit;
}

.command-shell button {
  color: inherit;
  cursor: pointer;
}

.command-sidebar {
  width: 238px;
  flex-shrink: 0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #0a1115;
  border-right: 1px solid var(--aeon-border);
  padding: 25px 17px 16px;
  transition: width 0.3s ease, transform 0.3s ease;
  z-index: 10;
}

.command-sidebar.sidebar-hidden {
  display: none;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 4px 35px;
}

.brand-symbol {
  width: 39px;
  height: 39px;
  border: 1px solid rgba(117, 232, 225, 0.45);
  color: var(--aeon-cyan);
  display: grid;
  place-items: center;
  position: relative;
}

.brand-symbol::after {
  content: "";
  position: absolute;
  inset: 5px;
  border: 1px solid rgba(117, 232, 225, 0.18);
}

.brand-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.brand-copy > span {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: 5px;
}

.brand-copy small {
  font-size: 8px;
  color: var(--aeon-muted);
  letter-spacing: 1.5px;
}

.sidebar-toggle {
  margin-left: auto;
  background: transparent;
  border: 0;
  color: var(--aeon-muted);
  padding: 5px;
}

.sidebar-section-label {
  font-size: 9px;
  letter-spacing: 2px;
  font-weight: 700;
  color: #60777c;
  padding: 0 9px;
  margin-bottom: 12px;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  padding: 12px 11px;
  font-size: 11px;
  color: #8ba0a4;
  transition: 0.2s ease;
  border: 1px solid transparent;
}

.nav-item:hover {
  color: var(--aeon-cyan);
  background: rgba(117, 232, 225, 0.045);
}

.nav-item.active {
  color: var(--aeon-cyan);
  background: rgba(117, 232, 225, 0.075);
  border-color: rgba(117, 232, 225, 0.13);
}

.nav-active-indicator {
  position: absolute;
  right: -1px;
  top: 10px;
  bottom: 10px;
  width: 2px;
  background: var(--aeon-cyan);
  box-shadow: 0 0 10px var(--aeon-cyan);
}

.nav-count {
  margin-left: auto;
  color: var(--aeon-red);
  font-size: 10px;
}

.network-label {
  margin-top: 40px;
}

.network-status-card {
  border: 1px solid var(--aeon-border);
  background: rgba(117, 232, 225, 0.025);
  padding: 15px;
}

.network-status-heading {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 8px;
  letter-spacing: 1px;
  color: #a8c2c1;
}

.online-dot,
.map-footer-dot,
.footer-system > span {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--aeon-cyan);
  box-shadow: 0 0 10px rgba(117, 232, 225, 0.65);
}

.network-status-value {
  font-size: 34px;
  font-weight: 700;
  margin-top: 18px;
  letter-spacing: -2px;
}

.network-status-caption {
  color: var(--aeon-muted);
  font-size: 10px;
  margin-top: 2px;
}

.network-progress {
  height: 3px;
  background: #1b2a2e;
  margin-top: 17px;
}

.network-progress span {
  display: block;
  width: 80%;
  height: 100%;
  background: var(--aeon-cyan);
  box-shadow: 0 0 8px rgba(117, 232, 225, 0.5);
}

.network-status-footer {
  display: flex;
  justify-content: space-between;
  color: var(--aeon-muted);
  font-size: 9px;
  margin-top: 9px;
}

.sidebar-bottom {
  margin-top: auto;
  padding: 16px 3px 0;
  border-top: 1px solid var(--aeon-border);
  display: flex;
  align-items: center;
  gap: 10px;
}

.operator-avatar {
  width: 33px;
  height: 33px;
  display: grid;
  place-items: center;
  background: rgba(117, 232, 225, 0.1);
  border: 1px solid rgba(117, 232, 225, 0.2);
  color: var(--aeon-cyan);
  font-size: 10px;
}

.operator-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.operator-info strong {
  font-size: 10px;
}

.operator-info span {
  font-size: 8px;
  letter-spacing: 1px;
  color: var(--aeon-muted);
}

.operator-settings {
  margin-left: auto;
  color: var(--aeon-muted);
}

.command-main {
  min-width: 0;
  flex: 1;
  padding: 0 30px;
  position: relative;
}

.command-topbar {
  height: 65px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--aeon-border);
}

.topbar-left,
.topbar-right,
.breadcrumb {
  display: flex;
  align-items: center;
}

.breadcrumb {
  gap: 10px;
  font-size: 9px;
  letter-spacing: 1.2px;
  color: var(--aeon-muted);
}

.breadcrumb strong {
  color: #d8e7e7;
  font-weight: 600;
}

.topbar-right {
  gap: 22px;
}

.topbar-network,
.topbar-clock,
.topbar-location {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 9px;
  letter-spacing: 0.8px;
  color: #a4b7b9;
}

.topbar-clock {
  color: #d2e4e4;
  font-size: 11px;
}

.clock-zone {
  color: var(--aeon-muted);
  font-size: 8px;
}

.topbar-location {
  color: var(--aeon-cyan);
}

.icon-button {
  position: relative;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 1px solid var(--aeon-border);
  background: transparent;
  color: #a4b7b9;
}

.notification-button > span {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--aeon-red);
}

.command-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: 28px 0 24px;
}

.eyebrow,
.section-kicker {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 9px;
  letter-spacing: 2px;
  color: var(--aeon-cyan);
  font-weight: 700;
}

.eyebrow-line {
  height: 1px;
  width: 21px;
  background: var(--aeon-cyan);
}

.command-heading h1 {
  margin: 12px 0 7px;
  font-size: clamp(29px, 3vw, 43px);
  font-weight: 700;
  letter-spacing: -2px;
}

.command-heading h1 span {
  color: var(--aeon-cyan);
}

.command-heading p {
  color: var(--aeon-muted);
  font-size: 11px;
  margin: 0;
}

.heading-right {
  display: flex;
  align-items: center;
  gap: 15px;
}

.live-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #a9c4c1;
  font-size: 9px;
  letter-spacing: 1px;
}

.live-pulse {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--aeon-red);
  box-shadow: 0 0 0 4px rgba(255, 94, 100, 0.1), 0 0 12px var(--aeon-red);
  animation: aeonPulse 2s infinite;
}

.export-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 13px;
  background: rgba(117, 232, 225, 0.08);
  border: 1px solid rgba(117, 232, 225, 0.2);
  color: var(--aeon-cyan);
  font-size: 9px;
  letter-spacing: 0.8px;
  transition: 0.2s;
}

.export-button:hover {
  background: rgba(117, 232, 225, 0.15);
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 17px;
}

.metric-card {
  min-width: 0;
  background: var(--aeon-panel);
  border: 1px solid var(--aeon-border);
  padding: 15px 16px;
  transition: border-color 0.2s, transform 0.2s;
}

.metric-card:hover {
  border-color: rgba(117, 232, 225, 0.35);
  transform: translateY(-2px);
}

.metric-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.metric-top > span {
  font-size: 8px;
  color: var(--aeon-muted);
  letter-spacing: 1.2px;
}

.metric-icon {
  color: var(--aeon-cyan);
}

.metric-value {
  font-size: 29px;
  letter-spacing: -1px;
  font-weight: 700;
  margin-top: 13px;
}

.metric-change {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 8px;
  letter-spacing: 0.8px;
  margin-top: 5px;
}

.metric-change.positive {
  color: var(--aeon-cyan);
}

.metric-change.danger {
  color: var(--aeon-red);
}

.metric-change.neutral {
  color: var(--aeon-muted);
}

.command-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.8fr) minmax(280px, 0.9fr);
  gap: 15px;
}

.map-panel,
.incident-panel,
.detail-panel,
.camera-panel {
  min-width: 0;
  background: var(--aeon-panel);
  border: 1px solid var(--aeon-border);
}

.panel-header {
  height: 67px;
  padding: 0 17px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--aeon-border);
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 11px;
}

.panel-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  color: var(--aeon-cyan);
  background: rgba(117, 232, 225, 0.08);
  border: 1px solid rgba(117, 232, 225, 0.15);
}

.panel-title h2 {
  margin: 0;
  font-size: 12px;
  font-weight: 600;
}

.panel-title > div:last-child > span {
  display: block;
  margin-top: 5px;
  font-size: 8px;
  letter-spacing: 1px;
  color: var(--aeon-muted);
}

.map-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.map-action {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 8px;
  font-size: 8px;
  letter-spacing: 0.7px;
  color: #849a9d;
  background: transparent;
  border: 1px solid var(--aeon-border);
  transition: 0.2s;
}

.map-action:hover,
.map-action-active {
  color: var(--aeon-cyan);
  border-color: rgba(117, 232, 225, 0.35);
  background: rgba(117, 232, 225, 0.06);
}

.map-stage {
  height: 425px;
  position: relative;
  background: #111d20;
  overflow: hidden;
}

.map-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.map-loading {
  position: absolute;
  inset: 0;
  z-index: 3;
  background: #0c1519;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: var(--aeon-cyan);
  font-size: 9px;
  letter-spacing: 2px;
}

.loading-ring {
  width: 31px;
  height: 31px;
  border: 2px solid rgba(117, 232, 225, 0.15);
  border-top-color: var(--aeon-cyan);
  border-radius: 50%;
  animation: aeonSpin 1s linear infinite;
}

.map-coordinate,
.map-live-label {
  position: absolute;
  z-index: 2;
  pointer-events: none;
  background: rgba(8, 15, 18, 0.85);
  border: 1px solid rgba(117, 232, 225, 0.16);
  backdrop-filter: blur(8px);
}

.map-coordinate {
  bottom: 13px;
  left: 13px;
  display: flex;
  gap: 13px;
  padding: 8px 10px;
  color: #a4bfc0;
  font-size: 8px;
  letter-spacing: 0.7px;
}

.map-live-label {
  top: 13px;
  left: 13px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 11px;
  font-size: 8px;
  letter-spacing: 1px;
  color: #d7e9e6;
}

.map-live-label .live-pulse {
  width: 6px;
  height: 6px;
  background: var(--aeon-cyan);
  box-shadow: 0 0 8px var(--aeon-cyan);
}

.map-legend {
  position: absolute;
  z-index: 2;
  bottom: 13px;
  right: 13px;
  background: rgba(8, 15, 18, 0.9);
  border: 1px solid rgba(117, 232, 225, 0.15);
  backdrop-filter: blur(8px);
  padding: 11px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 8px;
  color: #b2c4c5;
}

.legend-title {
  color: var(--aeon-muted);
  font-size: 8px;
  letter-spacing: 1px;
  margin-bottom: 2px;
}

.map-legend > div:not(.legend-title) {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legend-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.legend-dot.red {
  background: var(--aeon-red);
  box-shadow: 0 0 7px var(--aeon-red);
}

.legend-dot.orange {
  background: #ffad60;
  box-shadow: 0 0 7px #ffad60;
}

.legend-dot.cyan {
  background: var(--aeon-cyan);
  box-shadow: 0 0 7px var(--aeon-cyan);
}

.map-selection-card {
  position: absolute;
  z-index: 4;
  top: 58px;
  right: 13px;
  width: 185px;
  padding: 13px;
  background: rgba(8, 15, 18, 0.94);
  border: 1px solid rgba(117, 232, 225, 0.3);
  display: flex;
  flex-direction: column;
  gap: 6px;
  backdrop-filter: blur(10px);
}

.selection-label {
  font-size: 8px;
  letter-spacing: 1px;
  color: var(--aeon-cyan);
}

.map-selection-card strong {
  font-size: 11px;
}

.map-selection-card > span:last-child {
  color: var(--aeon-muted);
  font-size: 9px;
}

.selection-close {
  position: absolute;
  right: 8px;
  top: 8px;
  border: 0;
  background: transparent;
  color: var(--aeon-muted);
}

.map-footer {
  min-height: 36px;
  padding: 0 13px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  color: var(--aeon-muted);
  font-size: 8px;
  letter-spacing: 0.7px;
}

.map-footer > div {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #a6bcbc;
}

.map-footer-dot {
  width: 5px;
  height: 5px;
}

.incident-panel {
  display: flex;
  flex-direction: column;
  min-height: 500px;
}

.alert-panel-icon {
  color: var(--aeon-red);
  background: rgba(255, 94, 100, 0.08);
  border-color: rgba(255, 94, 100, 0.15);
}

.incident-total {
  font-size: 8px;
  letter-spacing: 1px;
  color: var(--aeon-red);
}

.incident-search {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 35px;
  margin: 13px 13px 10px;
  padding: 0 10px;
  border: 1px solid var(--aeon-border);
  color: var(--aeon-muted);
  background: #0a1115;
}

.incident-search input {
  width: 100%;
  min-width: 0;
  background: transparent;
  border: 0;
  outline: none;
  color: var(--aeon-text);
  font-size: 10px;
}

.incident-search input::placeholder {
  color: #5f7479;
}

.incident-search button {
  background: transparent;
  border: 0;
  color: var(--aeon-muted);
  padding: 3px;
}

.incident-filters {
  display: flex;
  gap: 5px;
  padding: 0 13px 12px;
  border-bottom: 1px solid var(--aeon-border);
}

.incident-filters button {
  flex: 1;
  padding: 7px 3px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--aeon-muted);
  font-size: 8px;
  letter-spacing: 0.5px;
}

.incident-filters button:hover,
.incident-filters button.filter-active {
  color: var(--aeon-cyan);
  background: rgba(117, 232, 225, 0.06);
  border-color: rgba(117, 232, 225, 0.16);
}

.incident-list {
  flex: 1;
  overflow-y: auto;
  max-height: 340px;
}

.incident-item {
  display: block;
  text-align: left;
  width: 100%;
  padding: 13px 14px;
  border: 0;
  border-bottom: 1px solid var(--aeon-border);
  background: transparent;
  transition: background 0.2s;
}

.incident-item:hover,
.incident-selected {
  background: rgba(117, 232, 225, 0.045);
}

.incident-selected {
  box-shadow: inset 2px 0 var(--aeon-cyan);
}

.incident-item-top {
  display: flex;
  align-items: center;
  gap: 7px;
}

.incident-severity {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.incident-severity.critical {
  background: var(--aeon-red);
  box-shadow: 0 0 8px var(--aeon-red);
}

.incident-severity.high {
  background: #ffad60;
  box-shadow: 0 0 8px #ffad60;
}

.incident-severity.medium {
  background: var(--aeon-cyan);
}

.incident-id {
  color: var(--aeon-muted);
  font-size: 8px;
  letter-spacing: 0.5px;
}

.incident-status {
  margin-left: auto;
  font-size: 7px;
  letter-spacing: 0.6px;
  padding: 4px 6px;
  border: 1px solid var(--aeon-border);
  color: var(--aeon-muted);
  white-space: nowrap;
}

.incident-status.active {
  color: var(--aeon-red);
  border-color: rgba(255, 94, 100, 0.2);
  background: rgba(255, 94, 100, 0.05);
}

.incident-status.verifying {
  color: #ffb76e;
  border-color: rgba(255, 183, 110, 0.2);
  background: rgba(255, 183, 110, 0.05);
}

.incident-status.resolved {
  color: var(--aeon-cyan);
  border-color: rgba(117, 232, 225, 0.2);
  background: rgba(117, 232, 225, 0.05);
}

.incident-item h3 {
  margin: 10px 0 7px;
  font-size: 11px;
  font-weight: 600;
}

.incident-location {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 9px;
  color: var(--aeon-muted);
}

.incident-item-bottom {
  display: flex;
  justify-content: space-between;
  margin-top: 11px;
  color: #6e8589;
  font-size: 8px;
}

.incident-item-bottom > span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.incident-confidence {
  color: var(--aeon-cyan);
  letter-spacing: 0.4px;
}

.empty-incidents {
  min-height: 150px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 10px;
  color: var(--aeon-muted);
  font-size: 10px;
}

.view-all-incidents {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px;
  text-decoration: none;
  color: var(--aeon-cyan);
  font-size: 8px;
  letter-spacing: 1px;
  border-top: 1px solid var(--aeon-border);
}

.view-all-incidents:hover {
  background: rgba(117, 232, 225, 0.04);
}

.bottom-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(280px, 1fr);
  gap: 15px;
  margin-top: 15px;
}

.detail-panel,
.camera-panel {
  padding: 16px;
}

.bottom-panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.section-kicker {
  font-size: 8px;
  letter-spacing: 1.5px;
}

.bottom-panel-heading h2 {
  margin: 6px 0 0;
  font-size: 13px;
  font-weight: 600;
}

.detail-reference,
.camera-count {
  font-size: 8px;
  color: var(--aeon-muted);
  letter-spacing: 0.5px;
}

.selected-incident-content {
  display: flex;
  align-items: flex-start;
  gap: 13px;
}

.selected-incident-icon {
  flex-shrink: 0;
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;
  color: var(--aeon-red);
  background: rgba(255, 94, 100, 0.08);
  border: 1px solid rgba(255, 94, 100, 0.18);
}

.selected-incident-main {
  min-width: 0;
  flex: 1;
}

.selected-incident-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}

.selected-incident-heading h3 {
  font-size: 12px;
  margin: 0;
}

.selected-incident-main p {
  color: #8fa2a5;
  font-size: 9px;
  line-height: 1.7;
  margin: 8px 0;
}

.selected-incident-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  color: var(--aeon-muted);
  font-size: 8px;
}

.selected-incident-meta span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.confidence-box {
  flex-shrink: 0;
  width: 105px;
  padding: 10px;
  border: 1px solid var(--aeon-border);
  background: rgba(117, 232, 225, 0.025);
}

.confidence-box > span {
  font-size: 7px;
  letter-spacing: 0.7px;
  color: var(--aeon-muted);
}

.confidence-box strong {
  display: block;
  margin-top: 5px;
  font-size: 21px;
  color: var(--aeon-cyan);
}

.confidence-track {
  height: 3px;
  margin-top: 8px;
  background: #263638;
}

.confidence-track span {
  display: block;
  height: 100%;
  background: var(--aeon-cyan);
}

.incident-disclaimer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 15px;
  padding-top: 12px;
  border-top: 1px solid var(--aeon-border);
  color: #849a9e;
  font-size: 8px;
  line-height: 1.5;
}

.incident-disclaimer svg {
  flex-shrink: 0;
  color: var(--aeon-cyan);
}

.camera-list {
  display: flex;
  flex-direction: column;
}

.camera-association-note {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: -4px 0 9px;
  color: var(--aeon-muted);
  font-size: 7px;
  letter-spacing: 0.9px;
}

.camera-association-pulse {
  width: 6px;
  height: 6px;
  flex: 0 0 6px;
  border-radius: 50%;
  background: var(--aeon-cyan);
  box-shadow: 0 0 8px rgba(117, 232, 225, 0.8);
  animation: aeonPulse 1.8s infinite;
}

.camera-row-unrelated {
  opacity: 0.58;
}

.camera-row-nearby {
  background: rgba(117, 232, 225, 0.025);
}

.camera-row-nearby .camera-row-icon {
  color: var(--aeon-cyan);
  border-color: rgba(117, 232, 225, 0.28);
  box-shadow: 0 0 14px rgba(117, 232, 225, 0.06);
}

.camera-row-state {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

.camera-nearby-badge {
  color: var(--aeon-cyan);
  font-size: 6px;
  letter-spacing: 0.45px;
  white-space: nowrap;
}

.camera-distance {
  color: var(--aeon-muted);
  font-size: 7px;
  font-family: var(--mono);
}

.camera-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  padding: 9px 4px;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--aeon-border);
  transition: 0.2s;
}

.camera-row:hover,
.camera-row-selected {
  background: rgba(117, 232, 225, 0.045);
}

.camera-row-icon {
  width: 31px;
  height: 31px;
  display: grid;
  place-items: center;
  color: var(--aeon-cyan);
  background: rgba(117, 232, 225, 0.06);
  border: 1px solid rgba(117, 232, 225, 0.1);
}

.camera-row-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.camera-row-info strong {
  font-size: 9px;
  font-weight: 600;
}

.camera-row-info span {
  font-size: 7px;
  color: var(--aeon-muted);
}

.camera-status {
  display: flex;
  align-items: center;
  gap: 5px;
  color: #ffb76e;
  font-size: 7px;
}

.camera-status > span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #ffb76e;
}

.camera-online {
  color: var(--aeon-cyan);
}

.camera-online > span {
  background: var(--aeon-cyan);
  box-shadow: 0 0 6px var(--aeon-cyan);
}

.camera-chevron {
  color: #63787c;
}

.command-footer {
  min-height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 13px;
  border-top: 1px solid var(--aeon-border);
  color: var(--aeon-cyan);
  font-size: 9px;
  letter-spacing: 1px;
}

.command-footer > div:first-child {
  display: flex;
  align-items: center;
  gap: 8px;
}

.footer-version {
  color: var(--aeon-muted);
  font-size: 8px;
}

.footer-crosshair {
  display: flex;
}

.footer-system {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #94b6b1;
  font-size: 8px;
}

.footer-system > span {
  width: 5px;
  height: 5px;
}

.footer-message {
  color: var(--aeon-muted);
  font-size: 8px;
}

.notification-popover {
  position: fixed;
  top: 58px;
  right: 35px;
  z-index: 50;
  width: 300px;
  background: #0d171b;
  border: 1px solid rgba(117, 232, 225, 0.25);
  box-shadow: 0 15px 50px rgba(0, 0, 0, 0.5);
}

.notification-popover-heading {
  padding: 14px;
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid var(--aeon-border);
  font-size: 11px;
}

.notification-popover-heading button {
  border: 0;
  background: transparent;
  color: var(--aeon-muted);
}

.notification-entry {
  display: flex;
  gap: 11px;
  padding: 14px;
  border-bottom: 1px solid var(--aeon-border);
}

.notification-entry-icon {
  color: var(--aeon-red);
}

.cyan-icon {
  color: var(--aeon-cyan);
}

.notification-entry strong {
  font-size: 10px;
}

.notification-entry p {
  margin: 5px 0 0;
  font-size: 9px;
  color: var(--aeon-muted);
}

.notification-demo-note {
  padding: 12px 14px;
  color: var(--aeon-muted);
  font-size: 8px;
  line-height: 1.6;
}

.aeon-map-marker {
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  position: relative;
}

.incident-marker {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
}

.marker-pulse {
  position: absolute;
  inset: 0;
  border: 1px solid var(--aeon-red);
  border-radius: 50%;
  animation: markerPulse 2s infinite;
}

.marker-core {
  position: relative;
  z-index: 1;
  width: 9px;
  height: 9px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: var(--aeon-red);
  box-shadow: 0 0 12px var(--aeon-red);
}

.incident-marker.high .marker-pulse {
  border-color: #ffad60;
}

.incident-marker.high .marker-core {
  background: #ffad60;
  box-shadow: 0 0 12px #ffad60;
}

.incident-marker.medium .marker-pulse {
  border-color: var(--aeon-cyan);
}

.incident-marker.medium .marker-core {
  background: var(--aeon-cyan);
  box-shadow: 0 0 12px var(--aeon-cyan);
}

.camera-marker {
  width: 17px;
  height: 17px;
  display: grid;
  place-items: center;
}

.camera-marker-core {
  display: grid;
  place-items: center;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: rgba(117, 232, 225, 0.2);
  border: 1px solid var(--aeon-cyan);
  box-shadow: 0 0 12px rgba(117, 232, 225, 0.6);
}

.camera-marker-core span {
  width: 4px;
  height: 4px;
  background: var(--aeon-cyan);
  border-radius: 50%;
}

.camera-marker-nearby {
  opacity: 1;
  filter: none;
  z-index: 5;
}

.camera-marker-nearby .camera-marker-core {
  background: rgba(117, 232, 225, 0.28);
  border-color: var(--aeon-cyan);
  box-shadow:
    0 0 0 4px rgba(117, 232, 225, 0.09),
    0 0 17px rgba(117, 232, 225, 0.9);
}

.camera-marker-nearby .camera-marker-core span {
  box-shadow: 0 0 8px var(--aeon-cyan);
}

.camera-marker-dimmed {
  opacity: 0.28;
  filter: saturate(0.45);
  animation: none !important;
}

.camera-marker-dimmed .camera-marker-core {
  box-shadow: none;
}

.camera-marker-standby .camera-marker-core {
  border-color: #ffb76e;
  background: rgba(255, 183, 110, 0.16);
  box-shadow: 0 0 8px rgba(255, 183, 110, 0.35);
}

.camera-marker-standby .camera-marker-core span {
  background: #ffb76e;
}

.camera-marker-standby.camera-marker-dimmed {
  opacity: 0.2;
}

.camera-marker-nearby.camera-marker-standby {
  opacity: 0.9;
  filter: none;
}

.camera-marker-nearby.camera-marker-standby .camera-marker-core {
  box-shadow: 0 0 0 4px rgba(255, 183, 110, 0.1), 0 0 13px rgba(255, 183, 110, 0.7);
}

.maplibregl-ctrl-group {
  background: rgba(9, 17, 20, 0.94) !important;
  border: 1px solid rgba(117, 232, 225, 0.2) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  overflow: hidden;
}

.maplibregl-ctrl-group button {
  filter: invert(1);
}

.maplibregl-ctrl-group button + button {
  border-top: 1px solid rgba(117, 232, 225, 0.15) !important;
}

.maplibregl-ctrl-attrib {
  background: rgba(8, 15, 18, 0.8) !important;
  color: #8fa4a6 !important;
  font-size: 8px !important;
}

.maplibregl-ctrl-attrib a {
  color: var(--aeon-cyan) !important;
}

@keyframes aeonPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}

@keyframes aeonSpin {
  to { transform: rotate(360deg); }
}

@keyframes markerPulse {
  0% { transform: scale(0.65); opacity: 0.9; }
  100% { transform: scale(2.1); opacity: 0; }
}

@media (max-width: 1100px) {
  .command-main {
    padding: 0 19px;
  }

  .command-workspace {
    grid-template-columns: minmax(0, 1.5fr) minmax(260px, 0.9fr);
  }

  .topbar-right {
    gap: 12px;
  }

  .topbar-location {
    display: none;
  }

  .map-stage {
    height: 390px;
  }
}

@media (max-width: 850px) {
  .command-sidebar {
    width: 205px;
  }

  .command-workspace,
  .bottom-grid {
    grid-template-columns: 1fr;
  }

  .incident-panel {
    min-height: 0;
  }

  .incident-list {
    max-height: 300px;
  }

  .map-stage {
    height: 420px;
  }
}

@media (max-width: 600px) {
  .command-sidebar {
    display: none;
  }

  .command-main {
    padding: 0 12px;
  }

  .command-topbar {
    height: 55px;
  }

  .topbar-network,
  .topbar-location,
  .clock-zone {
    display: none;
  }

  .command-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 17px;
  }

  .command-heading h1 {
    font-size: 34px;
  }

  .heading-right {
    width: 100%;
    justify-content: space-between;
  }

  .metrics-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .metric-card {
    padding: 12px;
  }

  .metric-value {
    font-size: 25px;
  }

  .panel-header {
    padding: 0 11px;
  }

  .map-header-actions {
    gap: 4px;
  }

  .map-action {
    padding: 7px 6px;
    font-size: 7px;
  }

  .map-stage {
    height: 360px;
  }

  .map-legend {
    bottom: 10px;
    right: 10px;
  }

  .map-coordinate {
    bottom: 10px;
    left: 10px;
    flex-direction: column;
    gap: 4px;
  }

  .map-footer {
    font-size: 7px;
  }

  .map-footer > span:last-child {
    display: none;
  }

  .selected-incident-content {
    flex-wrap: wrap;
  }

  .confidence-box {
    margin-left: 52px;
  }

  .command-footer {
    flex-wrap: wrap;
    padding: 12px 0;
  }

  .footer-message {
    display: none;
  }

  .notification-popover {
    right: 10px;
    width: min(300px, calc(100vw - 20px));
  }
}

@media (prefers-reduced-motion: reduce) {
  .command-shell *,
  .command-shell *::before,
  .command-shell *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}
  /* ==========================================
   AEON INTELLIGENCE MARKER ANIMATIONS
========================================== */

@keyframes aeonCriticalPulse {
  0% {
    box-shadow: 0 0 0 0 rgba(255, 89, 100, 0.65),
                0 0 12px rgba(255, 89, 100, 0.5);
  }

  70% {
    box-shadow: 0 0 0 13px rgba(255, 89, 100, 0),
                0 0 20px rgba(255, 89, 100, 0.2);
  }

  100% {
    box-shadow: 0 0 0 0 rgba(255, 89, 100, 0),
                0 0 12px rgba(255, 89, 100, 0.4);
  }
}

@keyframes aeonCameraPulse {
  0%, 100% {
    box-shadow: 0 0 8px rgba(117, 232, 225, 0.35);
    transform: scale(1);
  }

  50% {
    box-shadow: 0 0 17px rgba(117, 232, 225, 0.75);
    transform: scale(1.12);
  }
}

.incident-marker {
  animation: aeonCriticalPulse 2s infinite;
  transition: transform 0.25s ease;
  cursor: pointer;
}

.incident-marker:hover {
  transform: scale(1.2);
  z-index: 100;
}

.camera-marker {
  animation: aeonCameraPulse 3s ease-in-out infinite;
  transition: transform 0.25s ease;
}

.camera-marker:hover {
  transform: scale(1.2);
}

@media (prefers-reduced-motion: reduce) {
  .incident-marker,
  .camera-marker {
    animation: none !important;
  }
}
  /* SELECTED INCIDENT FOCUS */

.incident-marker-selected {
  z-index: 999 !important;
  transform: scale(1.35);
  box-shadow:
    0 0 0 5px rgba(255, 83, 94, 0.18),
    0 0 0 12px rgba(255, 83, 94, 0.08),
    0 0 25px rgba(255, 83, 94, 0.8) !important;
  animation: aeonCriticalPulse 1.5s infinite !important;
}

/* CAMERA INTELLIGENCE INSPECTOR */
.camera-intel-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 28px;
  background: rgba(2, 7, 9, 0.78);
  backdrop-filter: blur(13px);
  animation: cameraBackdropIn 0.22s ease both;
}
.camera-intel-panel {
  width: min(1120px, 100%);
  max-height: min(850px, calc(100vh - 56px));
  overflow: auto;
  color: var(--aeon-text);
  background: #0a1216;
  border: 1px solid rgba(117, 232, 225, 0.24);
  box-shadow: 0 30px 100px rgba(0, 0, 0, 0.65), 0 0 50px rgba(117, 232, 225, 0.06);
  animation: cameraPanelIn 0.28s cubic-bezier(.2,.8,.2,1) both;
}
.camera-intel-header {
  min-height: 82px;
  padding: 17px 21px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-bottom: 1px solid var(--aeon-border);
  background: linear-gradient(100deg, rgba(117,232,225,.055), transparent 55%);
}
.camera-intel-heading, .camera-intel-header-actions {
  display: flex;
  align-items: center;
}
.camera-intel-heading { gap: 13px; min-width: 0; }
.camera-intel-heading-icon {
  width: 42px; height: 42px; flex: 0 0 42px;
  display: grid; place-items: center;
  color: var(--aeon-cyan);
  border: 1px solid rgba(117,232,225,.28);
  background: rgba(117,232,225,.07);
}
.camera-intel-kicker, .camera-intel-id, .camera-side-label {
  display: block;
  color: var(--aeon-muted);
  font-family: var(--mono);
  font-size: 8px;
  letter-spacing: 1.1px;
}
.camera-intel-kicker { color: var(--aeon-cyan); margin-bottom: 5px; }
.camera-intel-heading h2 { margin: 0 0 4px; font-size: 17px; letter-spacing: -.4px; }
.camera-intel-id { font-size: 8px; letter-spacing: .4px; }
.camera-intel-header-actions { gap: 14px; }
.camera-intel-status {
  display: flex; align-items: center; gap: 7px;
  font-family: var(--mono); font-size: 8px; letter-spacing: 1px;
}
.camera-intel-status > span {
  width: 7px; height: 7px; border-radius: 50%;
  background: #ffb76e; box-shadow: 0 0 9px rgba(255,183,110,.7);
}
.camera-intel-status.is-online { color: var(--aeon-cyan); }
.camera-intel-status.is-online > span { background: var(--aeon-cyan); box-shadow: 0 0 9px var(--aeon-cyan); }
.camera-intel-status.is-standby { color: #ffb76e; }
.camera-intel-close {
  width: 34px; height: 34px; display: grid; place-items: center;
  border: 1px solid var(--aeon-border); background: transparent; color: #9aadaf;
}
.camera-intel-close:hover { color: var(--aeon-cyan); border-color: rgba(117,232,225,.4); }
.camera-intel-body {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(245px, .78fr);
  gap: 18px;
  padding: 19px;
}
.camera-intel-main { min-width: 0; }
.camera-feed-frame {
  border: 1px solid rgba(117,232,225,.18);
  background: #050a0c;
  overflow: hidden;
}
.camera-feed-topline, .camera-feed-footer {
  min-height: 31px; padding: 0 11px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  color: #8ca5a7; font: 8px var(--mono); letter-spacing: .7px;
  background: #0b1519;
}
.camera-feed-topline > span:first-child { display:flex; align-items:center; gap:7px; color:var(--aeon-cyan); }
.feed-record-dot { width:6px; height:6px; border-radius:50%; background:var(--aeon-red); box-shadow:0 0 8px var(--aeon-red); animation:aeonPulse 1.5s infinite; }
.camera-scene {
  position: relative; height: clamp(220px, 29vw, 340px); overflow: hidden;
  background: linear-gradient(180deg, #152a32 0%, #263b40 46%, #172529 47%, #10191c 100%);
  isolation: isolate;
}
.scene-skyline {
  position:absolute; left:0; right:0; bottom:53%; height:40%;
  display:flex; align-items:flex-end; justify-content:space-around; gap:8px;
  opacity:.78;
}
.scene-skyline i { display:block; width:9%; height:65%; background:linear-gradient(90deg,#17282d,#30444a 55%,#17282d); border-top:2px solid #50666a; }
.scene-skyline i:nth-child(2) { height:92%; width:12%; }
.scene-skyline i:nth-child(3) { height:73%; }
.scene-skyline i:nth-child(4) { height:100%; width:14%; }
.scene-skyline i:nth-child(5) { height:80%; }
.scene-skyline i:nth-child(6) { height:61%; width:12%; }
.scene-skyline i:nth-child(7) { height:86%; }
.scene-horizon { position:absolute; left:0; right:0; top:47%; height:2px; background:rgba(117,232,225,.15); }
.scene-road {
  position:absolute; left:-8%; right:-8%; bottom:-24%; height:66%;
  background:linear-gradient(180deg,#263338,#11191d 70%);
  transform:perspective(220px) rotateX(13deg);
  border-top:2px solid rgba(117,232,225,.18);
}
.scene-lane-mark { position:absolute; top:12%; bottom:0; width:2px; background:repeating-linear-gradient(to bottom,rgba(190,211,205,.5) 0 17px,transparent 17px 35px); transform:skewX(-10deg); }
.lane-one { left:35%; } .lane-two { right:34%; }
.scene-car { position:absolute; width:65px; height:27px; border:1px solid #83a4a2; border-radius:7px 9px 4px 4px; background:linear-gradient(180deg,#657c7c,#253a40); box-shadow:0 5px 12px #05090a; }
.scene-car::before { content:""; position:absolute; left:13px; right:13px; top:-8px; height:9px; background:#536d70; border:1px solid #8ba6a2; border-radius:5px 5px 0 0; }
.scene-car-one { left:22%; top:38%; transform:scale(.78); }
.scene-car-two { right:19%; top:58%; transform:scale(1.1); }
.scene-bike { position:absolute; left:52%; top:27%; width:10px; height:26px; border-left:2px solid #a8c2bc; border-right:2px solid #a8c2bc; transform:rotate(8deg); }
.scene-detection-box { position:absolute; border:1px solid rgba(117,232,225,.9); box-shadow:0 0 12px rgba(117,232,225,.16); }
.scene-detection-box span { position:absolute; left:-1px; top:-15px; padding:2px 4px; white-space:nowrap; color:#061012; background:var(--aeon-cyan); font:7px var(--mono); }
.detection-one { left:20%; top:47%; width:17%; height:24%; }
.detection-two { right:16%; top:53%; width:18%; height:29%; border-color:#ffb76e; }
.detection-two span { color:#1a1006; background:#ffb76e; }
.scene-crosshair { position:absolute; left:50%; top:47%; width:24px; height:24px; transform:translate(-50%,-50%); border:1px solid rgba(117,232,225,.6); border-radius:50%; }
.scene-crosshair span, .scene-crosshair i { position:absolute; background:rgba(117,232,225,.65); }
.scene-crosshair span { width:34px; height:1px; left:-6px; top:11px; }
.scene-crosshair i { width:1px; height:34px; top:-6px; left:11px; }
.scene-scanline { position:absolute; z-index:2; left:0; right:0; top:-20%; height:24%; background:linear-gradient(180deg,transparent,rgba(117,232,225,.08),transparent); animation:cameraScan 5s linear infinite; pointer-events:none; }
.camera-feed-vignette { position:absolute; inset:0; z-index:3; pointer-events:none; box-shadow:inset 0 0 70px rgba(0,0,0,.7); background:repeating-linear-gradient(0deg,rgba(0,0,0,.06) 0 1px,transparent 1px 4px); }
.camera-feed-overlay { position:absolute; z-index:4; left:10px; right:10px; top:9px; display:flex; justify-content:space-between; gap:8px; color:rgba(213,237,229,.78); font:7px var(--mono); letter-spacing:.7px; }
.camera-feed-footer { min-height:32px; font-size:7px; }
.camera-feed-footer > span { display:flex; align-items:center; gap:6px; }
.camera-feed-offline {
  min-height: clamp(220px, 29vw, 340px);
  display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px;
  padding:25px; text-align:center;
  background:radial-gradient(circle at 50% 45%,rgba(255,183,110,.08),transparent 38%),#080f12;
}
.offline-camera-icon { width:56px; height:56px; display:grid; place-items:center; border:1px solid rgba(255,183,110,.25); color:#ffb76e; background:rgba(255,183,110,.06); }
.camera-feed-offline strong { color:#ffca91; font:10px var(--mono); letter-spacing:1.5px; }
.camera-feed-offline > span { max-width:290px; color:var(--aeon-muted); font-size:10px; line-height:1.6; }
.camera-feed-offline small { color:#9a7958; font:7px var(--mono); letter-spacing:1px; }
.camera-intel-disclaimer {
  display:flex; align-items:flex-start; gap:8px; margin:10px 0 19px;
  color:#82999b; font-size:8px; line-height:1.5;
}
.camera-intel-disclaimer svg { flex:0 0 auto; color:var(--aeon-cyan); }
.camera-section-heading { display:flex; justify-content:space-between; align-items:flex-end; gap:10px; margin-bottom:9px; }
.camera-section-heading h3 { margin:5px 0 0; font-size:12px; }
.camera-nearby-count { color:var(--aeon-cyan); font:7px var(--mono); letter-spacing:.5px; white-space:nowrap; }
.camera-related-list { border-top:1px solid var(--aeon-border); }
.camera-related-item {
  width:100%; min-width:0; display:flex; align-items:center; gap:9px;
  padding:10px 7px; text-align:left; background:transparent; border:0;
  border-bottom:1px solid var(--aeon-border); transition:.2s;
}
.camera-related-item:hover { background:rgba(117,232,225,.05); }
.related-severity { width:6px; height:6px; flex:0 0 6px; border-radius:50%; background:#ffb76e; }
.related-severity.critical { background:var(--aeon-red); box-shadow:0 0 8px var(--aeon-red); }
.related-severity.high { background:#ffb76e; }
.related-severity.medium { background:var(--aeon-cyan); }
.related-incident-copy { min-width:0; flex:1; display:flex; flex-direction:column; gap:4px; }
.related-incident-copy strong { font-size:9px; font-weight:600; }
.related-incident-copy small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--aeon-muted); font-size:7px; }
.related-distance { color:#9db4b4; font:8px var(--mono); white-space:nowrap; }
.camera-related-item > svg { color:#627a7e; }
.camera-no-incidents { padding:15px 10px; color:var(--aeon-muted); font-size:9px; border:1px solid var(--aeon-border); }
.camera-intel-sidebar { display:flex; flex-direction:column; gap:13px; min-width:0; }
.camera-device-card, .camera-coverage-card {
  padding:15px; border:1px solid var(--aeon-border); background:rgba(255,255,255,.012);
}
.camera-device-state { display:flex; align-items:center; gap:10px; margin:15px 0 18px; }
.device-state-icon { width:34px; height:34px; display:grid; place-items:center; }
.device-state-icon.healthy { color:var(--aeon-cyan); background:rgba(117,232,225,.08); border:1px solid rgba(117,232,225,.18); }
.device-state-icon.standby { color:#ffb76e; background:rgba(255,183,110,.08); border:1px solid rgba(255,183,110,.2); }
.camera-device-state strong, .camera-device-state small { display:block; }
.camera-device-state strong { font-size:11px; }
.camera-device-state small { margin-top:4px; color:var(--aeon-muted); font-size:8px; }
.device-health-row { display:flex; justify-content:space-between; color:var(--aeon-muted); font-size:8px; }
.device-health-row strong { color:var(--aeon-cyan); font:10px var(--mono); }
.device-health-track { height:3px; margin:8px 0 16px; background:#1a292d; }
.device-health-track span { display:block; height:100%; background:var(--aeon-cyan); box-shadow:0 0 8px rgba(117,232,225,.55); }
.device-spec-grid { display:grid; grid-template-columns:1fr 1fr; gap:13px 9px; padding-top:14px; border-top:1px solid var(--aeon-border); }
.device-spec-grid div { min-width:0; display:flex; flex-direction:column; gap:5px; }
.device-spec-grid span { color:var(--aeon-muted); font:7px var(--mono); letter-spacing:.7px; }
.device-spec-grid strong { overflow-wrap:anywhere; color:#c9d9d8; font:8px var(--mono); }
.coverage-radar { position:relative; width:140px; height:140px; margin:13px auto 10px; display:grid; place-items:center; border-radius:50%; background:radial-gradient(circle,rgba(117,232,225,.08),rgba(117,232,225,.015) 65%,transparent 66%); }
.coverage-ring { position:absolute; border:1px solid rgba(117,232,225,.19); border-radius:50%; }
.ring-outer { inset:3px; } .ring-middle { inset:25px; } .ring-inner { inset:47px; }
.coverage-center { width:28px; height:28px; display:grid; place-items:center; color:var(--aeon-cyan); border:1px solid rgba(117,232,225,.5); border-radius:50%; background:#0c191d; z-index:2; }
.coverage-sweep { position:absolute; inset:3px; border-radius:50%; background:conic-gradient(from 0deg,rgba(117,232,225,.22),transparent 65deg 360deg); animation:coverageRotate 8s linear infinite; }
.coverage-caption { display:flex; flex-direction:column; align-items:center; gap:5px; text-align:center; }
.coverage-caption strong { font-size:10px; }
.coverage-caption span { max-width:190px; color:var(--aeon-muted); font-size:7px; line-height:1.5; }
.camera-focus-map {
  display:flex; align-items:center; justify-content:center; gap:8px;
  min-height:38px; width:100%; color:var(--aeon-cyan);
  border:1px solid rgba(117,232,225,.25); background:rgba(117,232,225,.06);
  font:8px var(--mono); letter-spacing:.8px; transition:.2s;
}
.camera-focus-map:hover { background:rgba(117,232,225,.12); border-color:rgba(117,232,225,.5); }
@keyframes cameraBackdropIn { from { opacity:0; } to { opacity:1; } }
@keyframes cameraPanelIn { from { opacity:0; transform:translateY(12px) scale(.985); } to { opacity:1; transform:translateY(0) scale(1); } }
@keyframes cameraScan { from { top:-25%; } to { top:110%; } }
@keyframes coverageRotate { to { transform:rotate(360deg); } }
@media (max-width: 760px) {
  .camera-intel-backdrop { padding:10px; }
  .camera-intel-panel { max-height:calc(100vh - 20px); }
  .camera-intel-body { grid-template-columns:1fr; padding:12px; }
  .camera-intel-sidebar { display:grid; grid-template-columns:1fr 1fr; }
  .camera-focus-map { grid-column:1 / -1; }
}
@media (max-width: 520px) {
  .camera-intel-header { padding:13px; align-items:flex-start; }
  .camera-intel-heading-icon { width:35px; height:35px; flex-basis:35px; }
  .camera-intel-heading h2 { font-size:13px; }
  .camera-intel-kicker { font-size:6px; }
  .camera-intel-header-actions { gap:8px; }
  .camera-intel-status { font-size:7px; }
  .camera-intel-sidebar { display:flex; }
  .camera-feed-footer { flex-wrap:wrap; padding:7px 9px; }
  .camera-feed-footer > span:last-child { font-size:6px; }
  .camera-section-heading { align-items:flex-start; flex-direction:column; }
}
@media (prefers-reduced-motion: reduce) {
  .camera-intel-backdrop, .camera-intel-panel, .scene-scanline, .coverage-sweep {
    animation:none !important;
  }
}

`;
