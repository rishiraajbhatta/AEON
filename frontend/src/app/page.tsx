"use client";

import { motion } from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Crosshair,
  Eye,
  Globe2,
  Radio,
  ShieldCheck,
  Siren,
  Wifi,
} from "lucide-react";

const signals = [
  { label: "NETWORK STATUS", value: "OPERATIONAL", color: "green" },
  { label: "AI ENGINE", value: "STANDBY", color: "cyan" },
  { label: "REGION", value: "BENGALURU, IN", color: "white" },
];

const nodes = [
  { x: "17%", y: "29%" },
  { x: "35%", y: "17%" },
  { x: "51%", y: "39%" },
  { x: "73%", y: "22%" },
  { x: "82%", y: "54%" },
  { x: "62%", y: "72%" },
  { x: "31%", y: "68%" },
  { x: "13%", y: "78%" },
  { x: "43%", y: "49%" },
];

export default function Home() {
  return (
    <main className="aeon-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      {/* NAVIGATION */}
      <header className="topbar">
        <a href="/" className="brand">
          <div className="brand-symbol">
            <Crosshair size={22} strokeWidth={1.5} />
          </div>

          <div>
            <div className="brand-name">AEON<span>.</span></div>
            <div className="brand-subtitle">URBAN INTELLIGENCE</div>
          </div>
        </a>

        <div className="nav-center">
          <span className="nav-indicator" />
          BENGALURU NETWORK
          <span className="nav-divider">/</span>
          SYSTEM 01
        </div>

        <div className="nav-right">
          <div className="live-status">
            <span />
            SYSTEM ONLINE
          </div>

          <a href="#about" className="nav-link">
            EXPLORE <ArrowUpRight size={14} />
          </a>
        </div>
      </header>

      {/* MAIN HERO */}
      <section className="hero">
        <div className="hero-left">
          <motion.div
            className="eyebrow"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <span className="eyebrow-line" />
            THE NEXT GENERATION OF URBAN RESPONSE
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15 }}
          >
            SEE
            <br />
            THE <span className="outlined-text">UNSEEN.</span>
          </motion.h1>

          <motion.div
            className="hero-description"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
          >
            <div className="description-marker" />
            <p>
              Cities move fast. Emergencies happen faster.
              <br />
              AEON transforms urban surveillance into
              <br />
              intelligent incident awareness.
            </p>
          </motion.div>

          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <a href="/command" className="primary-button">
              ENTER COMMAND CENTRE
              <ArrowUpRight size={17} />
            </a>

            <a href="#about" className="secondary-button">
              DISCOVER AEON
              <ArrowDown size={15} />
            </a>
          </motion.div>

          <motion.div
            className="hero-footnote"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
          >
            <span>01</span>
            <div />
            AN INTELLIGENCE NETWORK FOR TOMORROW'S CITIES
          </motion.div>
        </div>

        {/* NETWORK VISUALISATION */}
        <motion.div
          className="network-stage"
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.25 }}
        >
          <div className="stage-label stage-label-top">
            <span>FIG 01 / NETWORK TOPOLOGY</span>
            <span>12.9716° N / 77.5946° E</span>
          </div>

          <div className="network-map">
            <div className="map-grid" />

            <svg
              className="network-lines"
              viewBox="0 0 600 600"
              preserveAspectRatio="none"
            >
              <path d="M100 170 L210 100 L310 230 L450 130 L500 330 L370 440 L180 410 L80 470 L310 230 L370 440" />
              <path d="M100 170 L180 410 M210 100 L450 130 M310 230 L500 330 M80 470 L370 440" />
              <path d="M210 100 L180 410 L500 330" className="line-secondary" />
            </svg>

            {nodes.map((node, index) => (
              <div
                key={index}
                className={`network-node node-${index + 1}`}
                style={{ left: node.x, top: node.y }}
              >
                <span className="node-pulse" />
                <span className="node-core" />
              </div>
            ))}

            <div className="network-center">
              <div className="center-ring ring-one" />
              <div className="center-ring ring-two" />
              <div className="center-core">
                <Crosshair size={28} strokeWidth={1.2} />
              </div>
            </div>

            <div className="map-coordinate coordinate-one">
              <span>CAM-07</span>
              <small>ACTIVE NODE</small>
            </div>

            <div className="map-coordinate coordinate-two">
              <span>BLR / 001</span>
              <small>CORE REGION</small>
            </div>

            <div className="map-scan" />
          </div>

          <div className="stage-label stage-label-bottom">
            <span>NETWORK VISUALISATION</span>
            <span className="cyan-text">● 09 NODES SIMULATED</span>
          </div>

          {/* FLOATING TELEMETRY */}
          <motion.div
            className="floating-card camera-card"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="floating-card-icon">
              <Camera size={17} />
            </div>
            <div>
              <span>CAMERA NETWORK</span>
              <strong>CONNECTED</strong>
            </div>
            <div className="mini-signal" />
          </motion.div>

          <motion.div
            className="floating-card ai-card"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            <div className="floating-card-icon ai-icon">
              <Activity size={17} />
            </div>
            <div>
              <span>INTELLIGENCE CORE</span>
              <strong>READY FOR INPUT</strong>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* SYSTEM STRIP */}
      <section className="system-strip">
        <div className="strip-heading">
          <span className="strip-dot" />
          SYSTEM OVERVIEW
        </div>

        {signals.map((signal) => (
          <div className="system-item" key={signal.label}>
            <span>{signal.label}</span>
            <strong className={`signal-${signal.color}`}>
              {signal.value}
            </strong>
          </div>
        ))}

        <div className="system-clock">
          <Globe2 size={15} />
          INDIA STANDARD TIME
        </div>
      </section>

      {/* CAPABILITIES */}
      <section className="capabilities" id="about">
        <div className="section-heading">
          <div>
            <span className="section-index">[ 001 — CAPABILITIES ]</span>
            <h2>
              FROM OBSERVATION
              <br />
              TO <span>INTELLIGENCE.</span>
            </h2>
          </div>

          <p>
            An integrated intelligence layer designed to identify critical
            urban events and support faster, more informed emergency response.
          </p>
        </div>

        <div className="capability-grid">
          <Capability
            number="01"
            icon={<Eye size={21} />}
            title="CONTINUOUS VISION"
            description="Analyse authorised surveillance footage and identify activity across monitored locations."
          />

          <Capability
            number="02"
            icon={<Crosshair size={21} />}
            title="AI DETECTION"
            description="Computer vision identifies potential collisions and unusual road incidents."
          />

          <Capability
            number="03"
            icon={<Siren size={21} />}
            title="RAPID RESPONSE"
            description="Verified incidents enter a coordinated alert and response tracking workflow."
          />

          <Capability
            number="04"
            icon={<ShieldCheck size={21} />}
            title="HUMAN OVERSIGHT"
            description="Operators review AI-generated incident alerts before real-world escalation."
          />
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-brand">
          AEON<span>.</span>
          <small>SEE. DETECT. RESPOND.</small>
        </div>

        <div className="footer-center">
          AUTONOMOUS EMERGENCY & OBSERVATION NETWORK
        </div>

        <div className="footer-right">
          BUILT FOR BENGALURU <span>© 2026</span>
        </div>
      </footer>
    </main>
  );
}

function Capability({
  number,
  icon,
  title,
  description,
}: {
  number: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <motion.article
      className="capability-card"
      whileHover={{ y: -7 }}
      transition={{ duration: 0.25 }}
    >
      <div className="capability-top">
        <span>{number} / 04</span>
        <div>{icon}</div>
      </div>

      <h3>{title}</h3>
      <p>{description}</p>

      <div className="capability-bottom">
        EXPLORE CAPABILITY <ArrowRight size={14} />
      </div>
    </motion.article>
  );
}