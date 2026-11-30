"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Bell,
  Camera,
  Check,
  ChevronRight,
  Crosshair,
  Gauge,
  Lock,
  Radio,
  Save,
  Settings2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  User,
  Zap,
} from "lucide-react";

const navigation = [
  { label: "Command Centre", href: "/command" },
  { label: "Vision Network", href: "/vision" },
  { label: "Incident Registry", href: "/incidents" },
  { label: "City Intelligence Map", href: "/map" },
  { label: "Urban Insights", href: "/analytics" },
];

const sections = [
  { id: "general", label: "General", icon: Settings2, description: "Platform configuration" },
  { id: "cameras", label: "Camera Network", icon: Camera, description: "Camera registration" },
  { id: "ai", label: "AI Intelligence", icon: Sparkles, description: "Detection parameters" },
  { id: "alerts", label: "Emergency Alerts", icon: Bell, description: "Notification preferences" },
  { id: "operator", label: "Operator Preferences", icon: User, description: "Workspace preferences" },
  { id: "security", label: "Security", icon: Shield, description: "Access and sessions" },
];

const cameraList = [
  { id: "CAM-001", name: "Marathahalli Junction", zone: "East Bengaluru", status: "ONLINE" },
  { id: "CAM-002", name: "Indiranagar 100ft", zone: "Central-East", status: "ONLINE" },
  { id: "CAM-003", name: "MG Road Crossing", zone: "Central Bengaluru", status: "ONLINE" },
  { id: "CAM-004", name: "Hebbal Flyover", zone: "North Bengaluru", status: "ONLINE" },
  { id: "CAM-005", name: "Silk Board Junction", zone: "South-East Bengaluru", status: "STANDBY" },
];

const initialSettings = {
  confidence: 70,
  collision: true,
  motorcycle: true,
  pedestrian: true,
  fire: true,
  obstruction: true,
  sound: true,
  desktop: true,
  criticalOnly: false,
  autoRefresh: true,
  compactMode: false,
  confirmation: true,
  sessionTimeout: "30",
  escalationDelay: "5",
};

type SettingsState = typeof initialSettings;

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`st-toggle ${checked ? "on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="st-setting-row">
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <div className="st-setting-control">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("general");
  const [settings, setSettings] = useState<SettingsState>(initialSettings);
  const [saved, setSaved] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [enabledCameras, setEnabledCameras] = useState<string[]>([
    "CAM-001",
    "CAM-002",
    "CAM-003",
    "CAM-004",
  ]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("aeon_system_settings");
      if (stored) {
        setSettings({ ...initialSettings, ...JSON.parse(stored) });
      }

      const storedCameras = localStorage.getItem("aeon_enabled_cameras");
      if (storedCameras) {
        setEnabledCameras(JSON.parse(storedCameras));
      }
    } catch {
      // Continue with defaults if browser storage is unavailable.
    }

    setLoaded(true);
  }, []);

  function updateSetting<K extends keyof SettingsState>(
    key: K,
    value: SettingsState[K],
  ) {
    setSettings((previous) => ({ ...previous, [key]: value }));
    setSaved(false);
  }

  function saveSettings() {
    localStorage.setItem("aeon_system_settings", JSON.stringify(settings));
    localStorage.setItem("aeon_enabled_cameras", JSON.stringify(enabledCameras));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  }

  function toggleCamera(id: string) {
    setEnabledCameras((previous) =>
      previous.includes(id)
        ? previous.filter((camera) => camera !== id)
        : [...previous, id],
    );
    setSaved(false);
  }

  const activeCameraCount = enabledCameras.length;

  return (
    <main className="aeon-settings">
      <style jsx global>{`
        .aeon-settings {
          --s-bg: #080b0e;
          --s-panel: #0d1317;
          --s-panel2: #111a1f;
          --s-border: rgba(255,255,255,.085);
          --s-cyan: #75e8e1;
          --s-muted: #7d8a8e;
          --s-text: #edf2f3;
          min-height: 100vh;
          background: var(--s-bg);
          color: var(--s-text);
          font-family: var(--sans, "Space Grotesk", sans-serif);
        }

        .aeon-settings * { box-sizing: border-box; }

        .st-topbar {
          height: 76px;
          padding: 0 34px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--s-border);
          background: rgba(8,11,14,.97);
          position: relative;
          z-index: 10;
        }

        .st-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          color: inherit;
          min-width: 215px;
        }

        .st-brand-icon {
          width: 39px;
          height: 39px;
          border: 1px solid rgba(117,232,225,.35);
          background: rgba(117,232,225,.05);
          color: var(--s-cyan);
          display: grid;
          place-items: center;
        }

        .st-brand-name {
          font-size: 19px;
          font-weight: 700;
          letter-spacing: 1.4px;
          line-height: 1;
        }

        .st-brand-name span { color: var(--s-cyan); }

        .st-brand-subtitle {
          color: var(--s-muted);
          font: 8px "DM Mono", monospace;
          letter-spacing: 2px;
          margin-top: 5px;
        }

        .st-nav {
          display: flex;
          height: 100%;
          align-items: center;
          gap: 3px;
        }

        .st-nav a {
          display: flex;
          align-items: center;
          height: 100%;
          padding: 0 10px;
          color: #7f8c91;
          text-decoration: none;
          font-size: 9px;
          border-bottom: 2px solid transparent;
          white-space: nowrap;
          transition: .2s;
        }

        .st-nav a:hover,
        .st-nav a.active {
          color: var(--s-cyan);
          border-bottom-color: var(--s-cyan);
          background: rgba(117,232,225,.035);
        }

        .st-environment {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #91a1a2;
          font: 8px "DM Mono", monospace;
          letter-spacing: .8px;
        }

        .st-environment i {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--s-cyan);
          box-shadow: 0 0 10px rgba(117,232,225,.7);
        }

        .st-main {
          max-width: 1600px;
          padding: 28px 34px 45px;
          margin: auto;
        }

        .st-breadcrumb {
          color: #718085;
          font: 8px "DM Mono", monospace;
          letter-spacing: 1px;
          margin-bottom: 20px;
        }

        .st-breadcrumb span { color: var(--s-cyan); }

        .st-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 26px;
        }

        .st-eyebrow {
          color: var(--s-cyan);
          font: 8px "DM Mono", monospace;
          letter-spacing: 2px;
          margin-bottom: 11px;
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .st-eyebrow:before {
          content: "";
          width: 18px;
          height: 1px;
          background: var(--s-cyan);
        }

        .st-heading h1 {
          margin: 0;
          font-size: clamp(30px,4vw,40px);
          letter-spacing: -1.7px;
          font-weight: 600;
        }

        .st-heading h1 span { color: var(--s-cyan); }

        .st-heading p {
          margin: 10px 0 0;
          color: var(--s-muted);
          font-size: 11px;
          line-height: 1.6;
        }

        .st-save {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 39px;
          padding: 0 15px;
          border: 1px solid rgba(117,232,225,.3);
          background: rgba(117,232,225,.09);
          color: var(--s-cyan);
          font: 8px "DM Mono", monospace;
          cursor: pointer;
          transition: .2s;
          white-space: nowrap;
        }

        .st-save:hover {
          background: rgba(117,232,225,.16);
          border-color: var(--s-cyan);
        }

        .st-layout {
          display: grid;
          grid-template-columns: 255px minmax(0,1fr);
          gap: 13px;
          align-items: start;
        }

        .st-sidebar {
          border: 1px solid var(--s-border);
          background: var(--s-panel);
          padding: 10px;
        }

        .st-sidebar-label {
          color: #68777b;
          font: 7px "DM Mono", monospace;
          letter-spacing: 1.4px;
          padding: 11px 9px 13px;
        }

        .st-section-button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 12px 10px;
          margin-bottom: 3px;
          border: 1px solid transparent;
          background: transparent;
          color: #879599;
          text-align: left;
          cursor: pointer;
          transition: .2s;
        }

        .st-section-button:hover {
          background: rgba(255,255,255,.025);
          color: #dce5e5;
        }

        .st-section-button.active {
          background: rgba(117,232,225,.065);
          border-color: rgba(117,232,225,.15);
          color: var(--s-cyan);
        }

        .st-section-button > svg {
          width: 16px;
          height: 16px;
          flex-shrink: 0;
        }

        .st-section-text { flex: 1; min-width: 0; }

        .st-section-text strong {
          display: block;
          font-size: 10px;
          font-weight: 500;
        }

        .st-section-text small {
          display: block;
          margin-top: 4px;
          color: #68777b;
          font-size: 8px;
        }

        .st-sidebar-status {
          border-top: 1px solid var(--s-border);
          margin-top: 12px;
          padding: 16px 9px 8px;
        }

        .st-sidebar-status span {
          display: block;
          color: #748287;
          font: 7px "DM Mono", monospace;
          letter-spacing: .8px;
        }

        .st-sidebar-status strong {
          display: flex;
          align-items: center;
          gap: 7px;
          margin-top: 10px;
          font-size: 10px;
          font-weight: 500;
          color: var(--s-cyan);
        }

        .st-sidebar-status strong i {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--s-cyan);
        }

        .st-content {
          min-width: 0;
          border: 1px solid var(--s-border);
          background: var(--s-panel);
        }

        .st-content-header {
          padding: 21px 23px;
          border-bottom: 1px solid var(--s-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .st-content-header h2 {
          margin: 0;
          font-size: 15px;
          font-weight: 600;
        }

        .st-content-header p {
          color: var(--s-muted);
          font-size: 9px;
          margin: 6px 0 0;
        }

        .st-content-header > span {
          color: var(--s-cyan);
          font: 7px "DM Mono", monospace;
          letter-spacing: 1px;
        }

        .st-content-body { padding: 5px 23px 22px; }

        .st-group-label {
          padding: 20px 0 10px;
          color: var(--s-cyan);
          font: 8px "DM Mono", monospace;
          letter-spacing: 1.2px;
        }

        .st-setting-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          min-height: 74px;
          border-bottom: 1px solid rgba(255,255,255,.055);
          padding: 13px 0;
        }

        .st-setting-row:last-child { border-bottom: 0; }

        .st-setting-row h3 {
          margin: 0;
          color: #d9e3e3;
          font-size: 10px;
          font-weight: 500;
        }

        .st-setting-row p {
          margin: 5px 0 0;
          color: #78868b;
          font-size: 9px;
          line-height: 1.5;
        }

        .st-setting-control {
          display: flex;
          align-items: center;
          gap: 9px;
          flex-shrink: 0;
        }

        .st-value {
          color: var(--s-cyan);
          font: 9px "DM Mono", monospace;
        }

        .st-toggle {
          width: 36px;
          height: 20px;
          padding: 2px;
          border: 1px solid #35444a;
          border-radius: 20px;
          background: #1a2429;
          cursor: pointer;
          transition: .2s;
        }

        .st-toggle span {
          display: block;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #849194;
          transition: .2s;
        }

        .st-toggle.on {
          background: rgba(117,232,225,.22);
          border-color: rgba(117,232,225,.5);
        }

        .st-toggle.on span {
          transform: translateX(16px);
          background: var(--s-cyan);
          box-shadow: 0 0 8px rgba(117,232,225,.5);
        }

        .st-input, .st-select {
          background: #111a1f;
          border: 1px solid var(--s-border);
          color: #dbe5e5;
          padding: 9px 11px;
          font: 9px "DM Mono", monospace;
          outline: none;
          min-width: 120px;
        }

        .st-input:focus, .st-select:focus {
          border-color: rgba(117,232,225,.5);
        }

        .st-input:disabled {
          color: #7a898d;
          cursor: not-allowed;
        }

        .st-info-box {
          display: flex;
          align-items: flex-start;
          gap: 11px;
          padding: 13px 14px;
          border: 1px solid rgba(117,232,225,.15);
          background: rgba(117,232,225,.035);
          margin-top: 17px;
          color: #89999c;
          font-size: 9px;
          line-height: 1.6;
        }

        .st-info-box svg {
          color: var(--s-cyan);
          flex-shrink: 0;
          margin-top: 1px;
        }

        .st-info-box strong { color: #d3dfdf; font-weight: 500; }

        .st-camera-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 15px 0;
          border-bottom: 1px solid rgba(255,255,255,.055);
        }

        .st-camera-identity {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .st-camera-icon {
          width: 35px;
          height: 35px;
          display: grid;
          place-items: center;
          color: var(--s-cyan);
          background: rgba(117,232,225,.06);
          border: 1px solid rgba(117,232,225,.15);
        }

        .st-camera-identity strong {
          display: block;
          font-size: 10px;
          font-weight: 500;
        }

        .st-camera-identity small {
          display: block;
          color: #78868b;
          font-size: 8px;
          margin-top: 5px;
        }

        .st-camera-status {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #8de0ae;
          font: 7px "DM Mono", monospace;
        }

        .st-camera-status i {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: currentColor;
        }

        .st-camera-status.standby { color: #e7ba74; }

        .st-category-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          padding: 12px 0;
        }

        .st-category {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 13px;
          background: #111a1f;
          border: 1px solid var(--s-border);
        }

        .st-category span {
          color: #c4d0d0;
          font-size: 9px;
        }

        .st-range {
          width: 180px;
          accent-color: var(--s-cyan);
          cursor: pointer;
        }

        .st-security-card {
          padding: 17px;
          margin-top: 16px;
          background: #111a1f;
          border: 1px solid var(--s-border);
        }

        .st-security-card h3 {
          margin: 0;
          font-size: 11px;
          font-weight: 500;
        }

        .st-security-card p {
          color: var(--s-muted);
          font-size: 9px;
          line-height: 1.6;
          margin: 8px 0 0;
        }

        .st-security-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 13px 0;
          border-bottom: 1px solid rgba(255,255,255,.055);
          color: #89999c;
          font-size: 9px;
        }

        .st-security-row strong {
          color: #dce5e5;
          font: 9px "DM Mono", monospace;
        }

        .st-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 14px;
          padding: 14px 17px;
          border: 1px solid var(--s-border);
          background: #0c1216;
          color: #77868b;
          font: 8px "DM Mono", monospace;
        }

        .st-bottom span { color: var(--s-cyan); }

        .st-footer {
          display: flex;
          justify-content: space-between;
          padding-top: 22px;
          margin-top: 22px;
          border-top: 1px solid var(--s-border);
          color: #657378;
          font: 8px "DM Mono", monospace;
          letter-spacing: .6px;
        }

        @media(max-width:1100px) {
          .st-topbar { padding: 0 20px; }
          .st-nav a { padding: 0 6px; font-size: 8px; }
          .st-main { padding-left: 20px; padding-right: 20px; }
          .st-layout { grid-template-columns: 225px minmax(0,1fr); }
        }

        @media(max-width:850px) {
          .st-nav { display: none; }
          .st-layout { grid-template-columns: 1fr; }
          .st-sidebar {
            display: grid;
            grid-template-columns: repeat(3,1fr);
            gap: 5px;
          }
          .st-sidebar-label, .st-sidebar-status { display: none; }
          .st-section-button { margin: 0; }
        }

        @media(max-width:600px) {
          .st-topbar { height: 65px; padding: 0 14px; }
          .st-brand { min-width: 0; }
          .st-environment { font-size: 7px; }
          .st-main { padding: 22px 13px 35px; }
          .st-heading { flex-direction: column; align-items: flex-start; }
          .st-save { width: 100%; }
          .st-sidebar { grid-template-columns: repeat(2,1fr); }
          .st-section-button { padding: 10px 7px; }
          .st-section-text strong { font-size: 9px; }
          .st-section-text small { font-size: 7px; }
          .st-content-header { padding: 16px; }
          .st-content-body { padding: 5px 16px 18px; }
          .st-setting-row { align-items: flex-start; gap: 10px; }
          .st-setting-row p { max-width: 220px; }
          .st-setting-control { padding-top: 2px; }
          .st-input, .st-select { min-width: 95px; max-width: 120px; }
          .st-range { width: 110px; }
          .st-category-grid { grid-template-columns: 1fr; }
          .st-footer { flex-direction: column; gap: 9px; }
        }

        @media(prefers-reduced-motion:reduce) {
          .aeon-settings *, .aeon-settings *:before, .aeon-settings *:after {
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>

      <header className="st-topbar">
        <Link href="/" className="st-brand">
          <div className="st-brand-icon">
            <Crosshair size={22} strokeWidth={1.5} />
          </div>
          <div>
            <div className="st-brand-name">AEON<span>.</span></div>
            <div className="st-brand-subtitle">URBAN INTELLIGENCE</div>
          </div>
        </Link>

        <nav className="st-nav">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="st-environment">
          <i />
          SYSTEM CONFIGURATION
        </div>
      </header>

      <div className="st-main">
        <div className="st-breadcrumb">
          SYSTEM <span>/</span> CONFIGURATION
        </div>

        <section className="st-heading">
          <div>
            <div className="st-eyebrow">PLATFORM CONTROL CENTRE</div>
            <h1>System <span>Settings.</span></h1>
            <p>
              Configure AEON's detection preferences, camera network,
              operator experience and notification workflows.
            </p>
          </div>

          <button className="st-save" onClick={saveSettings}>
            {saved ? <Check size={14} /> : <Save size={14} />}
            {saved ? "SETTINGS SAVED" : "SAVE CONFIGURATION"}
          </button>
        </section>

        <div className="st-layout">
          <aside className="st-sidebar">
            <div className="st-sidebar-label">CONFIGURATION MODULES</div>

            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <button
                  key={section.id}
                  className={`st-section-button ${
                    activeSection === section.id ? "active" : ""
                  }`}
                  onClick={() => setActiveSection(section.id)}
                >
                  <Icon />
                  <div className="st-section-text">
                    <strong>{section.label}</strong>
                    <small>{section.description}</small>
                  </div>
                  <ChevronRight size={13} />
                </button>
              );
            })}

            <div className="st-sidebar-status">
              <span>PLATFORM STATUS</span>
              <strong><i /> OPERATIONAL</strong>
            </div>
          </aside>

          <section className="st-content">
            {activeSection === "general" && (
              <>
                <div className="st-content-header">
                  <div>
                    <h2>General Configuration</h2>
                    <p>Platform identity and environment information.</p>
                  </div>
                  <span>MODULE 01 / 06</span>
                </div>

                <div className="st-content-body">
                  <div className="st-group-label">PLATFORM IDENTITY</div>

                  <SettingRow title="Platform name" description="Primary system identifier.">
                    <span className="st-value">AEON</span>
                  </SettingRow>

                  <SettingRow title="Platform description" description="Urban emergency intelligence network.">
                    <span className="st-value">SEE. DETECT. RESPOND.</span>
                  </SettingRow>

                  <SettingRow title="Operating region" description="Primary geographical deployment area.">
                    <span className="st-value">BENGALURU, INDIA</span>
                  </SettingRow>

                  <SettingRow title="Environment" description="Current application environment.">
                    <span className="st-value">DEVELOPMENT / DEMO</span>
                  </SettingRow>

                  <div className="st-group-label">PLATFORM BEHAVIOUR</div>

                  <SettingRow title="Automatic dashboard refresh" description="Enable periodic interface refresh preferences.">
                    <Toggle checked={settings.autoRefresh} onChange={(v) => updateSetting("autoRefresh", v)} />
                  </SettingRow>

                  <SettingRow title="Operator confirmation" description="Require operator review before emergency workflow approval.">
                    <Toggle checked={settings.confirmation} onChange={(v) => updateSetting("confirmation", v)} />
                  </SettingRow>

                  <div className="st-info-box">
                    <Shield size={16} />
                    <div><strong>Human-in-the-loop protection.</strong> AI-generated incidents remain candidates until an authorised operator reviews them. This setting is a local preference and does not change external emergency integrations.</div>
                  </div>
                </div>
              </>
            )}

            {activeSection === "cameras" && (
              <>
                <div className="st-content-header">
                  <div>
                    <h2>Camera Network</h2>
                    <p>Manage the demonstration camera registry and local visibility preferences.</p>
                  </div>
                  <span>MODULE 02 / 06</span>
                </div>

                <div className="st-content-body">
                  <div className="st-group-label">REGISTERED CAMERA DEVICES · 05</div>

                  {cameraList.map((camera) => (
                    <div className="st-camera-card" key={camera.id}>
                      <div className="st-camera-identity">
                        <div className="st-camera-icon"><Camera size={16} /></div>
                        <div>
                          <strong>{camera.name}</strong>
                          <small>{camera.id} · {camera.zone}</small>
                        </div>
                      </div>

                      <div className="st-setting-control">
                        <span className={`st-camera-status ${camera.status === "STANDBY" ? "standby" : ""}`}>
                          <i /> {camera.status}
                        </span>
                        <Toggle
                          checked={enabledCameras.includes(camera.id)}
                          onChange={() => toggleCamera(camera.id)}
                        />
                      </div>
                    </div>
                  ))}

                  <div className="st-info-box">
                    <Camera size={16} />
                    <div><strong>{activeCameraCount} camera entries enabled.</strong> These switches save local display preferences only. They do not connect to, start, or stop physical cameras or live video streams.</div>
                  </div>
                </div>
              </>
            )}

            {activeSection === "ai" && (
              <>
                <div className="st-content-header">
                  <div>
                    <h2>AI Intelligence</h2>
                    <p>Configure proposed AI detection preferences and incident categories.</p>
                  </div>
                  <span>MODULE 03 / 06</span>
                </div>

                <div className="st-content-body">
                  <div className="st-group-label">DETECTION PARAMETERS</div>

                  <SettingRow
                    title="Detection confidence threshold"
                    description="Minimum model confidence preference for candidate events."
                  >
                    <div className="st-setting-control">
                      <input
                        className="st-range"
                        type="range"
                        min="10"
                        max="99"
                        value={settings.confidence}
                        onChange={(e) => updateSetting("confidence", Number(e.target.value))}
                      />
                      <span className="st-value">{settings.confidence}%</span>
                    </div>
                  </SettingRow>

                  <div className="st-group-label">INCIDENT CATEGORIES</div>

                  <div className="st-category-grid">
                    {[
                      ["Vehicle collisions", "collision"],
                      ["Motorcycle falls", "motorcycle"],
                      ["Pedestrian incidents", "pedestrian"],
                      ["Fire and smoke", "fire"],
                      ["Road obstruction", "obstruction"],
                    ].map(([label, key]) => (
                      <div className="st-category" key={key}>
                        <span>{label}</span>
                        <Toggle
                          checked={settings[key as keyof SettingsState] as boolean}
                          onChange={(v) => updateSetting(key as keyof SettingsState, v as never)}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="st-info-box">
                    <Sparkles size={16} />
                    <div><strong>AI engine configuration is not connected yet.</strong> These values are saved as preferences in your browser. They will become active model parameters once the AEON detection backend is integrated.</div>
                  </div>
                </div>
              </>
            )}

            {activeSection === "alerts" && (
              <>
                <div className="st-content-header">
                  <div>
                    <h2>Emergency Alerts</h2>
                    <p>Configure notification preferences and response escalation settings.</p>
                  </div>
                  <span>MODULE 04 / 06</span>
                </div>

                <div className="st-content-body">
                  <div className="st-group-label">OPERATOR NOTIFICATIONS</div>

                  <SettingRow title="Sound notifications" description="Preference for audible incident alerts.">
                    <Toggle checked={settings.sound} onChange={(v) => updateSetting("sound", v)} />
                  </SettingRow>

                  <SettingRow title="Desktop notifications" description="Preference for browser-based notification alerts.">
                    <Toggle checked={settings.desktop} onChange={(v) => updateSetting("desktop", v)} />
                  </SettingRow>

                  <SettingRow title="Critical events only" description="Limit notification preference to high-priority events.">
                    <Toggle checked={settings.criticalOnly} onChange={(v) => updateSetting("criticalOnly", v)} />
                  </SettingRow>

                  <div className="st-group-label">RESPONSE WORKFLOW</div>

                  <SettingRow title="Escalation delay" description="Proposed delay before an incident is marked for escalation.">
                    <select className="st-select" value={settings.escalationDelay} onChange={(e) => updateSetting("escalationDelay", e.target.value)}>
                      <option value="2">2 minutes</option>
                      <option value="5">5 minutes</option>
                      <option value="10">10 minutes</option>
                      <option value="15">15 minutes</option>
                    </select>
                  </SettingRow>

                  <div className="st-info-box">
                    <AlertTriangle size={16} />
                    <div><strong>No emergency messages are sent from this page.</strong> Actual notifications to emergency services require authorised integrations, approved recipients and verified delivery mechanisms. These controls currently store local preferences only.</div>
                  </div>
                </div>
              </>
            )}

            {activeSection === "operator" && (
              <>
                <div className="st-content-header">
                  <div>
                    <h2>Operator Preferences</h2>
                    <p>Customise the AEON command workspace experience.</p>
                  </div>
                  <span>MODULE 05 / 06</span>
                </div>

                <div className="st-content-body">
                  <div className="st-group-label">WORKSPACE DISPLAY</div>

                  <SettingRow title="Compact interface" description="Preference for a denser dashboard layout.">
                    <Toggle checked={settings.compactMode} onChange={(v) => updateSetting("compactMode", v)} />
                  </SettingRow>

                  <SettingRow title="Automatic dashboard refresh" description="Keep periodic refresh preference enabled.">
                    <Toggle checked={settings.autoRefresh} onChange={(v) => updateSetting("autoRefresh", v)} />
                  </SettingRow>

                  <SettingRow title="Incident confirmation" description="Require manual operator confirmation before response preparation.">
                    <Toggle checked={settings.confirmation} onChange={(v) => updateSetting("confirmation", v)} />
                  </SettingRow>

                  <div className="st-group-label">SESSION PREFERENCES</div>

                  <SettingRow title="Session timeout" description="Preferred inactivity timeout for the operator workspace.">
                    <select className="st-select" value={settings.sessionTimeout} onChange={(e) => updateSetting("sessionTimeout", e.target.value)}>
                      <option value="15">15 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="60">60 minutes</option>
                      <option value="120">2 hours</option>
                    </select>
                  </SettingRow>

                  <div className="st-info-box">
                    <User size={16} />
                    <div><strong>Operator workspace preferences.</strong> Display and session settings are stored locally. Authentication and actual session expiration are not implemented by these controls.</div>
                  </div>
                </div>
              </>
            )}

            {activeSection === "security" && (
              <>
                <div className="st-content-header">
                  <div>
                    <h2>Security & Access</h2>
                    <p>Platform security overview and access configuration.</p>
                  </div>
                  <span>MODULE 06 / 06</span>
                </div>

                <div className="st-content-body">
                  <div className="st-group-label">SYSTEM SECURITY</div>

                  <SettingRow title="Application environment" description="Current operating mode.">
                    <span className="st-value">DEVELOPMENT</span>
                  </SettingRow>

                  <SettingRow title="Authentication" description="Authentication service integration status.">
                    <span className="st-value">NOT CONNECTED</span>
                  </SettingRow>

                  <SettingRow title="Encrypted transport" description="HTTPS configuration depends on deployment environment.">
                    <span className="st-value">DEPLOYMENT DEPENDENT</span>
                  </SettingRow>

                  <SettingRow title="Session timeout preference" description="Selected local operator preference.">
                    <span className="st-value">{settings.sessionTimeout} MINUTES</span>
                  </SettingRow>

                  <div className="st-security-card">
                    <h3><Lock size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: 8, color: "#75e8e1" }} /> Security implementation status</h3>
                    <p>
                      AEON is currently operating as a local development
                      demonstration. Production deployment will require
                      authenticated operator accounts, role-based access,
                      secure credential storage, audit logging and
                      authorised infrastructure integrations.
                    </p>
                  </div>

                  <div className="st-info-box">
                    <Shield size={16} />
                    <div><strong>Security notice.</strong> This page displays implementation status. It does not configure authentication providers, change credentials or establish production security controls.</div>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="st-bottom">
          <span>AEON CONFIGURATION SYSTEM</span>
          <span>{loaded ? "LOCAL PREFERENCES INITIALISED" : "LOADING PREFERENCES..."}</span>
          <span>DEVELOPMENT ENVIRONMENT</span>
        </div>

        <footer className="st-footer">
          <span>AEON · URBAN INTELLIGENCE NETWORK</span>
          <span>SEE. DETECT. RESPOND. · BENGALURU, INDIA</span>
        </footer>
      </div>
    </main>
  );
}