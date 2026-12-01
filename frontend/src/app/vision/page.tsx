"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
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
  CircleDot,
  Crosshair,
  Eye,
  Filter,
  Gauge,
  Layers3,
  Maximize2,
  Menu,
  MoreHorizontal,
  Radio,
  RefreshCw,
  ScanLine,
  Search,
  ShieldCheck,
  Signal,
  SlidersHorizontal,
  Video,
  Wifi,
  X,
  Zap,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_AEON_API_URL || "http://127.0.0.1:8000";

type CameraStatus = "ONLINE" | "STANDBY" | "OFFLINE";

type CameraData = {
  id: string;
  name: string;
  location: string;
  zone: string;
  status: CameraStatus;
  coordinates: string;
  objects: number;
  detections: number;
  signal: number;
  variant: number;
};

const initialCameras: CameraData[] = [
  {
    id: "CAM-001",
    name: "Marathahalli Junction",
    location: "Outer Ring Road",
    zone: "EAST BENGALURU",
    status: "ONLINE",
    coordinates: "12.9591° N · 77.6974° E",
    objects: 14,
    detections: 3,
    signal: 98,
    variant: 1,
  },
  {
    id: "CAM-002",
    name: "Indiranagar 100ft",
    location: "Indiranagar",
    zone: "CENTRAL-EAST",
    status: "ONLINE",
    coordinates: "12.9784° N · 77.6408° E",
    objects: 21,
    detections: 2,
    signal: 96,
    variant: 2,
  },
  {
    id: "CAM-003",
    name: "MG Road Crossing",
    location: "MG Road",
    zone: "CENTRAL BENGALURU",
    status: "ONLINE",
    coordinates: "12.9756° N · 77.6068° E",
    objects: 9,
    detections: 1,
    signal: 99,
    variant: 3,
  },
  {
    id: "CAM-004",
    name: "Hebbal Flyover",
    location: "Hebbal",
    zone: "NORTH BENGALURU",
    status: "ONLINE",
    coordinates: "13.0358° N · 77.5929° E",
    objects: 17,
    detections: 2,
    signal: 94,
    variant: 4,
  },
  {
    id: "CAM-005",
    name: "Silk Board Junction",
    location: "Silk Board",
    zone: "SOUTH-EAST",
    status: "STANDBY",
    coordinates: "12.9177° N · 77.6233° E",
    objects: 0,
    detections: 0,
    signal: 0,
    variant: 5,
  },
];

const activityItems = [
  {
    time: "16:42:08",
    camera: "CAM-001",
    title: "Vehicle movement detected",
    description: "Multiple tracked objects identified.",
    type: "INFO",
  },
  {
    time: "16:41:52",
    camera: "CAM-003",
    title: "Pedestrian detected",
    description: "Object tracking initiated.",
    type: "INFO",
  },
  {
    time: "16:41:37",
    camera: "CAM-002",
    title: "Traffic density increased",
    description: "Elevated object activity detected.",
    type: "WARNING",
  },
  {
    time: "16:40:19",
    camera: "CAM-004",
    title: "Vehicle tracking updated",
    description: "Tracking identifiers refreshed.",
    type: "INFO",
  },
  {
    time: "16:39:44",
    camera: "CAM-001",
    title: "Detection candidate recorded",
    description: "Requires further temporal analysis.",
    type: "WARNING",
  },
];

const navItems = [
  { label: "Command Centre", href: "/command" },
  { label: "Vision Network", href: "/vision" },
  { label: "Incident Registry", href: "/incidents" },
  { label: "City Intelligence Map", href: "/map" },
  { label: "Urban Insights", href: "/analytics" },
];

function CameraFeed({
  camera,
  selected,
  onSelect,
}: {
  camera: CameraData;
  selected: boolean;
  onSelect: () => void;
}) {
  const offline = camera.status !== "ONLINE";

  return (
    <article
      className={`vision-feed ${selected ? "feed-selected" : ""} ${
        offline ? "feed-offline" : ""
      }`}
      onClick={onSelect}
    >
      <div className="feed-visual">
        <div className={`feed-scene scene-${camera.variant}`}>
          <div className="scene-sky" />
          <div className="scene-building building-one" />
          <div className="scene-building building-two" />
          <div className="scene-building building-three" />

          <div className="scene-road">
            <div className="road-line road-line-one" />
            <div className="road-line road-line-two" />
          </div>

          <div className="scene-car car-one">
            <div />
          </div>
          <div className="scene-car car-two">
            <div />
          </div>
          <div className="scene-car car-three">
            <div />
          </div>
          <div className="scene-car car-four">
            <div />
          </div>

          {!offline && (
            <>
              <div className="tracking-box tracking-one">
                <span>VEHICLE · 98%</span>
              </div>
              <div className="tracking-box tracking-two">
                <span>VEHICLE · 94%</span>
              </div>
              <div className="tracking-box tracking-three">
                <span>PERSON · 91%</span>
              </div>
              <div className="tracking-crosshair">
                <Crosshair size={24} />
              </div>
            </>
          )}

          <div className="feed-scanline" />
          <div className="feed-vignette" />

          {offline && (
            <div className="offline-overlay">
              <Video size={27} />
              <span>CAMERA ON STANDBY</span>
              <small>NO VIDEO INPUT</small>
            </div>
          )}

          <div className="feed-corner top-left" />
          <div className="feed-corner top-right" />
          <div className="feed-corner bottom-left" />
          <div className="feed-corner bottom-right" />

          <div className="feed-overlay-top">
            <span className="feed-camera-id">{camera.id}</span>
            <span className={`feed-live ${offline ? "feed-not-live" : ""}`}>
              <span />
              {offline ? "STANDBY" : "SIMULATED FEED"}
            </span>
          </div>

          <div className="feed-overlay-bottom">
            <span>AEON VISION SYSTEM</span>
            <span>12.0 FPS · DEMO</span>
          </div>
        </div>
      </div>

      <div className="feed-details">
        <div className="feed-name-row">
          <div>
            <h3>{camera.name}</h3>
            <p>{camera.location}</p>
          </div>

          <span
            className={`status-pill ${
              camera.status === "ONLINE"
                ? "status-online"
                : camera.status === "STANDBY"
                  ? "status-standby"
                  : "status-offline"
            }`}
          >
            {camera.status}
          </span>
        </div>

        <div className="feed-stats">
          <div>
            <span>TRACKED OBJECTS</span>
            <strong>{offline ? "—" : camera.objects}</strong>
          </div>
          <div>
            <span>DETECTION EVENTS</span>
            <strong>{offline ? "—" : camera.detections}</strong>
          </div>
          <div>
            <span>SIGNAL</span>
            <strong>{offline ? "—" : `${camera.signal}%`}</strong>
          </div>
        </div>
      </div>
    </article>
  );
}


async function runAeonAnalysis(clip?: string): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clip ? { clip } : {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, message: data?.detail?.status || "Pipeline run returned an error." };
    }
    return { ok: true, message: `Analysis ${data?.status || "completed"}. Open Incident Registry to review.` };
  } catch {
    return { ok: false, message: "Could not reach backend at http://127.0.0.1:8000." };
  }
}

export default function VisionNetworkPage() {
  const [cameras, setCameras] = useState(initialCameras);
  const [selectedCamera, setSelectedCamera] = useState("CAM-001");
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [showActivity, setShowActivity] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isUploadingDetect, setIsUploadingDetect] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [snapshotBust, setSnapshotBust] = useState<number>(0);
  const [uploadResult, setUploadResult] = useState<{
    crash_detected: boolean;
    incident_id?: string;
    filename: string;
    confidence_pct: number;
    moment: string | number;
    sampled_frame_index: number | null;
    candidates_count: number;
    incident_type?: string;
    crash_signals?: string[];
    screenshot_url: string;
  } | null>(null);
  const [alertChannel, setAlertChannel] = useState<string>("CONTROL_ROOM_DESK");
  const [isSendingAlert, setIsSendingAlert] = useState<boolean>(false);
  const [alertStatus, setAlertStatus] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [expandedCamera, setExpandedCamera] = useState(false);

  const onlineCount = cameras.filter(
    (camera) => camera.status === "ONLINE",
  ).length;

  const totalObjects = cameras.reduce(
    (sum, camera) => sum + camera.objects,
    0,
  );

  const totalDetections = cameras.reduce(
    (sum, camera) => sum + camera.detections,
    0,
  );

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    setAnalysisStatus("Running tracking, candidate correlation, and evidence export...");
    const result = await runAeonAnalysis();
    setAnalysisStatus(result.message);
    setIsAnalyzing(false);
  };

async function handleSendEmergencyAlert() {
    if (!uploadResult?.crash_detected) return;
    const targetId = uploadResult.incident_id || `UPLOAD-${uploadResult.filename.toUpperCase()}`;
    setIsSendingAlert(true);
    setAlertStatus(null);
    try {
      const sigText = (uploadResult.crash_signals || []).join(", ") || "multi_object_overlap";
      const res = await fetch(`${API_BASE}/api/incidents/${encodeURIComponent(targetId)}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: alertChannel,
          note: `File=${uploadResult.filename} | Moment=${String(uploadResult.moment)} | Confidence=${uploadResult.confidence_pct}% | Type=${uploadResult.incident_type || "crash"} | Signals=${sigText}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAlertStatus(data?.detail || "Failed to log emergency alert.");
      } else {
        setAlertStatus(
          `Alert dispatched (#${data.id}) via ${data.channel} at ${new Date(data.createdAt).toLocaleTimeString()}.`
        );
      }
    } catch {
      setAlertStatus("Could not reach backend notification endpoint.");
    } finally {
      setIsSendingAlert(false);
    }
  }

    const handleUploadDetect = async () => {
    if (!uploadFile) {
      setUploadError("Select a video file first.");
      return;
    }
    setUploadError(null);
    setIsUploadingDetect(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      const res = await fetch(`${API_BASE}/api/upload-detect`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(data?.detail || "Video crash detection failed.");
      } else {
        setSnapshotBust(Date.now());
        setUploadResult(data);
      }
    } catch {
      setUploadError("Could not reach backend at http://127.0.0.1:8000.");
    } finally {
      setIsUploadingDetect(false);
    }
  };

  const filteredCameras = useMemo(() => {
    return cameras.filter((camera) => {
      const matchesFilter =
        filter === "ALL" ||
        (filter === "ONLINE" && camera.status === "ONLINE") ||
        (filter === "STANDBY" && camera.status === "STANDBY");

      const matchesSearch =
        camera.name.toLowerCase().includes(search.toLowerCase()) ||
        camera.id.toLowerCase().includes(search.toLowerCase()) ||
        camera.location.toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [cameras, filter, search]);

  const selected = cameras.find(
    (camera) => camera.id === selectedCamera,
  );

  function toggleCamera(id: string) {
    setCameras((previous) =>
      previous.map((camera) => {
        if (camera.id !== id) return camera;

        const nextStatus: CameraStatus =
          camera.status === "ONLINE" ? "STANDBY" : "ONLINE";

        return {
          ...camera,
          status: nextStatus,
          objects: nextStatus === "ONLINE" ? 12 : 0,
          detections: nextStatus === "ONLINE" ? 2 : 0,
          signal: nextStatus === "ONLINE" ? 97 : 0,
        };
      }),
    );
  }

  return (
    <main className="vision-page">
      <style jsx global>{`
        @import url("https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap");

        .vision-page {
          --v-bg: #080b0e;
          --v-panel: #0d1216;
          --v-panel2: #11191e;
          --v-border: rgba(255, 255, 255, 0.085);
          --v-cyan: #75e8e1;
          --v-muted: #7e8b90;
          --v-text: #edf3f4;
          min-height: 100vh;
          background: var(--v-bg);
          color: var(--v-text);
          font-family: var(--sans, "Space Grotesk", sans-serif);
          overflow-x: hidden;
        }

        .vision-page * {
          box-sizing: border-box;
        }

        .vision-mono {
          font-family: "DM Mono", monospace;
        }

        .vision-topbar {
          height: 76px;
          border-bottom: 1px solid var(--v-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 38px;
          background: rgba(8, 11, 14, 0.96);
          position: sticky;
          top: 0;
          z-index: 50;
          backdrop-filter: blur(20px);
        }

        .vision-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          color: inherit;
          min-width: 215px;
        }

        .vision-brand-icon {
          width: 39px;
          height: 39px;
          border: 1px solid rgba(117, 232, 225, 0.35);
          color: var(--v-cyan);
          display: grid;
          place-items: center;
          background: rgba(117, 232, 225, 0.055);
        }

        .vision-brand-name {
          font-size: 19px;
          font-weight: 700;
          letter-spacing: 1.4px;
          line-height: 1;
        }

        .vision-brand-name span {
          color: var(--v-cyan);
        }

        .vision-brand-subtitle {
          color: var(--v-muted);
          font: 8px "DM Mono", monospace;
          letter-spacing: 2px;
          margin-top: 5px;
        }

        .vision-nav {
          display: flex;
          align-items: center;
          height: 100%;
          gap: 5px;
        }

        .vision-nav a {
          height: 100%;
          display: flex;
          align-items: center;
          padding: 0 13px;
          color: #7f8c91;
          text-decoration: none;
          font-size: 11px;
          font-weight: 500;
          border-bottom: 2px solid transparent;
          transition: 0.2s;
          white-space: nowrap;
        }

        .vision-nav a:hover,
        .vision-nav a.active {
          color: var(--v-cyan);
          border-bottom-color: var(--v-cyan);
          background: rgba(117, 232, 225, 0.035);
        }

        .vision-top-right {
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .vision-system-state {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #9ba8a9;
          font: 9px "DM Mono", monospace;
          letter-spacing: 0.7px;
        }

        .vision-system-state i,
        .feed-live span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--v-cyan);
          box-shadow: 0 0 10px rgba(117, 232, 225, 0.7);
          display: inline-block;
        }

        .vision-icon-button {
          width: 34px;
          height: 34px;
          border: 1px solid var(--v-border);
          background: transparent;
          color: #a2afb1;
          display: grid;
          place-items: center;
          cursor: pointer;
        }

        .vision-icon-button:hover {
          border-color: var(--v-cyan);
          color: var(--v-cyan);
        }

        .vision-content {
          max-width: 1700px;
          margin: 0 auto;
          padding: 36px 38px 60px;
        }

        .vision-breadcrumb {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #69777d;
          font: 9px "DM Mono", monospace;
          letter-spacing: 1px;
          margin-bottom: 24px;
        }

        .vision-breadcrumb span:last-child {
          color: var(--v-cyan);
        }

        .vision-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 30px;
        }

        .vision-eyebrow {
          color: var(--v-cyan);
          font: 9px "DM Mono", monospace;
          letter-spacing: 2px;
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 12px;
        }

        .vision-eyebrow::before {
          content: "";
          width: 19px;
          height: 1px;
          background: var(--v-cyan);
        }

        .vision-heading h1 {
          font-size: clamp(30px, 4vw, 43px);
          font-weight: 600;
          letter-spacing: -1.8px;
          line-height: 1.05;
          margin: 0;
        }

        .vision-heading h1 span {
          color: var(--v-cyan);
        }

        .vision-heading p {
          margin: 12px 0 0;
          color: var(--v-muted);
          font-size: 12px;
          max-width: 520px;
          line-height: 1.7;
        }

        .vision-heading-actions {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .vision-button {
          height: 39px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 0 14px;
          border: 1px solid var(--v-border);
          color: #b3c0c1;
          background: #10171b;
          font: 9px "DM Mono", monospace;
          letter-spacing: 0.5px;
          cursor: pointer;
          transition: 0.2s;
        }

        .vision-button:hover {
          border-color: var(--v-cyan);
          color: var(--v-cyan);
        }

        .vision-button-primary {
          background: var(--v-cyan);
          color: #081112;
          border-color: var(--v-cyan);
          font-weight: 500;
        }

        .vision-button-primary:hover {
          background: #a2f5ef;
          color: #081112;
        }

        .vision-metrics {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 28px;
        }

        .vision-metric {
          background: linear-gradient(135deg, #11191e, #0c1115);
          border: 1px solid var(--v-border);
          padding: 18px 19px;
          position: relative;
          overflow: hidden;
        }

        .vision-metric::after {
          content: "";
          position: absolute;
          width: 70px;
          height: 70px;
          border-radius: 50%;
          background: rgba(117, 232, 225, 0.035);
          right: -22px;
          top: -25px;
        }

        .metric-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: #8b999d;
          font: 8px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .metric-icon {
          color: var(--v-cyan);
          opacity: 0.85;
        }

        .metric-value {
          margin-top: 17px;
          font-size: 30px;
          font-weight: 600;
          letter-spacing: -1px;
        }

        .metric-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 8px;
          color: #758388;
          font: 8px "DM Mono", monospace;
        }

        .metric-trend {
          color: var(--v-cyan);
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .vision-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }

        .vision-section-title {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .vision-section-title > div:first-child {
          width: 31px;
          height: 31px;
          display: grid;
          place-items: center;
          background: rgba(117, 232, 225, 0.07);
          border: 1px solid rgba(117, 232, 225, 0.15);
          color: var(--v-cyan);
        }

        .vision-section-title h2 {
          margin: 0;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.1px;
        }

        .vision-section-title p {
          margin: 4px 0 0;
          color: #738186;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.5px;
        }

        .vision-section-tools {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .vision-search {
          height: 34px;
          width: 190px;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 10px;
          border: 1px solid var(--v-border);
          background: #0d1317;
          color: #77858a;
        }

        .vision-search input {
          background: transparent;
          border: none;
          outline: none;
          color: var(--v-text);
          width: 100%;
          font: 9px "DM Mono", monospace;
        }

        .vision-search input::placeholder {
          color: #59676c;
        }

        .vision-filter {
          height: 34px;
          background: #0d1317;
          border: 1px solid var(--v-border);
          color: #a0adaf;
          padding: 0 10px;
          outline: none;
          font: 9px "DM Mono", monospace;
          cursor: pointer;
        }

        .vision-feed-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .vision-feed {
          background: #0d1317;
          border: 1px solid var(--v-border);
          min-width: 0;
          cursor: pointer;
          transition: border-color 0.2s, transform 0.2s;
        }

        .vision-feed:hover {
          border-color: rgba(117, 232, 225, 0.35);
          transform: translateY(-2px);
        }

        .vision-feed.feed-selected {
          border-color: rgba(117, 232, 225, 0.65);
          box-shadow: inset 0 0 0 1px rgba(117, 232, 225, 0.08);
        }

        .feed-visual {
          padding: 7px;
          background: #070a0c;
        }

        .feed-scene {
          height: 208px;
          position: relative;
          overflow: hidden;
          background: #19272b;
        }

        .scene-sky {
          position: absolute;
          inset: 0 0 50%;
          background: linear-gradient(160deg, #1c333b, #304044 70%, #29363a);
        }

        .scene-building {
          position: absolute;
          bottom: 48%;
          background: linear-gradient(90deg, #202a2e, #344247, #1c282c);
          border-top: 3px solid #40545a;
          opacity: 0.9;
        }

        .building-one {
          width: 23%;
          height: 42%;
          left: 3%;
        }

        .building-two {
          width: 18%;
          height: 57%;
          right: 5%;
        }

        .building-three {
          width: 15%;
          height: 33%;
          left: 38%;
        }

        .scene-road {
          position: absolute;
          width: 120%;
          height: 78%;
          bottom: -32%;
          left: -10%;
          transform: perspective(180px) rotateX(18deg);
          background: #1b2529;
          border-top: 2px solid #46565a;
        }

        .road-line {
          position: absolute;
          height: 3px;
          width: 70%;
          left: 15%;
          background: repeating-linear-gradient(
            90deg,
            #a1a49a 0 28px,
            transparent 28px 50px
          );
          opacity: 0.55;
        }

        .road-line-one {
          top: 45%;
        }

        .road-line-two {
          top: 72%;
        }

        .scene-car {
          position: absolute;
          width: 33px;
          height: 15px;
          background: #6a7776;
          border: 1px solid #a5b2ad;
          border-radius: 4px;
          transform: skewX(-8deg);
          box-shadow: 0 4px 8px rgba(0, 0, 0, 0.4);
        }

        .scene-car::before,
        .scene-car::after {
          content: "";
          position: absolute;
          width: 7px;
          height: 4px;
          bottom: -2px;
          background: #111;
        }

        .scene-car::before {
          left: 3px;
        }

        .scene-car::after {
          right: 3px;
        }

        .scene-car > div {
          position: absolute;
          left: 8px;
          top: 2px;
          width: 15px;
          height: 6px;
          background: #253b40;
        }

        .car-one {
          left: 20%;
          bottom: 21%;
        }

        .car-two {
          left: 47%;
          bottom: 34%;
          transform: scale(0.8);
          background: #77715e;
        }

        .car-three {
          right: 18%;
          bottom: 18%;
          background: #4b7778;
        }

        .car-four {
          left: 70%;
          bottom: 39%;
          transform: scale(0.7);
          background: #7d7771;
        }

        .scene-2 .scene-road {
          transform: perspective(160px) rotateX(12deg) rotateZ(8deg);
        }

        .scene-2 .scene-car {
          transform: rotate(9deg);
        }

        .scene-3 .scene-road {
          transform: perspective(180px) rotateX(15deg) rotateZ(-12deg);
        }

        .scene-4 .scene-road {
          transform: perspective(150px) rotateX(20deg) rotateZ(15deg);
        }

        .scene-2 .scene-sky {
          background: linear-gradient(150deg, #25353c, #38474a);
        }

        .scene-3 .scene-sky {
          background: linear-gradient(150deg, #29363b, #405052);
        }

        .scene-4 .scene-sky {
          background: linear-gradient(150deg, #192e36, #38484a);
        }

        .tracking-box {
          position: absolute;
          border: 1px solid rgba(117, 232, 225, 0.85);
          width: 49px;
          height: 42px;
          z-index: 3;
          animation: trackingPulse 3s ease-in-out infinite;
        }

        .tracking-box span {
          position: absolute;
          top: -14px;
          left: -1px;
          white-space: nowrap;
          background: rgba(117, 232, 225, 0.92);
          color: #071112;
          padding: 2px 4px;
          font: 6px "DM Mono", monospace;
        }

        .tracking-one {
          left: 17%;
          bottom: 19%;
        }

        .tracking-two {
          left: 44%;
          bottom: 32%;
          width: 40px;
          height: 35px;
        }

        .tracking-three {
          right: 13%;
          bottom: 14%;
          width: 34px;
          height: 47px;
          border-color: rgba(255, 193, 105, 0.9);
        }

        .tracking-three span {
          background: #ffc169;
        }

        .tracking-crosshair {
          position: absolute;
          color: rgba(117, 232, 225, 0.6);
          left: 50%;
          top: 39%;
          transform: translate(-50%, -50%);
        }

        .feed-scanline {
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            0deg,
            transparent 0px,
            transparent 3px,
            rgba(0, 0, 0, 0.11) 4px
          );
          pointer-events: none;
          z-index: 5;
        }

        .feed-vignette {
          position: absolute;
          inset: 0;
          box-shadow: inset 0 0 55px rgba(0, 0, 0, 0.55);
          pointer-events: none;
          z-index: 5;
        }

        .feed-overlay-top,
        .feed-overlay-bottom {
          position: absolute;
          left: 11px;
          right: 11px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          z-index: 8;
          font: 7px "DM Mono", monospace;
          letter-spacing: 0.8px;
        }

        .feed-overlay-top {
          top: 10px;
        }

        .feed-overlay-bottom {
          bottom: 10px;
          color: rgba(222, 240, 239, 0.65);
        }

        .feed-camera-id {
          background: rgba(4, 9, 11, 0.8);
          color: var(--v-cyan);
          padding: 5px 7px;
        }

        .feed-live {
          background: rgba(4, 9, 11, 0.8);
          color: #a7c0bf;
          padding: 5px 7px;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .feed-live span {
          width: 5px;
          height: 5px;
        }

        .feed-live.feed-not-live {
          color: #ffc169;
        }

        .feed-live.feed-not-live span {
          background: #ffc169;
          box-shadow: none;
        }

        .feed-corner {
          width: 12px;
          height: 12px;
          position: absolute;
          z-index: 7;
          border-color: var(--v-cyan);
          border-style: solid;
          opacity: 0.65;
        }

        .top-left {
          top: 6px;
          left: 6px;
          border-width: 1px 0 0 1px;
        }

        .top-right {
          top: 6px;
          right: 6px;
          border-width: 1px 1px 0 0;
        }

        .bottom-left {
          bottom: 6px;
          left: 6px;
          border-width: 0 0 1px 1px;
        }

        .bottom-right {
          bottom: 6px;
          right: 6px;
          border-width: 0 1px 1px 0;
        }

        .offline-overlay {
          position: absolute;
          inset: 0;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 9px;
          color: #e5b66f;
          background: rgba(7, 10, 12, 0.8);
          font: 9px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .offline-overlay small {
          color: #7d898d;
          font-size: 7px;
        }

        .feed-details {
          padding: 14px 15px 13px;
        }

        .feed-name-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
        }

        .feed-name-row h3 {
          font-size: 12px;
          font-weight: 600;
          margin: 0;
        }

        .feed-name-row p {
          font-size: 9px;
          color: #78868b;
          margin: 5px 0 0;
        }

        .status-pill {
          padding: 5px 7px;
          font: 7px "DM Mono", monospace;
          letter-spacing: 0.6px;
          border: 1px solid;
          white-space: nowrap;
        }

        .status-online {
          color: var(--v-cyan);
          border-color: rgba(117, 232, 225, 0.22);
          background: rgba(117, 232, 225, 0.055);
        }

        .status-standby {
          color: #e6b86e;
          border-color: rgba(230, 184, 110, 0.22);
          background: rgba(230, 184, 110, 0.055);
        }

        .status-offline {
          color: #ff777e;
          border-color: rgba(255, 83, 94, 0.22);
        }

        .feed-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          border-top: 1px solid var(--v-border);
          margin-top: 13px;
          padding-top: 12px;
        }

        .feed-stats > div {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .feed-stats > div + div {
          border-left: 1px solid var(--v-border);
          padding-left: 13px;
        }

        .feed-stats span {
          color: #77858a;
          font: 7px "DM Mono", monospace;
          letter-spacing: 0.3px;
        }

        .feed-stats strong {
          font: 13px "DM Mono", monospace;
          color: #dbe5e5;
        }

        .vision-bottom-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(280px, 0.8fr);
          gap: 14px;
          margin-top: 26px;
        }

        .vision-panel {
          border: 1px solid var(--v-border);
          background: var(--v-panel);
          min-width: 0;
        }

        .vision-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 17px 18px;
          border-bottom: 1px solid var(--v-border);
        }

        .vision-panel-header h3 {
          font-size: 11px;
          font-weight: 600;
          margin: 0;
        }

        .vision-panel-header p {
          color: #718086;
          font: 8px "DM Mono", monospace;
          margin: 5px 0 0;
        }

        .vision-panel-content {
          padding: 16px 18px;
        }

        .activity-row {
          display: grid;
          grid-template-columns: 66px 25px 1fr auto;
          gap: 10px;
          align-items: flex-start;
          padding: 12px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.045);
        }

        .activity-row:last-child {
          border-bottom: none;
        }

        .activity-time {
          font: 8px "DM Mono", monospace;
          color: #7c898d;
          padding-top: 3px;
        }

        .activity-symbol {
          width: 24px;
          height: 24px;
          border: 1px solid rgba(117, 232, 225, 0.2);
          color: var(--v-cyan);
          display: grid;
          place-items: center;
          background: rgba(117, 232, 225, 0.055);
        }

        .activity-warning {
          color: #e9b86c;
          border-color: rgba(233, 184, 108, 0.2);
          background: rgba(233, 184, 108, 0.055);
        }

        .activity-text strong {
          font-size: 10px;
          font-weight: 500;
          display: block;
        }

        .activity-text p {
          margin: 5px 0 0;
          color: #758389;
          font-size: 9px;
          line-height: 1.5;
        }

        .activity-camera {
          color: #819095;
          font: 8px "DM Mono", monospace;
        }

        .selected-camera {
          padding: 18px;
        }

        .selected-camera-label {
          color: var(--v-cyan);
          font: 8px "DM Mono", monospace;
          letter-spacing: 1.3px;
        }

        .selected-camera h3 {
          font-size: 17px;
          font-weight: 600;
          margin: 10px 0 4px;
        }

        .selected-camera-location {
          font-size: 10px;
          color: #78868a;
        }

        .selected-camera-coords {
          font: 8px "DM Mono", monospace;
          color: #829196;
          margin-top: 15px;
          padding: 10px;
          background: #10181c;
          border: 1px solid var(--v-border);
        }

        .selected-camera-info {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 9px;
          margin-top: 15px;
        }

        .selected-info-cell {
          padding: 11px;
          border: 1px solid var(--v-border);
          background: #10171b;
        }

        .selected-info-cell span {
          display: block;
          font: 7px "DM Mono", monospace;
          color: #758389;
          letter-spacing: 0.5px;
        }

        .selected-info-cell strong {
          display: block;
          font: 15px "DM Mono", monospace;
          margin-top: 7px;
        }

        .selected-camera-actions {
          display: flex;
          gap: 8px;
          margin-top: 15px;
        }

        .selected-camera-actions button {
          flex: 1;
          min-height: 35px;
          border: 1px solid var(--v-border);
          background: #121a1f;
          color: #b5c1c1;
          font: 8px "DM Mono", monospace;
          cursor: pointer;
          transition: 0.2s;
        }

        .selected-camera-actions button:hover {
          color: var(--v-cyan);
          border-color: var(--v-cyan);
        }

        .vision-disclaimer {
          margin-top: 23px;
          border: 1px solid rgba(117, 232, 225, 0.14);
          background: rgba(117, 232, 225, 0.035);
          padding: 13px 15px;
          display: flex;
          align-items: center;
          gap: 11px;
          color: #8a9a9e;
          font-size: 9px;
          line-height: 1.6;
        }

        .vision-disclaimer svg {
          color: var(--v-cyan);
          flex-shrink: 0;
        }

        .vision-disclaimer strong {
          color: #c4d2d2;
          font-weight: 500;
        }

        .vision-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding-top: 24px;
          margin-top: 25px;
          border-top: 1px solid var(--v-border);
          color: #536166;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.7px;
        }

        .vision-footer span:last-child {
          color: #75858a;
        }

        .vision-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: rgba(0, 0, 0, 0.75);
          display: grid;
          place-items: center;
          padding: 20px;
          backdrop-filter: blur(6px);
        }

        .vision-modal {
          width: min(480px, 100%);
          background: #0d1418;
          border: 1px solid rgba(117, 232, 225, 0.2);
          box-shadow: 0 25px 100px rgba(0, 0, 0, 0.6);
          padding: 25px;
        }

        .vision-modal-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .vision-modal-top span {
          color: var(--v-cyan);
          font: 8px "DM Mono", monospace;
          letter-spacing: 1.5px;
        }

        .vision-modal h2 {
          font-size: 22px;
          margin: 20px 0 8px;
        }

        .vision-modal p {
          color: #8c999c;
          font-size: 11px;
          line-height: 1.7;
        }

        .vision-modal-actions {
          display: flex;
          gap: 10px;
          margin-top: 23px;
        }

        .vision-modal-actions button {
          flex: 1;
          height: 39px;
          border: 1px solid var(--v-border);
          background: #141d21;
          color: #c4d0d0;
          font: 8px "DM Mono", monospace;
          cursor: pointer;
        }

        .vision-modal-actions button.confirm {
          background: var(--v-cyan);
          color: #071112;
          border-color: var(--v-cyan);
        }

        @keyframes trackingPulse {
          0%, 100% {
            opacity: 0.8;
          }
          50% {
            opacity: 1;
          }
        }

        @media (max-width: 1150px) {
          .vision-topbar {
            padding: 0 22px;
          }

          .vision-nav a {
            padding: 0 8px;
            font-size: 9px;
          }

          .vision-content {
            padding-left: 22px;
            padding-right: 22px;
          }
        }

        @media (max-width: 900px) {
          .vision-nav {
            display: none;
          }

          .vision-metrics {
            grid-template-columns: repeat(2, 1fr);
          }

          .vision-bottom-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 620px) {
          .vision-topbar {
            height: 64px;
            padding: 0 15px;
          }

          .vision-brand {
            min-width: 0;
          }

          .vision-system-state {
            display: none;
          }

          .vision-content {
            padding: 25px 14px 40px;
          }

          .vision-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .vision-heading-actions {
            width: 100%;
          }

          .vision-heading-actions button {
            flex: 1;
          }

          .vision-feed-grid {
            grid-template-columns: 1fr;
          }

          .vision-section-header {
            align-items: flex-start;
            flex-direction: column;
            gap: 13px;
          }

          .vision-section-tools {
            width: 100%;
          }

          .vision-search {
            flex: 1;
            width: auto;
          }

          .vision-metrics {
            gap: 8px;
          }

          .vision-metric {
            padding: 13px;
          }

          .metric-value {
            font-size: 25px;
          }

          .activity-row {
            grid-template-columns: 56px 23px 1fr;
          }

          .activity-camera {
            display: none;
          }

          .vision-footer {
            flex-direction: column;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .vision-page *,
          .vision-page *::before,
          .vision-page *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <header className="vision-topbar">
        <Link href="/" className="vision-brand">
          <div className="vision-brand-icon">
            <Crosshair size={22} strokeWidth={1.5} />
          </div>
          <div>
            <div className="vision-brand-name">
              AEON<span>.</span>
            </div>
            <div className="vision-brand-subtitle">
              URBAN INTELLIGENCE
            </div>
          </div>
        </Link>

        <nav className="vision-nav">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={item.href === "/vision" ? "active" : ""}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="vision-top-right">
          <div className="vision-system-state">
            <i />
            DEMO ENVIRONMENT
          </div>
          <button
            className="vision-icon-button"
            title="Refresh dashboard"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </header>

      <div className="vision-content">
        <div className="vision-breadcrumb">
          OPERATIONS <ChevronRight size={11} /> VISION NETWORK
        </div>

        <section className="vision-heading">
          <div>
            <div className="vision-eyebrow">
              COMPUTER VISION INFRASTRUCTURE
            </div>
            <h1>
              Vision <span>Network.</span>
            </h1>
            <p>
              Centralised visual intelligence across Bengaluru's urban
              surveillance network. Monitor camera activity, inspect
              detection events and observe object-tracking operations.
            </p>
          </div>

          <div className="vision-heading-actions">
            <button
              className="vision-button"
              onClick={() => setShowControls(true)}
            >
              <SlidersHorizontal size={14} />
              CONTROLS
            </button>
            <button
              className="vision-button"
              onClick={handleRunAnalysis}
              disabled={isAnalyzing}
            >
              <Zap size={14} />
              {isAnalyzing ? "ANALYZING..." : "RUN AI ANALYSIS"}
            </button>
            <button
              className="vision-button vision-button-primary"
              onClick={() => setShowActivity(!showActivity)}
            >
              <Activity size={14} />
              {showActivity ? "HIDE ACTIVITY" : "SHOW ACTIVITY"}
            </button>
          </div>
        </section>

        {analysisStatus && (
          <div
            style={{
              marginBottom: "14px",
              padding: "10px 14px",
              border: "1px solid var(--v-border)",
              background: "#10181d",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <span>{analysisStatus}</span>
            <Link href="/incidents" style={{ color: "var(--v-cyan)", textDecoration: "underline" }}>
              OPEN INCIDENTS -&gt;
            </Link>
          </div>
        )}

        <section
          style={{
            marginBottom: "16px",
            padding: "16px 18px",
            border: "1px solid var(--v-border)",
            background: "#0d151a",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "12px",
            }}
          >
            <div>
              <div style={{ fontSize: "12px", fontWeight: 600, letterSpacing: "0.06em" }}>
                LIVE JUDGE UPLOAD ? CRASH MOMENT DETECTION
              </div>
              <div style={{ fontSize: "11px", color: "#87969a", marginTop: "3px" }}>
                Upload a video clip to detect car crash candidates and capture the exact crash-moment snapshot.
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="*/*"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] ?? null;
                  setUploadError(null);
                  setUploadResult(null);
                  setUploadFile(chosen);
                }}
                style={{ display: "none" }}
              />
              <button
                type="button"
                className="vision-button"
                onClick={() => {
                  setUploadError(null);
                  fileInputRef.current?.click();
                }}
                style={{ position: "relative", zIndex: 5 }}
              >
                CHOOSE VIDEO FILE
              </button>
              <span style={{ fontSize: "12px", color: "#cdd8dc" }}>
                {uploadFile ? uploadFile.name : "No file chosen"}
              </span>
              <button
                type="button"
                className="vision-button vision-button-primary"
                onClick={handleUploadDetect}
                disabled={isUploadingDetect || !uploadFile}
              >
                {isUploadingDetect ? "DETECTING..." : "DETECT CRASH FROM VIDEO"}
              </button>
            </div>
          </div>

          {uploadError && (
            <div style={{ fontSize: "12px", color: "#ff7b7b", marginBottom: "10px" }}>
              {uploadError}
            </div>
          )}

          {uploadResult && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "16px",
                alignItems: "start",
                paddingTop: "12px",
                borderTop: "1px solid var(--v-border)",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: 700, marginBottom: "8px" }}>
                  {uploadResult.crash_detected ? "CRASH DETECTED" : "NO CRASH DETECTED"}
                </div>
                <div style={{ fontSize: "12px", lineHeight: 1.7, color: "#c2cfd4" }}>
                  <div>File: {uploadResult.filename}</div>
                  <div>Moment: {String(uploadResult.moment)}</div>
                  <div>Confidence: {uploadResult.confidence_pct}%</div>
                  <div>Correlated Candidates: {uploadResult.candidates_count}</div>
                  {uploadResult.crash_detected && uploadResult.incident_type && (
                    <div>
                      Incident Type:{" "}
                      {uploadResult.incident_type === "solo_spin_roll_crash"
                        ? "Solo Spin / Rollover Crash"
                        : uploadResult.incident_type === "solo_barrier_or_deflection_crash"
                        ? "Solo Barrier / Deflection Crash"
                        : uploadResult.incident_type === "solo_overspeed_crash"
                        ? "Solo Overspeed Crash"
                        : "Multi-Object Collision"}
                    </div>
                  )}
                  {uploadResult.crash_detected &&
                    uploadResult.crash_signals &&
                    uploadResult.crash_signals.length > 0 && (
                      <div>Signals: {uploadResult.crash_signals.join(", ")}</div>
                    )}
                </div>
                {uploadResult.crash_detected && (
                  <div
                    style={{
                      marginTop: "12px",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <select
                      value={alertChannel}
                      onChange={(e) => setAlertChannel(e.target.value)}
                      className="vision-filter"
                      aria-label="Emergency notification channel"
                    >
                      <option value="CONTROL_ROOM_DESK">CONTROL ROOM DESK</option>
                      <option value="AMBULANCE_DISPATCH">AMBULANCE DISPATCH</option>
                      <option value="TRAFFIC_POLICE_UNIT">TRAFFIC POLICE UNIT</option>
                    </select>
                    <button
                      type="button"
                      className="vision-button vision-button-primary"
                      onClick={handleSendEmergencyAlert}
                      disabled={isSendingAlert}
                    >
                      {isSendingAlert ? "DISPATCHING..." : "DISPATCH EMERGENCY ALERT"}
                    </button>
                    {alertStatus && (
                      <div style={{ width: "100%", fontSize: "11px", color: "#75e8e1", marginTop: "4px" }}>
                        {alertStatus}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div>
                <div style={{ fontSize: "11px", color: "#87969a", marginBottom: "6px" }}>
                  CRASH MOMENT SCREENSHOT
                </div>
                <img
                  src={snapshotBust ? `${uploadResult.screenshot_url}?t=${snapshotBust}` : uploadResult.screenshot_url}
                  alt={`Crash moment frame for ${uploadResult.filename}`}
                  style={{
                    width: "100%",
                    maxHeight: "300px",
                    objectFit: "contain",
                    border: "1px solid var(--v-border)",
                    background: "#070b0e",
                  }}
                />
              </div>
            </div>
          )}
        </section>

        <section className="vision-metrics">
          <div className="vision-metric">
            <div className="metric-top">
              CAMERA NETWORK
              <Camera size={15} className="metric-icon" />
            </div>
            <div className="metric-value">{cameras.length}</div>
            <div className="metric-bottom">
              REGISTERED CAMERAS
              <span className="metric-trend">
                <ArrowUpRight size={11} /> NETWORK
              </span>
            </div>
          </div>

          <div className="vision-metric">
            <div className="metric-top">
              ACTIVE CAMERAS
              <Radio size={15} className="metric-icon" />
            </div>
            <div className="metric-value">{onlineCount}</div>
            <div className="metric-bottom">
              CURRENTLY ONLINE
              <span className="metric-trend">
                <CircleDot size={9} /> {Math.round((onlineCount / cameras.length) * 100)}%
              </span>
            </div>
          </div>

          <div className="vision-metric">
            <div className="metric-top">
              TRACKED OBJECTS
              <ScanLine size={15} className="metric-icon" />
            </div>
            <div className="metric-value">{totalObjects}</div>
            <div className="metric-bottom">
              DEMO TRACKING COUNTER
              <span className="metric-trend">SIMULATED</span>
            </div>
          </div>

          <div className="vision-metric">
            <div className="metric-top">
              DETECTION EVENTS
              <Zap size={15} className="metric-icon" />
            </div>
            <div className="metric-value">{totalDetections}</div>
            <div className="metric-bottom">
              DEMO EVENT COUNTER
              <span className="metric-trend">SIMULATED</span>
            </div>
          </div>
        </section>

        <section>
          <div className="vision-section-header">
            <div className="vision-section-title">
              <div>
                <Layers3 size={16} />
              </div>
              <div>
                <h2>Camera Monitoring Grid</h2>
                <p>VISUAL NETWORK · {filteredCameras.length} CAMERAS DISPLAYED</p>
              </div>
            </div>

            <div className="vision-section-tools">
              <div className="vision-search">
                <Search size={13} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search cameras..."
                />
              </div>

              <select
                className="vision-filter"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="ALL">ALL CAMERAS</option>
                <option value="ONLINE">ONLINE</option>
                <option value="STANDBY">STANDBY</option>
              </select>
            </div>
          </div>

          <div className="vision-feed-grid">
            {filteredCameras.map((camera) => (
              <CameraFeed
                key={camera.id}
                camera={camera}
                selected={selectedCamera === camera.id}
                onSelect={() => setSelectedCamera(camera.id)}
              />
            ))}
          </div>

          {filteredCameras.length === 0 && (
            <div className="vision-panel" style={{ padding: 35, textAlign: "center" }}>
              <Search size={24} color="#75e8e1" />
              <p style={{ color: "#879599", fontSize: 11 }}>
                No cameras match your search.
              </p>
            </div>
          )}
        </section>

        <div className="vision-bottom-grid">
          {showActivity && (
            <section className="vision-panel">
              <div className="vision-panel-header">
                <div>
                  <h3>Detection Activity</h3>
                  <p>RECENT DEMONSTRATION EVENTS</p>
                </div>
                <span className="vision-mono" style={{ color: "#75e8e1", fontSize: 8 }}>
                  ACTIVITY LOG
                </span>
              </div>

              <div className="vision-panel-content">
                {activityItems.map((item, index) => (
                  <div className="activity-row" key={index}>
                    <div className="activity-time">{item.time}</div>
                    <div
                      className={`activity-symbol ${
                        item.type === "WARNING" ? "activity-warning" : ""
                      }`}
                    >
                      {item.type === "WARNING" ? (
                        <AlertTriangle size={12} />
                      ) : (
                        <Activity size={12} />
                      )}
                    </div>
                    <div className="activity-text">
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                    </div>
                    <div className="activity-camera">{item.camera}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="vision-panel">
            <div className="vision-panel-header">
              <div>
                <h3>Camera Intelligence</h3>
                <p>SELECTED CAMERA OVERVIEW</p>
              </div>
              <Eye size={15} color="#75e8e1" />
            </div>

            {selected && (
              <div className="selected-camera">
                <div className="selected-camera-label">
                  {selected.id} · {selected.zone}
                </div>

                <h3>{selected.name}</h3>
                <div className="selected-camera-location">
                  {selected.location}, Bengaluru
                </div>

                <div className="selected-camera-coords">
                  {selected.coordinates}
                </div>

                <div className="selected-camera-info">
                  <div className="selected-info-cell">
                    <span>NETWORK STATUS</span>
                    <strong
                      style={{
                        color:
                          selected.status === "ONLINE"
                            ? "#75e8e1"
                            : "#e6b86e",
                        fontSize: 11,
                      }}
                    >
                      {selected.status}
                    </strong>
                  </div>

                  <div className="selected-info-cell">
                    <span>SIGNAL STRENGTH</span>
                    <strong>
                      {selected.signal ? `${selected.signal}%` : "—"}
                    </strong>
                  </div>

                  <div className="selected-info-cell">
                    <span>TRACKED OBJECTS</span>
                    <strong>{selected.objects}</strong>
                  </div>

                  <div className="selected-info-cell">
                    <span>DETECTION EVENTS</span>
                    <strong>{selected.detections}</strong>
                  </div>
                </div>

                <div className="selected-camera-actions">
                  <button
                    onClick={() => setExpandedCamera(true)}
                  >
                    <Maximize2 size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />
                    INSPECT CAMERA
                  </button>

                  <button
                    onClick={() => toggleCamera(selected.id)}
                  >
                    <Radio size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />
                    {selected.status === "ONLINE" ? "STOP FEED" : "START FEED"}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="vision-disclaimer">
          <ShieldCheck size={17} />
          <div>
            <strong>DEMONSTRATION ENVIRONMENT.</strong>{" "}
            Camera previews, detection counters, tracking overlays and
            activity events currently use simulated data. No municipal
            CCTV feeds are connected and no live AI collision detection
            is currently running.
          </div>
        </div>

        <footer className="vision-footer">
          <span>AEON · URBAN INTELLIGENCE NETWORK</span>
          <span>SEE. DETECT. RESPOND. · BENGALURU, INDIA</span>
        </footer>
      </div>

      {showControls && (
        <div
          className="vision-modal-backdrop"
          onClick={() => setShowControls(false)}
        >
          <div
            className="vision-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="vision-modal-top">
              <span>NETWORK CONFIGURATION</span>
              <button
                className="vision-icon-button"
                onClick={() => setShowControls(false)}
              >
                <X size={15} />
              </button>
            </div>

            <h2>Camera Controls</h2>
            <p>
              Manage the demonstration camera network. These controls
              change local interface state only; they do not connect to
              or control real CCTV hardware.
            </p>

            {cameras.map((camera) => (
              <div
                key={camera.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 0",
                  borderBottom: "1px solid rgba(255,255,255,.07)",
                }}
              >
                <div>
                  <div style={{ fontSize: 11 }}>{camera.name}</div>
                  <div className="vision-mono" style={{ color: "#77858a", fontSize: 8, marginTop: 4 }}>
                    {camera.id} · {camera.status}
                  </div>
                </div>

                <button
                  className="vision-button"
                  onClick={() => toggleCamera(camera.id)}
                >
                  {camera.status === "ONLINE" ? "STOP" : "START"}
                </button>
              </div>
            ))}

            <div className="vision-modal-actions">
              <button onClick={() => setShowControls(false)}>
                CLOSE
              </button>
              <button
                className="confirm"
                onClick={() => {
                  setCameras(initialCameras);
                  setShowControls(false);
                }}
              >
                RESET DEMO NETWORK
              </button>
            </div>
          </div>
        </div>
      )}

      {expandedCamera && selected && (
        <div
          className="vision-modal-backdrop"
          onClick={() => setExpandedCamera(false)}
        >
          <div
            className="vision-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="vision-modal-top">
              <span>CAMERA INTELLIGENCE INSPECTOR</span>
              <button
                className="vision-icon-button"
                onClick={() => setExpandedCamera(false)}
              >
                <X size={15} />
              </button>
            </div>

            <h2>{selected.name}</h2>
            <p>
              {selected.id} · {selected.location} · {selected.status}
            </p>

            <div className="selected-camera-coords">
              {selected.coordinates}
            </div>

            <p>
              This camera currently displays a simulated preview. The
              real video ingestion and AI processing pipeline will be
              integrated in a later development phase.
            </p>

            <div className="vision-modal-actions">
              <button onClick={() => setExpandedCamera(false)}>
                CLOSE INSPECTOR
              </button>
              <button
                className="confirm"
                onClick={() => {
                  setExpandedCamera(false);
                  setShowControls(true);
                }}
              >
                CAMERA CONTROLS
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}