"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Crosshair,
  Download,
  Gauge,
  MapPin,
  Radio,
  Shield,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const API_BASE = process.env.NEXT_PUBLIC_AEON_API_URL || "http://127.0.0.1:8000";

const navItems = [
  { label: "Command Centre", href: "/command" },
  { label: "Vision Network", href: "/vision" },
  { label: "Incident Registry", href: "/incidents" },
  { label: "City Intelligence Map", href: "/map" },
  { label: "Urban Insights", href: "/analytics" },
];

const trendData = [
  { time: "06:00", incidents: 2, verified: 1 },
  { time: "07:00", incidents: 5, verified: 3 },
  { time: "08:00", incidents: 9, verified: 6 },
  { time: "09:00", incidents: 7, verified: 5 },
  { time: "10:00", incidents: 4, verified: 3 },
  { time: "11:00", incidents: 6, verified: 4 },
  { time: "12:00", incidents: 11, verified: 8 },
  { time: "13:00", incidents: 8, verified: 6 },
  { time: "14:00", incidents: 6, verified: 4 },
  { time: "15:00", incidents: 10, verified: 7 },
  { time: "16:00", incidents: 14, verified: 9 },
  { time: "17:00", incidents: 12, verified: 8 },
  { time: "18:00", incidents: 16, verified: 11 },
  { time: "19:00", incidents: 9, verified: 6 },
];

const categoryData = [
  { name: "Vehicle collisions", value: 38, color: "#ff626d" },
  { name: "Motorcycle falls", value: 27, color: "#e7ba74" },
  { name: "Pedestrian incidents", value: 19, color: "#75e8e1" },
  { name: "Road obstruction", value: 11, color: "#8f9de8" },
  { name: "Other events", value: 5, color: "#7c898e" },
];

const zoneData = [
  { zone: "Marathahalli", incidents: 42 },
  { zone: "Silk Board", incidents: 36 },
  { zone: "Hebbal", incidents: 29 },
  { zone: "Indiranagar", incidents: 24 },
  { zone: "MG Road", incidents: 18 },
];

const weeklyData = [
  { day: "MON", incidents: 28 },
  { day: "TUE", incidents: 35 },
  { day: "WED", incidents: 31 },
  { day: "THU", incidents: 42 },
  { day: "FRI", incidents: 49 },
  { day: "SAT", incidents: 37 },
  { day: "SUN", incidents: 22 },
];

const zones = [
  {
    rank: "01",
    name: "Marathahalli Junction",
    area: "East Bengaluru",
    count: 42,
    level: "HIGH",
    width: "100%",
  },
  {
    rank: "02",
    name: "Silk Board Junction",
    area: "South-East Bengaluru",
    count: 36,
    level: "HIGH",
    width: "85%",
  },
  {
    rank: "03",
    name: "Hebbal Flyover",
    area: "North Bengaluru",
    count: 29,
    level: "ELEVATED",
    width: "69%",
  },
  {
    rank: "04",
    name: "Indiranagar 100ft",
    area: "Central-East Bengaluru",
    count: 24,
    level: "ELEVATED",
    width: "57%",
  },
  {
    rank: "05",
    name: "MG Road Crossing",
    area: "Central Bengaluru",
    count: 18,
    level: "MODERATE",
    width: "43%",
  },
];

const performanceData = [
  { label: "AI candidates generated", value: "186", detail: "SIMULATED EVENTS" },
  { label: "Operator verified", value: "142", detail: "76.3% OF CANDIDATES" },
  { label: "False positives", value: "21", detail: "OPERATOR REJECTED" },
  { label: "Resolved incidents", value: "119", detail: "CLOSED RECORDS" },
];

function MetricCard({
  label,
  value,
  foot,
  icon,
  change,
  negative = false,
}: {
  label: string;
  value: string;
  foot: string;
  icon: React.ReactNode;
  change: string;
  negative?: boolean;
}) {
  return (
    <div className="ui-metric">
      <div className="ui-metric-top">
        <span>{label}</span>
        {icon}
      </div>
      <div className="ui-metric-value">{value}</div>
      <div className="ui-metric-bottom">
        <span className={negative ? "ui-change negative" : "ui-change"}>
          {negative ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
          {change}
        </span>
        <span>{foot}</span>
      </div>
    </div>
  );
}

function useLiveSummary() {

  const [liveSummary, setLiveSummary] = useState<{
    total_incidents?: number;
    pending_review?: number;
    verified?: number;
    false_positives?: number;
    average_confidence?: number;
  } | null>(null);
  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/summary`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setLiveSummary(d);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return liveSummary;
}

export default function UrbanInsightsPage() {
  const [period, setPeriod] = useState("24 HOURS");
  const liveSummary = useLiveSummary();

  return (
    <main className="urban-insights">
      <style jsx global>{`
        .urban-insights {
          --ui-bg: #080b0e;
          --ui-panel: #0d1317;
          --ui-panel2: #111a1f;
          --ui-border: rgba(255, 255, 255, 0.085);
          --ui-cyan: #75e8e1;
          --ui-muted: #7d8a8e;
          --ui-text: #edf2f3;
          min-height: 100vh;
          background: var(--ui-bg);
          color: var(--ui-text);
          font-family: var(--sans, "Space Grotesk", sans-serif);
        }

        .urban-insights * {
          box-sizing: border-box;
        }

        .ui-mono {
          font-family: "DM Mono", monospace;
        }

        .ui-topbar {
          height: 76px;
          padding: 0 34px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--ui-border);
          background: rgba(8, 11, 14, 0.97);
          position: relative;
          z-index: 10;
        }

        .ui-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          text-decoration: none;
          color: inherit;
          min-width: 215px;
        }

        .ui-brand-icon {
          width: 39px;
          height: 39px;
          border: 1px solid rgba(117, 232, 225, 0.35);
          background: rgba(117, 232, 225, 0.05);
          color: var(--ui-cyan);
          display: grid;
          place-items: center;
        }

        .ui-brand-name {
          font-size: 19px;
          font-weight: 700;
          letter-spacing: 1.4px;
          line-height: 1;
        }

        .ui-brand-name span {
          color: var(--ui-cyan);
        }

        .ui-brand-subtitle {
          color: var(--ui-muted);
          font: 8px "DM Mono", monospace;
          letter-spacing: 2px;
          margin-top: 5px;
        }

        .ui-nav {
          display: flex;
          height: 100%;
          align-items: center;
          gap: 3px;
        }

        .ui-nav a {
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

        .ui-nav a:hover,
        .ui-nav a.active {
          color: var(--ui-cyan);
          border-bottom-color: var(--ui-cyan);
          background: rgba(117, 232, 225, 0.035);
        }

        .ui-top-state {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #91a1a2;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.8px;
        }

        .ui-top-state i {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--ui-cyan);
          box-shadow: 0 0 10px rgba(117, 232, 225, 0.7);
        }

        .ui-main {
          padding: 28px 34px 40px;
          max-width: 1800px;
          margin: 0 auto;
        }

        .ui-breadcrumb {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #68777b;
          font: 8px "DM Mono", monospace;
          letter-spacing: 1px;
          margin-bottom: 20px;
        }

        .ui-breadcrumb span {
          color: var(--ui-cyan);
        }

        .ui-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 25px;
        }

        .ui-eyebrow {
          display: flex;
          align-items: center;
          gap: 9px;
          color: var(--ui-cyan);
          font: 8px "DM Mono", monospace;
          letter-spacing: 2px;
          margin-bottom: 11px;
        }

        .ui-eyebrow::before {
          content: "";
          height: 1px;
          width: 18px;
          background: var(--ui-cyan);
        }

        .ui-heading h1 {
          margin: 0;
          font-size: clamp(29px, 4vw, 40px);
          letter-spacing: -1.7px;
          font-weight: 600;
        }

        .ui-heading h1 span {
          color: var(--ui-cyan);
        }

        .ui-heading p {
          color: var(--ui-muted);
          font-size: 11px;
          line-height: 1.6;
          margin: 10px 0 0;
          max-width: 560px;
        }

        .ui-heading-actions {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .ui-period {
          position: relative;
        }

        .ui-period select {
          appearance: none;
          background: #111a1f;
          color: #c1cece;
          border: 1px solid var(--ui-border);
          padding: 11px 32px 11px 12px;
          font: 8px "DM Mono", monospace;
          outline: 0;
          cursor: pointer;
        }

        .ui-period svg {
          position: absolute;
          right: 10px;
          top: 10px;
          pointer-events: none;
          color: var(--ui-cyan);
        }

        .ui-export {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(117, 232, 225, 0.08);
          color: var(--ui-cyan);
          border: 1px solid rgba(117, 232, 225, 0.24);
          padding: 11px 13px;
          font: 8px "DM Mono", monospace;
          cursor: pointer;
        }

        .ui-metrics {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 11px;
          margin-bottom: 13px;
        }

        .ui-metric {
          background: linear-gradient(140deg, #11191e, #0c1115);
          border: 1px solid var(--ui-border);
          padding: 17px;
          min-width: 0;
        }

        .ui-metric-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: #87969a;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.6px;
        }

        .ui-metric-top svg {
          color: var(--ui-cyan);
          width: 16px;
          height: 16px;
        }

        .ui-metric-value {
          font-size: 30px;
          font-weight: 600;
          letter-spacing: -1.5px;
          margin-top: 12px;
        }

        .ui-metric-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          margin-top: 10px;
          color: #748287;
          font: 7px "DM Mono", monospace;
        }

        .ui-change {
          display: flex;
          align-items: center;
          gap: 3px;
          color: #8de0ae;
        }

        .ui-change.negative {
          color: #ff858b;
        }

        .ui-grid-main {
          display: grid;
          grid-template-columns: minmax(0, 1.75fr) minmax(280px, 0.9fr);
          gap: 12px;
          margin-top: 12px;
        }

        .ui-panel {
          border: 1px solid var(--ui-border);
          background: var(--ui-panel);
          min-width: 0;
        }

        .ui-panel-header {
          min-height: 58px;
          padding: 13px 16px;
          border-bottom: 1px solid var(--ui-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .ui-panel-heading {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ui-panel-heading > svg {
          color: var(--ui-cyan);
          width: 16px;
          height: 16px;
        }

        .ui-panel-heading h2 {
          margin: 0;
          font-size: 11px;
          font-weight: 600;
        }

        .ui-panel-heading p {
          margin: 4px 0 0;
          color: #748287;
          font: 7px "DM Mono", monospace;
          letter-spacing: 0.5px;
        }

        .ui-panel-tag {
          color: var(--ui-cyan);
          font: 7px "DM Mono", monospace;
          letter-spacing: 0.8px;
          white-space: nowrap;
        }

        .ui-chart-area {
          height: 280px;
          padding: 16px 13px 12px 2px;
        }

        .ui-tooltip {
          background: #101b20;
          border: 1px solid rgba(117, 232, 225, 0.25);
          padding: 10px;
          color: #eaf2f2;
          font: 8px "DM Mono", monospace;
        }

        .ui-tooltip p {
          margin: 0 0 6px;
          color: var(--ui-cyan);
        }

        .ui-category-content {
          padding: 16px;
        }

        .ui-donut-wrap {
          height: 180px;
          position: relative;
        }

        .ui-donut-centre {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          pointer-events: none;
        }

        .ui-donut-centre strong {
          font-size: 27px;
          letter-spacing: -1px;
        }

        .ui-donut-centre span {
          color: #7e8d91;
          font: 7px "DM Mono", monospace;
          letter-spacing: 1px;
          margin-top: 4px;
        }

        .ui-category-legend {
          display: flex;
          flex-direction: column;
          gap: 11px;
          margin-top: 12px;
        }

        .ui-category-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          color: #aab7b8;
          font-size: 9px;
        }

        .ui-category-name {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .ui-category-name i {
          width: 7px;
          height: 7px;
          border-radius: 50%;
        }

        .ui-category-row strong {
          font: 9px "DM Mono", monospace;
          color: #dce5e5;
        }

        .ui-grid-secondary {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.85fr);
          gap: 12px;
          margin-top: 12px;
        }

        .ui-zone-list {
          padding: 7px 16px 13px;
        }

        .ui-zone {
          padding: 12px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.055);
        }

        .ui-zone:last-child {
          border-bottom: 0;
        }

        .ui-zone-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .ui-zone-identity {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .ui-zone-rank {
          color: #627278;
          font: 9px "DM Mono", monospace;
        }

        .ui-zone-name {
          font-size: 10px;
          font-weight: 500;
        }

        .ui-zone-area {
          color: #718085;
          font-size: 8px;
          margin-top: 4px;
        }

        .ui-zone-count {
          text-align: right;
          color: #e2ebeb;
          font: 12px "DM Mono", monospace;
        }

        .ui-zone-count small {
          display: block;
          margin-top: 3px;
          color: #738287;
          font-size: 6px;
        }

        .ui-zone-bar {
          height: 3px;
          background: #1b292e;
          margin: 10px 0 0 28px;
          overflow: hidden;
        }

        .ui-zone-bar span {
          display: block;
          height: 100%;
          background: linear-gradient(90deg, #3b9997, #75e8e1);
        }

        .ui-weekly-chart {
          height: 240px;
          padding: 16px 12px 12px 0;
        }

        .ui-performance {
          margin-top: 12px;
        }

        .ui-performance-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
        }

        .ui-performance-item {
          padding: 19px;
          border-right: 1px solid var(--ui-border);
        }

        .ui-performance-item:last-child {
          border-right: 0;
        }

        .ui-performance-item span {
          color: #859398;
          font: 7px "DM Mono", monospace;
          letter-spacing: 0.5px;
        }

        .ui-performance-item strong {
          display: block;
          font-size: 26px;
          margin-top: 9px;
          font-weight: 600;
        }

        .ui-performance-item small {
          display: block;
          margin-top: 5px;
          color: #718085;
          font: 7px "DM Mono", monospace;
        }

        .ui-bottom-strip {
          margin-top: 12px;
          padding: 14px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          background: rgba(117, 232, 225, 0.035);
          border: 1px solid rgba(117, 232, 225, 0.13);
          color: #93a2a3;
          font-size: 9px;
          line-height: 1.6;
        }

        .ui-bottom-strip strong {
          color: #d7e3e3;
          font-weight: 500;
        }

        .ui-bottom-icon {
          color: var(--ui-cyan);
          flex-shrink: 0;
        }

        .ui-footer {
          display: flex;
          justify-content: space-between;
          padding-top: 22px;
          margin-top: 22px;
          border-top: 1px solid var(--ui-border);
          color: #657378;
          font: 8px "DM Mono", monospace;
          letter-spacing: 0.6px;
        }

        @media (max-width: 1200px) {
          .ui-topbar {
            padding: 0 20px;
          }

          .ui-nav a {
            padding: 0 7px;
            font-size: 9px;
          }

          .ui-main {
            padding-left: 20px;
            padding-right: 20px;
          }
        }

        @media (max-width: 950px) {
          .ui-nav {
            display: none;
          }

          .ui-grid-main,
          .ui-grid-secondary {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 620px) {
          .ui-topbar {
            height: 65px;
            padding: 0 14px;
          }

          .ui-brand {
            min-width: 0;
          }

          .ui-top-state {
            font-size: 7px;
          }

          .ui-main {
            padding: 22px 13px 35px;
          }

          .ui-heading {
            flex-direction: column;
            align-items: flex-start;
          }

          .ui-heading-actions {
            width: 100%;
          }

          .ui-period,
          .ui-period select,
          .ui-export {
            flex: 1;
          }

          .ui-metrics {
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
          }

          .ui-metric {
            padding: 12px;
          }

          .ui-metric-value {
            font-size: 25px;
          }

          .ui-metric-bottom {
            flex-wrap: wrap;
          }

          .ui-chart-area {
            height: 240px;
          }

          .ui-performance-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .ui-performance-item:nth-child(2) {
            border-right: 0;
          }

          .ui-performance-item:nth-child(-n + 2) {
            border-bottom: 1px solid var(--ui-border);
          }

          .ui-performance-item {
            padding: 14px;
          }

          .ui-bottom-strip {
            align-items: flex-start;
          }

          .ui-footer {
            flex-direction: column;
            gap: 9px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .urban-insights *,
          .urban-insights *::before,
          .urban-insights *::after {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <header className="ui-topbar">
        <Link href="/" className="ui-brand">
          <div className="ui-brand-icon">
            <Crosshair size={22} strokeWidth={1.5} />
          </div>
          <div>
            <div className="ui-brand-name">
              AEON<span>.</span>
            </div>
            <div className="ui-brand-subtitle">URBAN INTELLIGENCE</div>
          </div>
        </Link>

        <nav className="ui-nav">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={item.href === "/analytics" ? "active" : ""}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ui-top-state">
          <i />
          DEMO ENVIRONMENT
        </div>
      </header>

      <div className="ui-main">
        <div className="ui-breadcrumb">
          INTELLIGENCE <span>/</span> URBAN INSIGHTS
        </div>

        <section className="ui-heading">
          <div>
            <div className="ui-eyebrow">CITYWIDE INCIDENT INTELLIGENCE</div>
            <h1>
              Urban <span>Insights.</span>
            </h1>
            <p>
              Understand incident patterns, monitor network performance
              and explore Bengaluru's urban safety landscape.
            </p>
          </div>

          <div className="ui-heading-actions">
            <div className="ui-period">
              <select
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                aria-label="Analytics period"
              >
                <option>24 HOURS</option>
                <option>7 DAYS</option>
                <option>30 DAYS</option>
              </select>
              <ChevronDown size={12} />
            </div>

            <button
              className="ui-export"
              onClick={() => window.print()}
            >
              <Download size={13} />
              EXPORT VIEW
            </button>
          </div>
        </section>

        <section className="ui-metrics">
          <MetricCard
            label="TOTAL INCIDENTS"
            value={liveSummary?.total_incidents !== undefined ? String(liveSummary.total_incidents) : "186"}
            foot="RECORDED EVENTS"
            icon={<AlertTriangle />}
            change="+12.4%"
          />
          <MetricCard
            label="VERIFICATION RATE"
            value={
              liveSummary?.total_incidents
                ? `${(((liveSummary.verified ?? 0) / liveSummary.total_incidents) * 100).toFixed(1)}%`
                : "76.3%"
            }
            foot="OPERATOR CONFIRMED"
            icon={<CheckCircle2 />}
            change="+4.8%"
          />
          <MetricCard
            label="AVG. RESPONSE TIME"
            value="04:32"
            foot="DEMO WORKFLOW METRIC"
            icon={<Clock3 />}
            change="-8.2%"
            negative
          />
          <MetricCard
            label="ACTIVE CAMERAS"
            value="04 / 05"
            foot="SIMULATED NETWORK"
            icon={<Camera />}
            change="80% ONLINE"
          />
        </section>

        <section className="ui-grid-main">
          <div className="ui-panel">
            <div className="ui-panel-header">
              <div className="ui-panel-heading">
                <TrendingUp />
                <div>
                  <h2>Incident Activity</h2>
                  <p>HOURLY INCIDENT CANDIDATES AND VERIFIED EVENTS</p>
                </div>
              </div>
              <span className="ui-panel-tag">TRAFFIC ANALYSIS</span>
            </div>

            <div className="ui-chart-area">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="incidentGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#75e8e1" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#75e8e1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="verifiedGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8f9de8" stopOpacity={0.16} />
                      <stop offset="100%" stopColor="#8f9de8" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="rgba(255,255,255,0.055)"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="time"
                    stroke="#647378"
                    tick={{ fill: "#849296", fontSize: 8 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    stroke="#647378"
                    tick={{ fill: "#849296", fontSize: 8 }}
                    axisLine={false}
                    tickLine={false}
                    width={25}
                  />

                  <Tooltip
                    contentStyle={{
                      background: "#101b20",
                      border: "1px solid rgba(117,232,225,0.25)",
                      fontSize: 9,
                    }}
                    labelStyle={{ color: "#75e8e1" }}
                  />

                  <Area
                    type="monotone"
                    dataKey="incidents"
                    name="Incident candidates"
                    stroke="#75e8e1"
                    strokeWidth={2}
                    fill="url(#incidentGradient)"
                  />

                  <Area
                    type="monotone"
                    dataKey="verified"
                    name="Verified incidents"
                    stroke="#8f9de8"
                    strokeWidth={1.6}
                    fill="url(#verifiedGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="ui-panel">
            <div className="ui-panel-header">
              <div className="ui-panel-heading">
                <Activity />
                <div>
                  <h2>Incident Composition</h2>
                  <p>CATEGORY DISTRIBUTION</p>
                </div>
              </div>
              <span className="ui-panel-tag">186 EVENTS</span>
            </div>

            <div className="ui-category-content">
              <div className="ui-donut-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={78}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "#101b20",
                        border: "1px solid rgba(117,232,225,0.25)",
                        fontSize: 9,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="ui-donut-centre">
                  <strong>186</strong>
                  <span>TOTAL EVENTS</span>
                </div>
              </div>

              <div className="ui-category-legend">
                {categoryData.map((item) => (
                  <div className="ui-category-row" key={item.name}>
                    <div className="ui-category-name">
                      <i style={{ background: item.color }} />
                      {item.name}
                    </div>
                    <strong>{item.value}%</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="ui-grid-secondary">
          <div className="ui-panel">
            <div className="ui-panel-header">
              <div className="ui-panel-heading">
                <MapPin />
                <div>
                  <h2>High-Activity Zones</h2>
                  <p>RANKED BY RECORDED DEMO INCIDENT VOLUME</p>
                </div>
              </div>
              <Link
                href="/map"
                className="ui-panel-tag"
                style={{ textDecoration: "none" }}
              >
                OPEN CITY MAP ↗
              </Link>
            </div>

            <div className="ui-zone-list">
              {zones.map((zone) => (
                <div className="ui-zone" key={zone.rank}>
                  <div className="ui-zone-top">
                    <div className="ui-zone-identity">
                      <span className="ui-zone-rank">{zone.rank}</span>
                      <div>
                        <div className="ui-zone-name">{zone.name}</div>
                        <div className="ui-zone-area">{zone.area}</div>
                      </div>
                    </div>

                    <div className="ui-zone-count">
                      {zone.count}
                      <small>EVENTS</small>
                    </div>
                  </div>

                  <div className="ui-zone-bar">
                    <span style={{ width: zone.width }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="ui-panel">
            <div className="ui-panel-header">
              <div className="ui-panel-heading">
                <BarChart3 />
                <div>
                  <h2>Weekly Incident Volume</h2>
                  <p>DEMO WEEKLY DISTRIBUTION</p>
                </div>
              </div>
              <span className="ui-panel-tag">7 DAYS</span>
            </div>

            <div className="ui-weekly-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.055)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    stroke="#647378"
                    tick={{ fill: "#849296", fontSize: 8 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#647378"
                    tick={{ fill: "#849296", fontSize: 8 }}
                    axisLine={false}
                    tickLine={false}
                    width={25}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#101b20",
                      border: "1px solid rgba(117,232,225,0.25)",
                      fontSize: 9,
                    }}
                  />
                  <Bar
                    dataKey="incidents"
                    name="Recorded events"
                    fill="#75e8e1"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={27}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <section className="ui-panel ui-performance">
          <div className="ui-panel-header">
            <div className="ui-panel-heading">
              <Gauge />
              <div>
                <h2>Detection & Response Performance</h2>
                <p>HUMAN-IN-THE-LOOP OPERATIONS METRICS</p>
              </div>
            </div>
            <span className="ui-panel-tag">DEMO DATA</span>
          </div>

          <div className="ui-performance-grid">
            {performanceData.map((item) => (
              <div className="ui-performance-item" key={item.label}>
                <span>{item.label.toUpperCase()}</span>
                <strong>{item.value}</strong>
                <small>{item.detail}</small>
              </div>
            ))}
          </div>
        </section>

        <div className="ui-bottom-strip">
          <Shield size={17} className="ui-bottom-icon" />
          <div>
            <strong>ANALYTICS DATA NOTICE.</strong>{" "}
            All metrics, trends, percentages and zone rankings on this
            dashboard are predefined demonstration data. They are not
            verified Bengaluru accident statistics or measurements from
            a deployed AI system.
          </div>
          <Zap size={17} className="ui-bottom-icon" />
        </div>

        <footer className="ui-footer">
          <span>AEON · URBAN INTELLIGENCE NETWORK</span>
          <span>SEE. DETECT. RESPOND. · BENGALURU, INDIA</span>
        </footer>
      </div>
    </main>
  );
}