"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowLeft, ArrowUpRight, Bell, Check,
  CheckCircle2, ChevronRight, Clock3, Crosshair, Eye, Filter,
  MapPin, Radio, Search, Shield, Siren, X, Zap,
} from "lucide-react";

type IncidentStatus = "ACTIVE" | "VERIFYING" | "RESOLVED" | "REJECTED";
type ReviewState = "PENDING REVIEW" | "VERIFIED" | "FALSE POSITIVE" | "NEEDS REVIEW";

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
  camera: string;
  cameraName: string;
  objects: string[];
  review: ReviewState;
};

type SavedReview = {
  review: ReviewState;
  status: IncidentStatus;
  note: string;
  updatedAt: string;
};

const REVIEW_STORAGE_KEY = "aeon_incident_reviews";
const RESPONSE_STORAGE_KEY = "aeon_prepared_responses";

const initialIncidents: Incident[] = [
  {
    id: "AE-2026-0842",
    type: "Vehicle collision",
    location: "Outer Ring Road, Marathahalli",
    time: "16:42:08",
    confidence: 96,
    status: "ACTIVE",
    severity: "CRITICAL",
    coordinates: [77.6974, 12.9591],
    description: "Possible two-wheeler and passenger vehicle collision detected. Operator verification required.",
    camera: "CAM-001",
    cameraName: "Marathahalli Junction",
    objects: ["Passenger vehicle", "Two-wheeler", "Road users"],
    review: "PENDING REVIEW",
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
    description: "A possible motorcycle fall was detected. Post-event movement is being monitored.",
    camera: "CAM-002",
    cameraName: "Indiranagar 100ft",
    objects: ["Motorcycle", "Road user"],
    review: "NEEDS REVIEW",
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
    description: "Stationary object detected in the roadway. Potential traffic obstruction.",
    camera: "CAM-003",
    cameraName: "MG Road Crossing",
    objects: ["Stationary object", "Roadway"],
    review: "PENDING REVIEW",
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
    description: "Potential collision flagged for review. This demonstration incident has been marked resolved.",
    camera: "CAM-004",
    cameraName: "Hebbal Flyover",
    objects: ["Passenger vehicle", "Road users"],
    review: "VERIFIED",
  },
];

const filters = ["ALL", "ACTIVE", "VERIFYING", "RESOLVED", "REJECTED"] as const;

function getSavedResponses(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const saved = JSON.parse(localStorage.getItem(RESPONSE_STORAGE_KEY) || "[]");

    return Array.isArray(saved)
      ? saved.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function getSavedReviews(): Record<string, SavedReview> {
  if (typeof window === "undefined") return {};

  try {
    const saved = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || "{}");

    if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
      return {};
    }

    const validated: Record<string, SavedReview> = {};

    Object.entries(saved).forEach(([id, value]) => {
      if (!value || typeof value !== "object") return;

      const item = value as Partial<SavedReview>;

      if (
        typeof item.review !== "string" ||
        typeof item.status !== "string"
      ) {
        return;
      }

      validated[id] = {
        review: item.review as ReviewState,
        status: item.status as IncidentStatus,
        note: typeof item.note === "string" ? item.note : "",
        updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : "",
      };
    });

    return validated;
  } catch {
    return {};
  }
}

const API_BASE = process.env.NEXT_PUBLIC_AEON_API_URL || "http://127.0.0.1:8000";

async function syncReviewToBackend(
  incidentId: string,
  payload: { review: ReviewState; status: IncidentStatus; note: string }
): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/incidents/${encodeURIComponent(incidentId)}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // Fallback to localStorage when backend server is offline.
  }
}

async function logNotifyToBackend(
  incidentId: string,
  payload: { channel: string; note: string }
): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/incidents/${encodeURIComponent(incidentId)}/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // Fallback to localStorage when backend server is offline.
  }
}

function saveReviews(reviews: Record<string, SavedReview>) {
  try {
    localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(reviews));
    return true;
  } catch {
    return false;
  }
}

function saveResponses(responses: string[]) {
  try {
    localStorage.setItem(RESPONSE_STORAGE_KEY, JSON.stringify(responses));
    return true;
  } catch {
    return false;
  }
}

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>(initialIncidents);
  const [registryNotifications, setRegistryNotifications] = useState<
    Array<{ id: number; incident_id: string; channel: string; note: string; createdAt: string }>
  >([]);
  const [selectedId, setSelectedId] = useState(initialIncidents[0].id);
  const [filter, setFilter] = useState<(typeof filters)[number]>("ALL");
  const [query, setQuery] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [notice, setNotice] = useState("");
  const [showResponse, setShowResponse] = useState(false);
  const [preparedResponseIds, setPreparedResponseIds] = useState<string[]>([]);
  const [showEvidence, setShowEvidence] = useState(false);
  const [evidenceError, setEvidenceError] = useState(false);
  const [storageReady, setStorageReady] = useState(false);

  // Restore saved decisions/notes and hydrate live AI-engine candidates from FastAPI.
  useEffect(() => {
    let active = true;
    const loadRegistryNotifications = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/notifications?limit=25`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data?.notifications)) {
          setRegistryNotifications(data.notifications);
        }
      } catch {
        // Ignore transient network errors
      }
    };
    loadRegistryNotifications();
    const timer = setInterval(loadRegistryNotifications, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const savedResponses = getSavedResponses();
    const savedReviews = getSavedReviews();

    setPreparedResponseIds(savedResponses);

    const baseIncidents = initialIncidents.map((incident) => {
      const saved = savedReviews[incident.id];
      if (!saved) return incident;
      return {
        ...incident,
        review: saved.review,
        status: saved.status,
      };
    });

    setIncidents(baseIncidents);
    setReviewNote(savedReviews[baseIncidents[0]?.id]?.note ?? "");
    setStorageReady(true);

    let active = true;
    fetch(`${API_BASE}/api/incidents`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.incidents) || data.incidents.length === 0) {
          return;
        }
        const merged: Incident[] = data.incidents.map(
          (item: Partial<Incident> & { id: string; reviewNote?: string }) => {
            const saved = savedReviews[item.id];
            return {
              id: item.id,
              type: item.type ?? "Candidate signal",
              location: item.location ?? "Sampled input",
              time: item.time ?? "00:00:00",
              confidence: typeof item.confidence === "number" ? item.confidence : 75,
              status: (saved?.status ?? item.status ?? "ACTIVE") as IncidentStatus,
              severity: (item.severity ?? "HIGH") as Incident["severity"],
              coordinates:
                Array.isArray(item.coordinates) && item.coordinates.length === 2
                  ? [Number(item.coordinates[0]), Number(item.coordinates[1])]
                  : [77.5946, 12.9716],
              description: item.description ?? "Candidate signal for human review.",
              camera: item.camera ?? "AI-01",
              cameraName: item.cameraName ?? "Sample Clip",
              objects: Array.isArray(item.objects) ? item.objects : ["vehicle"],
              review: (saved?.review ?? item.review ?? "PENDING REVIEW") as ReviewState,
            };
          }
        );
        setIncidents(merged);
        setSelectedId((prev) => (merged.some((m) => m.id === prev) ? prev : merged[0].id));
        const firstNote = savedReviews[merged[0].id]?.note ?? data.incidents[0]?.reviewNote ?? "";
        setReviewNote(firstNote);
      })
      .catch(() => {
        // Keep local/initial incidents if FastAPI is not running.
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setEvidenceError(false);
  }, [selectedId]);

  const selected =
    incidents.find((item) => item.id === selectedId) ?? incidents[0];

  const responsePrepared =
    selected.review === "VERIFIED" &&
    preparedResponseIds.includes(selected.id);

  const visibleIncidents = useMemo(
    () =>
      incidents.filter((item) => {
        const matchesFilter = filter === "ALL" || item.status === filter;
        const term = query.trim().toLowerCase();

        const matchesQuery =
          !term ||
          [item.id, item.type, item.location, item.cameraName].some((value) =>
            value.toLowerCase().includes(term)
          );

        return matchesFilter && matchesQuery;
      }),
    [incidents, filter, query]
  );

  // Save notes independently of operator decisions.
  const saveNote = (note: string) => {
    setReviewNote(note);

    if (!storageReady) return;

    const savedReviews = getSavedReviews();
    const existing = savedReviews[selected.id];

    const updatedReviews: Record<string, SavedReview> = {
      ...savedReviews,
      [selected.id]: {
        review: existing?.review ?? selected.review,
        status: existing?.status ?? selected.status,
        note,
        updatedAt: new Date().toISOString(),
      },
    };

    void syncReviewToBackend(selected.id, { review: existing?.review ?? selected.review, status: existing?.status ?? selected.status, note });
    if (!saveReviews(updatedReviews)) {
      setNotice("Unable to save notes. Check your browser storage settings.");
    }
  };

  // Update an operator decision. All three decisions remain available.
  const updateReview = (
    review: ReviewState,
    status: IncidentStatus,
    message: string
  ) => {
    const savedReviews = getSavedReviews();

    const updatedReviews: Record<string, SavedReview> = {
      ...savedReviews,
      [selected.id]: {
        review,
        status,
        note: reviewNote,
        updatedAt: new Date().toISOString(),
      },
    };

    void syncReviewToBackend(selected.id, { review, status, note: reviewNote });
    if (!saveReviews(updatedReviews)) {
      setNotice("Unable to save the operator decision. Check browser storage.");
      return;
    }

    setIncidents((current) =>
      current.map((item) =>
        item.id === selected.id
          ? { ...item, review, status }
          : item
      )
    );

    // A response summary is only valid while the incident remains VERIFIED.
    if (review !== "VERIFIED") {
      const updatedResponses = preparedResponseIds.filter(
        (id) => id !== selected.id
      );

      setPreparedResponseIds(updatedResponses);
      saveResponses(updatedResponses);

      setShowResponse(false);
    }

    setNotice(message);
  };

  // Open either the preparation dialog or an already prepared summary.
  const openResponse = () => {
    if (selected.review !== "VERIFIED") {
      setNotice("Verify the incident before preparing an emergency response.");
      return;
    }

    setShowResponse(true);
  };

  // Save a response summary only if one has not already been prepared.
  const confirmResponse = () => {
    if (selected.review !== "VERIFIED") {
      setShowResponse(false);
      setNotice("Operator verification is required before response preparation.");
      return;
    }

    if (responsePrepared) {
      setShowResponse(false);
      setNotice("The existing response summary has been opened. No duplicate was created.");
      return;
    }

    const updated = Array.from(
      new Set([...preparedResponseIds, selected.id])
    );

    if (!saveResponses(updated)) {
      setNotice("Unable to save the response summary in browser storage.");
      return;
    }

    setPreparedResponseIds(updated);
    setShowResponse(false);

    setNotice(
      "Response summary prepared locally. No external service was contacted."
    );
  };

  return (
    <main className="incident-registry">
      <aside className="ir-sidebar">
        <a className="ir-brand" href="/">
          <span className="ir-brand-mark"><Crosshair size={21} /></span>
          <span>
            <b>AEON<span>.</span></b>
            <small>URBAN INTELLIGENCE</small>
          </span>
        </a>

        <div className="ir-nav-label">OPERATIONS</div>

        <nav className="ir-nav">
          <a href="/command"><Activity size={16} />Command Centre</a>
          <a href="/vision"><Eye size={16} />Vision Network</a>
          <a className="active" href="/incidents">
            <Siren size={16} />Incident Registry
            <span className="ir-nav-count">04</span>
          </a>
          <a href="/map"><MapPin size={16} />City Intelligence Map</a>
          <a href="/analytics"><Zap size={16} />Urban Insights</a>
        </nav>

        <div className="ir-sidebar-card">
          <span className="ir-online-dot" />NETWORK OPERATIONAL
          <strong>05</strong>
          <small>Registered demo cameras</small>
          <div className="ir-progress"><i /></div>
          <footer><span>4 online</span><span>1 standby</span></footer>
        </div>

        <div className="ir-operator">
          <span>OP</span>
          <div>
            <b>Control Operator</b>
            <small>COMMAND ACCESS</small>
          </div>
        </div>
      </aside>

      <section className="ir-main">
        <header className="ir-topbar">
          <div className="ir-breadcrumb">
            <span>AEON</span><ChevronRight size={13} /><b>INCIDENT REGISTRY</b>
          </div>

          <div className="ir-top-actions">
            <span><i />SYSTEM ONLINE</span>
            <span><Clock3 size={14} /> DEMONSTRATION ENVIRONMENT</span>
            <button aria-label="Notifications"><Bell size={16} /></button>
          </div>
        </header>

        <div className="ir-heading">
          <div>
            <div className="ir-eyebrow"><i /> INCIDENT OPERATIONS / BENGALURU</div>
            <h1>Incident <em>Registry.</em></h1>
            <p>Investigate AI-flagged events, review evidence and record operator decisions.</p>
          </div>

          <a href="/command" className="ir-back">
            <ArrowLeft size={15} /> COMMAND CENTRE
          </a>
        </div>

        <div className="ir-metrics">
          <Metric
            label="TOTAL EVENTS"
            value={String(incidents.length).padStart(2, "0")}
            sub="DEMO RECORDS"
            icon={<Activity size={16} />}
          />
          <Metric
            label="AWAITING REVIEW"
            value={String(incidents.filter((i) => i.review === "PENDING REVIEW" || i.review === "NEEDS REVIEW").length).padStart(2, "0")}
            sub="OPERATOR ACTION"
            icon={<AlertTriangle size={16} />}
            danger
          />
          <Metric
            label="VERIFIED"
            value={String(incidents.filter((i) => i.review === "VERIFIED").length).padStart(2, "0")}
            sub="HUMAN CONFIRMED"
            icon={<CheckCircle2 size={16} />}
          />
          <Metric
            label="FALSE POSITIVES"
            value={String(incidents.filter((i) => i.review === "FALSE POSITIVE").length).padStart(2, "0")}
            sub="REJECTED EVENTS"
            icon={<Shield size={16} />}
          />
        </div>

        <div className="ir-workspace">
          <section className="ir-list-panel">
            <div className="ir-panel-head">
              <div>
                <span className="ir-kicker">DETECTION QUEUE</span>
                <h2>All incidents <small>{visibleIncidents.length.toString().padStart(2, "0")}</small></h2>
              </div>
              <span className="ir-live"><i /> QUEUE ACTIVE</span>
            </div>

            <div className="ir-search">
              <Search size={15} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID, event or location..."
              />
              <Filter size={14} />
            </div>

            <div className="ir-filters">
              {filters.map((item) => (
                <button
                  key={item}
                  className={filter === item ? "selected" : ""}
                  onClick={() => setFilter(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="ir-incident-list">
              {visibleIncidents.length === 0 ? (
                <div className="ir-empty">
                  <Search size={22} />
                  <b>No matching incidents</b>
                  <span>Try another filter or search term.</span>
                </div>
              ) : (
                visibleIncidents.map((item) => (
                  <button
                    key={item.id}
                    className={`ir-incident ${selectedId === item.id ? "chosen" : ""}`}
                    onClick={() => {
                      setSelectedId(item.id);
                      setNotice("");
                      setReviewNote(getSavedReviews()[item.id]?.note ?? "");
                    }}
                  >
                    <div className="ir-incident-top">
                      <span className={`ir-severity ${item.severity.toLowerCase()}`} />
                      <small>{item.id}</small>
                      <span className={`ir-status ${item.status.toLowerCase()}`}>{item.status}</span>
                    </div>
                    <b>{item.type}</b>
                    <span className="ir-location"><MapPin size={11} />{item.location}</span>
                    <div className="ir-incident-bottom">
                      <span><Clock3 size={11} />{item.time}</span>
                      <span>{item.confidence}% AI CONFIDENCE</span>
                    </div>
                    <div className="ir-review-label">{item.review}</div>
                  </button>
                ))
              )}
            </div>

            <div className="ir-list-foot">
              <Shield size={13} /> AI detections remain unverified until reviewed by an operator.
            </div>
          </section>

          <section className="ir-detail-panel">
            <div className="ir-detail-top">
              <div>
                <span className="ir-kicker">INVESTIGATION WORKSPACE</span>
                <h2>{selected.type}</h2>
                <span className="ir-ref">{selected.id}</span>
              </div>
              <span className={`ir-status large ${selected.status.toLowerCase()}`}>{selected.status}</span>
            </div>

            <div className="ir-alert-banner">
              <AlertTriangle size={16} />
              <div>
                <b>{selected.severity} PRIORITY · {selected.review}</b>
                <span>AI-generated candidate event. Review the available demonstration evidence before deciding.</span>
              </div>
            </div>

            <div className="ir-evidence-grid">
              <div className="ir-evidence-card">
                <EvidenceVisual />
                <div className="ir-preview-media">
        {!evidenceError ? (
          <img
            src={`${API_BASE}/api/evidence/${encodeURIComponent(selected.id)}`}
            alt={`Annotated evidence snapshot for ${selected.id}`}
            onError={() => setEvidenceError(true)}
            style={{ width: "100%", maxHeight: "360px", objectFit: "contain", borderRadius: "6px" }}
          />
        ) : (
          <div className="ir-preview-placeholder">DEMO EVIDENCE PREVIEW</div>
        )}
      </div>
              </div>

              <div className="ir-ai-card">
                <span className="ir-kicker">MODEL ASSESSMENT</span>
                <div className="ir-score">
                  <strong>{selected.confidence}<small>%</small></strong>
                  <span>DETECTION<br />CONFIDENCE</span>
                </div>
                <div className="ir-score-track">
                  <i style={{ width: `${selected.confidence}%` }} />
                </div>
                <div className="ir-ai-meta">
                  <span>EVENT CLASS</span><b>{selected.type.toUpperCase()}</b>
                  <span>MODEL OUTPUT</span><b>INCIDENT CANDIDATE</b>
                  <span>CAMERA SOURCE</span><b>{selected.camera}</b>
                </div>
              </div>
            </div>

            <div className="ir-evidence-note">
              <Shield size={13} /> Synthetic visual evidence for interface demonstration only. No live camera footage is connected.
            </div>

            <div className="ir-info-grid">
              <div className="ir-info-card">
                <span className="ir-kicker">EVENT LOCATION</span>
                <b><MapPin size={14} />{selected.location}</b>
                <small>{selected.coordinates[1].toFixed(4)}° N · {selected.coordinates[0].toFixed(4)}° E</small>
              </div>
              <div className="ir-info-card">
                <span className="ir-kicker">SOURCE DEVICE</span>
                <b><Radio size={14} />{selected.cameraName}</b>
                <small>{selected.camera} · DEMO CAMERA NODE</small>
              </div>
              <div className="ir-info-card">
                <span className="ir-kicker">DETECTION TIME</span>
                <b><Clock3 size={14} />{selected.time} IST</b>
                <small>30 NOV 2026 · DEMO TIMESTAMP</small>
              </div>
            </div>

            <div className="ir-description">
              <span className="ir-kicker">AI EVENT SUMMARY</span>
              <p>{selected.description}</p>
              <div className="ir-object-tags">
                {selected.objects.map((object, idx) => <span key={`${object}-${idx}`}>{object}</span>)}
              </div>
            </div>

            <div className="ir-timeline">
              <div className="ir-section-title">
                <div>
                  <span className="ir-kicker">EVENT PROGRESSION</span>
                  <h3>Incident timeline</h3>
                </div>
                <span>DEMO SEQUENCE</span>
              </div>

              <div className="ir-timeline-track">
                <TimelinePoint
                  title="Candidate detected"
                  time={selected.time}
                  detail="AI model flagged a possible event."
                  active
                />
                <TimelinePoint
                  title="Operator review"
                  time={selected.review === "PENDING REVIEW" ? "AWAITING" : "RECORDED"}
                  detail={selected.review === "PENDING REVIEW" ? "No operator decision recorded yet." : selected.review}
                  active={selected.review !== "PENDING REVIEW"}
                />
                <TimelinePoint
                  title="Response workflow"
                  time={responsePrepared ? "PREPARED" : selected.review === "VERIFIED" ? "READY" : "LOCKED"}
                  detail={
                    responsePrepared
                      ? "Demo response summary prepared locally. No external service was contacted."
                      : selected.review === "VERIFIED"
                        ? "Eligible for response preparation."
                        : "Requires operator verification first."
                  }
                  active={responsePrepared || selected.review === "VERIFIED"}
                  last
                />
              </div>
            </div>

            <div className="ir-review">
              <div className="ir-section-title">
                <div>
                  <span className="ir-kicker">HUMAN-IN-THE-LOOP CONTROL</span>
                  <h3>Operator decision</h3>
                </div>
                <span className={`ir-review-pill ${selected.review.toLowerCase().replaceAll(" ", "-")}`}>
                  {selected.review}
                </span>
              </div>

              <label htmlFor="review-note">
                REVIEW NOTES <small>AUTO-SAVED IN THIS BROWSER</small>
              </label>
              <textarea
                id="review-note"
                value={reviewNote}
                onChange={(e) => saveNote(e.target.value)}
                placeholder="Add observations, validation notes or reason for rejection..."
              />

              {notice && (
                <div className="ir-notice">
                  <CheckCircle2 size={14} />{notice}
                </div>
              )}

              <div className="ir-decision-actions">
                <button
                  className={`ir-verify ${selected.review === "VERIFIED" ? "decision-selected" : ""}`}
                  aria-pressed={selected.review === "VERIFIED"}
                  onClick={() => updateReview(
                    "VERIFIED",
                    "VERIFYING",
                    "Incident verified by the operator. Response preparation is now available."
                  )}
                >
                  <Check size={15} /> VERIFY INCIDENT
                  {selected.review === "VERIFIED" && <CheckCircle2 size={13} />}
                </button>

                <button
                  className={`ir-reject ${selected.review === "FALSE POSITIVE" ? "decision-selected" : ""}`}
                  aria-pressed={selected.review === "FALSE POSITIVE"}
                  onClick={() => updateReview(
                    "FALSE POSITIVE",
                    "REJECTED",
                    "Incident marked as a false positive. No external notification was sent."
                  )}
                >
                  <X size={15} /> FALSE POSITIVE
                  {selected.review === "FALSE POSITIVE" && <CheckCircle2 size={13} />}
                </button>

                <button
                  className={`ir-flag ${selected.review === "NEEDS REVIEW" ? "decision-selected" : ""}`}
                  aria-pressed={selected.review === "NEEDS REVIEW"}
                  onClick={() => updateReview(
                    "NEEDS REVIEW",
                    "VERIFYING",
                    "Incident flagged for additional review."
                  )}
                >
                  <Eye size={15} /> NEEDS REVIEW
                  {selected.review === "NEEDS REVIEW" && <CheckCircle2 size={13} />}
                </button>
              </div>

              <div className="ir-response-row">
                <div>
                  <b>Emergency response preparation</b>
                  <span>
                    {responsePrepared
                      ? "Demo response summary prepared. No external service was contacted."
                      : selected.review === "VERIFIED"
                        ? "Operator verification complete. A local demo response summary can now be prepared."
                        : "Verification is required before a response can be prepared."}
                  </span>
                </div>

                <button
                  onClick={openResponse}
                  disabled={selected.review !== "VERIFIED"}
                >
                  {responsePrepared ? "SUMMARY PREPARED" : "PREPARE RESPONSE"}
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </section>
        </div>

                <section className="ir-detail-panel" style={{ marginTop: "17px" }}>
          <div className="ir-panel-head">
            <div>
              <div className="ir-kicker">EMERGENCY DISPATCH LOG</div>
              <h2>
                Dispatched Alerts <small>{registryNotifications.length}</small>
              </h2>
            </div>
            <span className="ir-live">
              <i /> LIVE SYNC
            </span>
          </div>
          <div style={{ maxHeight: "260px", overflowY: "auto" }}>
            {registryNotifications.length > 0 ? (
              registryNotifications.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: "12px 17px",
                    borderTop: "1px solid rgba(157,192,195,.09)",
                    display: "grid",
                    gap: "4px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px" }}>
                    <strong style={{ fontSize: "12px" }}>
                      #{item.id} ? {item.channel} ? {item.incident_id}
                    </strong>
                    <span className="ir-status resolved">
                      {new Date(item.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div style={{ color: "var(--muted)", fontSize: "11px" }}>{item.note}</div>
                </div>
              ))
            ) : (
              <div style={{ padding: "16px 17px", color: "var(--muted)", fontSize: "11px" }}>
                No emergency alerts dispatched yet.
              </div>
            )}
          </div>
        </section>

        <footer className="ir-footer">
          <span><Crosshair size={13} /> AEON <small>V 1.0.0 / PROTOTYPE</small></span>
          <span><i /> HUMAN VERIFICATION REQUIRED</span>
          <b>SEE. DETECT. RESPOND.</b>
        </footer>
      </section>

      {showEvidence && (
        <div
          className="ir-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowEvidence(false);
          }}
        >
          <section className="ir-modal">
            <header>
              <div>
                <span className="ir-kicker">EVIDENCE INSPECTOR</span>
                <h2>Detection frame / {selected.id}</h2>
              </div>
              <button onClick={() => setShowEvidence(false)}><X size={18} /></button>
            </header>

            <div className="ir-modal-visual"><EvidenceVisual /></div>
            <p>This is a generated interface illustration, not a captured CCTV frame or proof that an incident occurred.</p>
          </section>
        </div>
      )}

      {showResponse && (
        <div
          className="ir-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowResponse(false);
          }}
        >
          <section className="ir-modal ir-response-modal">
            <header>
              <div>
                <span className="ir-kicker">
                  {responsePrepared ? "SAVED RESPONSE SUMMARY" : "CONTROLLED RESPONSE WORKFLOW"}
                </span>
                <h2>
                  {responsePrepared
                    ? "Prepared response summary"
                    : "Prepare emergency response"}
                </h2>
              </div>
              <button onClick={() => setShowResponse(false)}><X size={18} /></button>
            </header>

            <div className="ir-response-warning">
              <Shield size={18} />
              <div>
                <b>
                  {responsePrepared
                    ? "Previously prepared demo summary"
                    : "Operator-verified incident"}
                </b>
                <span>
                  {responsePrepared
                    ? "This summary was previously saved in this browser. You are viewing the existing record. No new response has been created."
                    : "This prototype does not connect to emergency services. No message will be transmitted."}
                </span>
              </div>
            </div>

            <div className="ir-response-summary">
              <span>INCIDENT</span>
              <b>{selected.id} · {selected.type}</b>
              <span>LOCATION</span>
              <b>{selected.location}</b>
              <span>STATUS</span>
              <b>VERIFIED BY OPERATOR</b>
              <span>RESPONSE</span>
              <b>{responsePrepared ? "SUMMARY ALREADY PREPARED" : "AWAITING CONFIRMATION"}</b>
            </div>

            {responsePrepared ? (
              <div className="ir-summary-readonly">
                <CheckCircle2 size={17} />
                <div>
                  <b>Existing summary · Read only</b>
                  <span>
                    This response summary is already saved. No duplicate can be created from this view.
                  </span>
                </div>
              </div>
            ) : (
              <button className="ir-response-confirm" onClick={confirmResponse}>
                CONFIRM DEMO RESPONSE SUMMARY <ArrowUpRight size={14} />
              </button>
            )}
          </section>
        </div>
      )}

      <style jsx global>{styles}</style>
    </main>
  );
}

function EvidenceVisual() {
  return (
    <div className="ir-evidence-visual">
      <div className="ir-evidence-skyline">
        <i /><i /><i /><i /><i />
      </div>
      <div className="ir-evidence-road">
        <i /><i /><b /><b />
      </div>
      <span className="ir-box one"><small>VEHICLE 0.94</small></span>
      <span className="ir-box two"><small>TRACK 02</small></span>
      <span className="ir-evidence-cross"><i /></span>
      <div className="ir-evidence-stamp">
        <span>AEON / SYNTHETIC EVIDENCE</span>
        <span>FRAME 0184</span>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  sub,
  icon,
  danger = false,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <div className="ir-metric">
      <div><span>{label}</span><i>{icon}</i></div>
      <strong className={danger ? "danger" : ""}>{value}</strong>
      <small>{sub}</small>
    </div>
  );
}

function TimelinePoint({
  title,
  time,
  detail,
  active = false,
  last = false,
}: {
  title: string;
  time: string;
  detail: string;
  active?: boolean;
  last?: boolean;
}) {
  return (
    <div className={`ir-timeline-point ${active ? "done" : ""} ${last ? "last" : ""}`}>
      <i />
      <div>
        <b>{title}</b>
        <small>{detail}</small>
      </div>
      <span>{time}</span>
    </div>
  );
}

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap');

.incident-registry{--cyan:#75e8e1;--bg:#080d10;--panel:#0d1519;--panel2:#101b20;--border:rgba(157,192,195,.13);--muted:#71868b;--text:#e5eeee;--red:#ff5e64;min-height:100vh;display:flex;background:var(--bg);color:var(--text);font-family:var(--sans,'Space Grotesk',sans-serif);font-size:13px}
.incident-registry *{box-sizing:border-box}.incident-registry button,.incident-registry a,.incident-registry textarea,.incident-registry input{font:inherit}.incident-registry button{color:inherit;cursor:pointer}.incident-registry a{color:inherit;text-decoration:none}
.ir-sidebar{width:238px;flex-shrink:0;background:#0a1115;border-right:1px solid var(--border);padding:25px 17px 17px;display:flex;flex-direction:column;min-height:100vh}
.ir-brand{display:flex;align-items:center;gap:11px;padding:0 4px 40px}.ir-brand-mark{width:39px;height:39px;border:1px solid rgba(117,232,225,.45);display:grid;place-items:center;color:var(--cyan)}.ir-brand b{display:block;font-size:21px;letter-spacing:4px}.ir-brand b span{color:var(--cyan)}.ir-brand small{display:block;color:var(--muted);font:8px 'DM Mono',monospace;letter-spacing:1.5px;margin-top:3px}
.ir-nav-label,.ir-kicker{font:9px 'DM Mono',monospace;letter-spacing:1.7px;color:#769096}.ir-nav-label{padding:0 9px 12px}.ir-nav{display:grid;gap:5px}.ir-nav a{height:42px;padding:0 11px;display:flex;align-items:center;gap:11px;color:#8ba0a4;font-size:11px;border:1px solid transparent}.ir-nav a:hover,.ir-nav a.active{color:var(--cyan);background:rgba(117,232,225,.065);border-color:rgba(117,232,225,.13)}.ir-nav-count{margin-left:auto;color:var(--red);font:10px 'DM Mono',monospace}
.ir-sidebar-card{margin-top:42px;padding:15px;border:1px solid var(--border);background:rgba(117,232,225,.025);font:8px 'DM Mono',monospace;letter-spacing:1px;color:#a8c2c1}.ir-online-dot,.ir-live i,.ir-eyebrow i,.ir-top-actions>span:first-child i,.ir-footer>span:nth-child(2) i{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--cyan);box-shadow:0 0 10px rgba(117,232,225,.6);margin-right:7px}.ir-sidebar-card strong{display:block;font:700 34px 'Space Grotesk';color:var(--text);margin-top:16px}.ir-sidebar-card small{display:block;color:var(--muted);letter-spacing:0;margin-top:2px}.ir-progress{height:3px;background:#1b2a2e;margin-top:16px}.ir-progress i{display:block;width:80%;height:100%;background:var(--cyan)}.ir-sidebar-card footer{display:flex;justify-content:space-between;color:var(--muted);letter-spacing:0;margin-top:9px}.ir-operator{margin-top:auto;border-top:1px solid var(--border);padding:16px 3px 0;display:flex;align-items:center;gap:10px}.ir-operator>span{width:33px;height:33px;display:grid;place-items:center;color:var(--cyan);background:rgba(117,232,225,.1);border:1px solid rgba(117,232,225,.2);font:10px 'DM Mono'}.ir-operator b,.ir-operator small{display:block}.ir-operator b{font-size:10px}.ir-operator small{font:8px 'DM Mono';letter-spacing:1px;color:var(--muted);margin-top:4px}
.ir-main{min-width:0;flex:1;padding:0 30px 20px}.ir-topbar{height:65px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center}.ir-breadcrumb,.ir-top-actions,.ir-top-actions>span{display:flex;align-items:center;gap:10px}.ir-breadcrumb{font:9px 'DM Mono';letter-spacing:1.2px;color:var(--muted)}.ir-breadcrumb b{color:#d8e7e7}.ir-top-actions{gap:22px;color:#9cb1b4;font:8px 'DM Mono';letter-spacing:.7px}.ir-top-actions>span{gap:7px}.ir-top-actions>span:first-child{color:var(--cyan)}.ir-top-actions>span:first-child i{margin:0}.ir-top-actions button,.ir-modal header button{width:34px;height:34px;background:transparent;border:1px solid var(--border);display:grid;place-items:center;color:#a4b7b9}
.ir-heading{display:flex;justify-content:space-between;align-items:flex-end;padding:29px 0 23px}.ir-eyebrow{font:9px 'DM Mono';letter-spacing:1.7px;color:var(--cyan);display:flex;align-items:center}.ir-eyebrow i{margin-right:9px}.ir-heading h1{font-size:clamp(28px,3vw,39px);letter-spacing:-1.8px;margin:10px 0 5px}.ir-heading h1 em{font-style:normal;color:var(--cyan)}.ir-heading p{color:var(--muted);font-size:12px;margin:0}.ir-back{height:36px;padding:0 12px;border:1px solid var(--border);display:flex;align-items:center;gap:8px;color:#a8c2c1!important;font:9px 'DM Mono';letter-spacing:.8px}
.ir-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin-bottom:17px}.ir-metric{background:linear-gradient(140deg,rgba(18,31,36,.9),rgba(12,20,24,.9));border:1px solid var(--border);padding:15px 17px;min-height:112px}.ir-metric>div{display:flex;justify-content:space-between;align-items:center;color:#91a8ab;font:8px 'DM Mono';letter-spacing:1px}.ir-metric>div i{color:var(--cyan);font-style:normal}.ir-metric strong{display:block;font-size:28px;letter-spacing:-1px;margin-top:9px}.ir-metric strong.danger{color:var(--red)}.ir-metric small{display:block;font:8px 'DM Mono';letter-spacing:.8px;color:var(--muted);margin-top:1px}
.ir-workspace{display:grid;grid-template-columns:minmax(280px,.82fr) minmax(0,2fr);gap:15px;align-items:start}.ir-list-panel,.ir-detail-panel{border:1px solid var(--border);background:var(--panel);min-width:0}.ir-list-panel{position:sticky;top:12px}.ir-panel-head,.ir-detail-top{display:flex;align-items:center;justify-content:space-between;padding:17px 17px 14px;border-bottom:1px solid var(--border)}.ir-panel-head h2,.ir-detail-top h2{font-size:17px;margin:6px 0 0;letter-spacing:-.4px}.ir-panel-head h2 small{font:10px 'DM Mono';color:var(--cyan);margin-left:5px}.ir-live{font:8px 'DM Mono';letter-spacing:1px;color:var(--cyan)}.ir-live i{width:6px;height:6px;margin-right:5px}.ir-search{height:38px;margin:13px 14px 10px;border:1px solid var(--border);display:flex;align-items:center;gap:9px;padding:0 10px;color:var(--muted)}.ir-search input{width:100%;min-width:0;background:transparent;border:0;outline:0;color:var(--text);font-size:10px}.ir-search input::placeholder{color:#60777c}.ir-filters{display:flex;gap:5px;padding:0 14px 12px;overflow-x:auto}.ir-filters button{background:#101b20;border:1px solid transparent;padding:7px 9px;color:#82999d;font:8px 'DM Mono';white-space:nowrap}.ir-filters button.selected{color:var(--cyan);border-color:rgba(117,232,225,.3);background:rgba(117,232,225,.07)}
.ir-incident-list{display:grid}.ir-incident{display:block;text-align:left;background:transparent;border:0;border-top:1px solid rgba(157,192,195,.09);padding:13px 15px 12px;transition:background .2s}.ir-incident:hover,.ir-incident.chosen{background:rgba(117,232,225,.045)}.ir-incident.chosen{box-shadow:inset 2px 0 var(--cyan)}.ir-incident-top{display:flex;align-items:center;gap:7px}.ir-incident-top small{font:8px 'DM Mono';color:#8aa2a5}.ir-severity{width:7px;height:7px;border-radius:50%;background:var(--red);box-shadow:0 0 9px currentColor}.ir-severity.high{background:#ffad63}.ir-severity.medium{background:var(--cyan)}.ir-status{margin-left:auto;font:7px 'DM Mono';letter-spacing:.7px;padding:5px 6px;border:1px solid rgba(255,255,255,.08);color:#c4d1d1;white-space:nowrap}.ir-status.active{color:#ff8589;border-color:rgba(255,94,100,.25);background:rgba(255,94,100,.06)}.ir-status.verifying{color:#ffc17d;border-color:rgba(255,177,99,.22)}.ir-status.resolved{color:var(--cyan);border-color:rgba(117,232,225,.2)}.ir-status.rejected{color:#a5aeb0}.ir-incident>b{display:block;font-size:12px;margin:9px 0 5px}.ir-location{display:flex;align-items:center;gap:5px;color:var(--muted);font-size:9px}.ir-incident-bottom{display:flex;justify-content:space-between;margin-top:12px;color:#82999d;font:8px 'DM Mono'}.ir-incident-bottom span:first-child{display:flex;align-items:center;gap:5px}.ir-review-label{font:7px 'DM Mono';letter-spacing:1px;color:var(--cyan);margin-top:9px}.ir-list-foot{padding:12px 14px;border-top:1px solid var(--border);display:flex;align-items:center;gap:7px;color:var(--muted);font-size:8px;line-height:1.5}.ir-empty{padding:35px 10px;display:grid;justify-items:center;gap:8px;color:var(--muted)}.ir-empty b{color:#c9d6d6;font-size:11px}.ir-empty span{font-size:9px}
.ir-detail-top{padding:18px 20px}.ir-detail-top h2{font-size:20px}.ir-ref{display:block;color:var(--muted);font:9px 'DM Mono';margin-top:5px}.ir-status.large{margin:0}.ir-alert-banner{margin:15px 19px;padding:12px 13px;display:flex;gap:10px;align-items:flex-start;border:1px solid rgba(255,94,100,.22);background:rgba(255,94,100,.055);color:var(--red)}.ir-alert-banner div{display:grid;gap:4px}.ir-alert-banner b{font:9px 'DM Mono';letter-spacing:.7px}.ir-alert-banner span{font-size:9px;color:#9caeb0;line-height:1.5}
.ir-evidence-grid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(190px,.8fr);gap:12px;padding:0 19px}.ir-evidence-card,.ir-ai-card{border:1px solid var(--border);background:#0a1216;min-width:0}.ir-evidence-visual{height:205px;position:relative;overflow:hidden;background:linear-gradient(180deg,#172b30 0%,#1b3537 49%,#101c20 50%,#0b1215 100%)}.ir-evidence-skyline{position:absolute;left:0;right:0;bottom:50%;height:53%;display:flex;align-items:flex-end;justify-content:space-around;opacity:.7}.ir-evidence-skyline i{width:9%;height:50%;background:linear-gradient(90deg,#20383b,#314c4d);border-top:1px solid #527274}.ir-evidence-skyline i:nth-child(2){height:78%}.ir-evidence-skyline i:nth-child(3){height:59%}.ir-evidence-skyline i:nth-child(4){height:88%}.ir-evidence-skyline i:nth-child(5){height:64%}.ir-evidence-road{position:absolute;left:0;right:0;bottom:0;height:51%;background:linear-gradient(180deg,#1b2c2e,#0b1215);border-top:1px solid rgba(117,232,225,.2);transform:perspective(240px) rotateX(7deg);transform-origin:top}.ir-evidence-road i{position:absolute;bottom:5%;width:2px;height:35%;background:#819394;opacity:.65;transform:rotate(8deg)}.ir-evidence-road i:first-child{left:38%}.ir-evidence-road i:nth-child(2){right:34%}.ir-evidence-road b{position:absolute;bottom:18%;width:48px;height:16px;border-radius:7px;background:#496064;border:1px solid #789092;left:21%}.ir-evidence-road b:last-child{left:auto;right:15%;bottom:4%;width:64px}.ir-box{position:absolute;border:1px solid var(--cyan);width:18%;height:32%;left:20%;top:43%;box-shadow:0 0 15px rgba(117,232,225,.08)}.ir-box.two{left:auto;right:17%;top:55%;border-color:#ffad63;width:17%;height:29%}.ir-box small{position:absolute;top:-15px;left:-1px;padding:3px 5px;background:var(--cyan);color:#061012;font:7px 'DM Mono'}.ir-box.two small{background:#ffad63}.ir-evidence-cross{position:absolute;left:50%;top:49%;width:24px;height:24px;border:1px solid rgba(117,232,225,.8);border-radius:50%;transform:translate(-50%,-50%)}.ir-evidence-cross i{position:absolute;left:50%;top:-5px;bottom:-5px;width:1px;background:var(--cyan)}.ir-evidence-stamp{position:absolute;top:10px;left:12px;right:12px;display:flex;justify-content:space-between;color:#b6d0ce;font:7px 'DM Mono';letter-spacing:.7px}.ir-evidence-caption{height:34px;padding:0 10px;display:flex;justify-content:space-between;align-items:center;color:#8ba3a5;font:7px 'DM Mono';letter-spacing:.7px}.ir-evidence-caption span{display:flex;align-items:center;gap:6px}.ir-evidence-caption button{display:flex;align-items:center;gap:5px;border:0;background:transparent;color:var(--cyan);font:7px 'DM Mono'}
.ir-ai-card{padding:14px}.ir-score{display:flex;align-items:center;gap:10px;margin:12px 0 8px}.ir-score strong{font-size:36px;letter-spacing:-2px;color:var(--cyan)}.ir-score strong small{font-size:16px}.ir-score>span{font:8px 'DM Mono';line-height:1.5;color:var(--muted);letter-spacing:.6px}.ir-score-track{height:4px;background:#1c2b2f}.ir-score-track i{display:block;height:100%;background:var(--cyan);box-shadow:0 0 9px rgba(117,232,225,.5)}.ir-ai-meta{display:grid;grid-template-columns:1fr;gap:4px;margin-top:13px}.ir-ai-meta span{font:7px 'DM Mono';letter-spacing:.8px;color:var(--muted);margin-top:5px}.ir-ai-meta b{font:8px 'DM Mono';color:#c6d5d5}
.ir-evidence-note{display:flex;align-items:center;gap:7px;padding:10px 19px;color:var(--muted);font-size:8px}.ir-info-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;padding:0 19px}.ir-info-card{padding:11px;border:1px solid var(--border);background:rgba(255,255,255,.012);min-width:0}.ir-info-card>b{display:flex;align-items:center;gap:6px;font-size:10px;margin-top:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ir-info-card>b svg{color:var(--cyan);flex-shrink:0}.ir-info-card>small{display:block;font:7px 'DM Mono';color:var(--muted);margin-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ir-description{margin:12px 19px 0;padding:13px;border:1px solid var(--border)}.ir-description p{font-size:10px;line-height:1.7;color:#a9babb;margin:9px 0}.ir-object-tags{display:flex;gap:6px;flex-wrap:wrap}.ir-object-tags span{padding:5px 7px;background:rgba(117,232,225,.055);border:1px solid rgba(117,232,225,.13);font:7px 'DM Mono';color:#9fc5c3}
.ir-timeline,.ir-review{margin:15px 19px 0;padding:14px;border:1px solid var(--border)}.ir-section-title{display:flex;justify-content:space-between;align-items:center}.ir-section-title h3{font-size:14px;margin:5px 0 0}.ir-section-title>span{font:7px 'DM Mono';letter-spacing:.8px;color:var(--muted)}.ir-timeline-track{display:grid;grid-template-columns:repeat(3,1fr);margin-top:18px}.ir-timeline-point{position:relative;padding:15px 13px 0 0;border-top:1px solid #293a3e}.ir-timeline-point>i{position:absolute;top:-4px;left:0;width:7px;height:7px;border-radius:50%;background:#41565a;border:1px solid #63777a}.ir-timeline-point.done>i{background:var(--cyan);box-shadow:0 0 9px rgba(117,232,225,.6);border-color:var(--cyan)}.ir-timeline-point b,.ir-timeline-point small{display:block}.ir-timeline-point b{font-size:9px}.ir-timeline-point small{font-size:8px;color:var(--muted);margin-top:4px;line-height:1.5}.ir-timeline-point>span{display:block;font:7px 'DM Mono';color:var(--cyan);margin-top:8px}.ir-review{margin-bottom:18px}.ir-review-pill{font:7px 'DM Mono';letter-spacing:.6px;color:var(--cyan);border:1px solid rgba(117,232,225,.2);padding:6px 7px}.ir-review-pill.false-positive{color:#aeb9ba;border-color:var(--border)}.ir-review label{display:block;margin-top:14px;color:#9cb0b2;font:8px 'DM Mono';letter-spacing:.8px}.ir-review label small{color:var(--muted);margin-left:7px}.ir-review textarea{display:block;width:100%;min-height:64px;resize:vertical;background:#091216;border:1px solid var(--border);outline:none;color:var(--text);padding:10px;margin-top:7px;font-size:10px}.ir-review textarea:focus{border-color:rgba(117,232,225,.45)}.ir-review textarea::placeholder{color:#53686c}.ir-notice{display:flex;align-items:center;gap:7px;padding:9px;margin-top:9px;border:1px solid rgba(117,232,225,.2);background:rgba(117,232,225,.05);color:var(--cyan);font-size:9px}
.ir-decision-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:11px}.ir-decision-actions button,.ir-response-row button,.ir-response-confirm{height:34px;padding:0 11px;display:flex;align-items:center;justify-content:center;gap:7px;font:8px 'DM Mono';letter-spacing:.5px;transition:all .2s ease}
.ir-verify{background:rgba(117,232,225,.07);border:1px solid rgba(117,232,225,.3);color:var(--cyan)!important}.ir-reject{background:rgba(255,94,100,.04);border:1px solid rgba(255,94,100,.24);color:#ff8589!important}.ir-flag{background:transparent;border:1px solid var(--border);color:#a9babb!important}
.ir-decision-actions button:hover{filter:brightness(1.3);transform:translateY(-1px)}
.ir-decision-actions button.decision-selected.ir-verify{background:rgba(117,232,225,.2);border:1px solid var(--cyan);box-shadow:0 0 16px rgba(117,232,225,.12);color:#aafff8!important}
.ir-decision-actions button.decision-selected.ir-reject{background:rgba(255,94,100,.17);border:1px solid var(--red);box-shadow:0 0 16px rgba(255,94,100,.1);color:#ff9a9e!important}
.ir-decision-actions button.decision-selected.ir-flag{background:rgba(255,177,99,.12);border:1px solid #ffbd7b;box-shadow:0 0 16px rgba(255,177,99,.08);color:#ffca91!important}
.ir-decision-actions button.decision-selected{font-weight:700}
.ir-decision-actions button:focus-visible,.ir-response-row button:focus-visible{outline:2px solid var(--cyan);outline-offset:3px}
.ir-response-row{display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid var(--border);margin-top:14px;padding-top:13px}.ir-response-row b,.ir-response-row span{display:block}.ir-response-row b{font-size:10px}.ir-response-row span{font-size:8px;color:var(--muted);margin-top:4px}.ir-response-row button{background:var(--cyan);color:#071113;border:0;font-weight:700}.ir-response-row button:disabled{opacity:.3;cursor:not-allowed}
.ir-footer{border-top:1px solid var(--border);margin-top:18px;padding:15px 0 0;display:flex;justify-content:space-between;align-items:center;color:#9cb0b2;font:8px 'DM Mono';letter-spacing:.8px}.ir-footer>span:first-child{display:flex;align-items:center;gap:7px}.ir-footer small{color:var(--muted);font-size:7px}.ir-footer>span:nth-child(2){color:var(--cyan)}.ir-footer>span:nth-child(2) i{width:6px;height:6px;margin:0 6px 0 0}.ir-footer>b{color:var(--cyan);font-weight:500}
.ir-modal-backdrop{position:fixed;inset:0;z-index:1000;background:rgba(2,7,9,.82);backdrop-filter:blur(8px);display:grid;place-items:center;padding:20px}.ir-modal{width:min(720px,100%);max-height:90vh;overflow:auto;background:#0d171b;border:1px solid rgba(117,232,225,.25);box-shadow:0 25px 90px #000;padding:18px}.ir-modal header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border);padding-bottom:13px}.ir-modal h2{font-size:17px;margin:6px 0 0}.ir-modal-visual{margin-top:15px;border:1px solid var(--border)}.ir-modal-visual .ir-evidence-visual{height:340px}.ir-modal>p{font-size:9px;color:var(--muted);line-height:1.6}.ir-response-modal{width:min(510px,100%)}.ir-response-warning{display:flex;gap:10px;padding:13px;margin-top:15px;border:1px solid rgba(255,177,99,.25);background:rgba(255,177,99,.06);color:#ffbd7b}.ir-response-warning b,.ir-response-warning span{display:block}.ir-response-warning b{font-size:10px}.ir-response-warning span{font-size:9px;color:#a9babb;margin-top:4px;line-height:1.5}.ir-response-summary{display:grid;grid-template-columns:110px 1fr;gap:10px;padding:15px 2px}.ir-response-summary span{font:8px 'DM Mono';color:var(--muted)}.ir-response-summary b{font-size:9px}.ir-response-confirm{width:100%;background:var(--cyan);color:#061012;border:0;font-weight:700}

/* Read-only styling for an already prepared response summary. */
.ir-summary-readonly{display:flex;align-items:flex-start;gap:10px;padding:13px;border:1px solid rgba(117,232,225,.25);background:rgba(117,232,225,.06);color:var(--cyan)}
.ir-summary-readonly>svg{flex-shrink:0;margin-top:1px}
.ir-summary-readonly b,.ir-summary-readonly span{display:block}
.ir-summary-readonly b{font-size:10px}
.ir-summary-readonly span{font-size:9px;color:#a9babb;margin-top:5px;line-height:1.5}

@media(max-width:1150px){.ir-sidebar{width:205px}.ir-main{padding:0 20px 18px}.ir-workspace{grid-template-columns:minmax(260px,.8fr) minmax(0,1.6fr)}.ir-evidence-grid{grid-template-columns:1fr}.ir-ai-card{display:grid;grid-template-columns:1fr 1fr;column-gap:15px}.ir-ai-card>.ir-kicker{grid-column:1/-1}.ir-ai-meta{grid-template-columns:1fr 1fr}}
@media(max-width:850px){.ir-sidebar{display:none}.ir-workspace{grid-template-columns:1fr}.ir-list-panel{position:static}.ir-incident-list{grid-template-columns:repeat(2,minmax(0,1fr))}.ir-incident:nth-child(2){border-left:1px solid var(--border)}.ir-metrics{grid-template-columns:repeat(2,1fr)}}
@media(max-width:560px){.ir-main{padding:0 12px 16px}.ir-top-actions>span:nth-child(2){display:none}.ir-top-actions{gap:9px}.ir-heading{align-items:flex-start;gap:10px;flex-direction:column}.ir-heading h1{font-size:30px}.ir-metrics{gap:7px}.ir-metric{padding:11px;min-height:100px}.ir-metric strong{font-size:24px}.ir-incident-list{grid-template-columns:1fr}.ir-incident:nth-child(2){border-left:0}.ir-evidence-grid,.ir-info-grid{grid-template-columns:1fr;padding:0 10px}.ir-alert-banner{margin:12px 10px}.ir-detail-top,.ir-panel-head{padding:13px 11px}.ir-evidence-note{padding:9px 10px}.ir-description,.ir-timeline,.ir-review{margin-left:10px;margin-right:10px;padding:11px}.ir-timeline-track{grid-template-columns:1fr;gap:0}.ir-timeline-point{border-top:0;border-left:1px solid #293a3e;padding:0 0 17px 15px}.ir-timeline-point>i{top:2px;left:-4px}.ir-timeline-point.last{padding-bottom:0}.ir-info-grid{gap:7px}.ir-decision-actions button{flex:1}.ir-response-row{align-items:flex-start;flex-direction:column}.ir-response-row button{width:100%}.ir-footer{gap:10px;flex-wrap:wrap}.ir-footer>b{display:none}.ir-modal-visual .ir-evidence-visual{height:220px}}
@media(prefers-reduced-motion:reduce){.incident-registry *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}

/* Prevent Detection Queue badges/text and Evidence images from overflowing or colliding */
.incident-registry .ir-incident {
  min-width: 0;
  overflow: hidden;
  width: 100%;
}
.incident-registry .ir-incident-top {
  flex-wrap: wrap;
  gap: 6px;
}
.incident-registry .ir-incident > b,
.incident-registry .ir-location {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.incident-registry .ir-incident-bottom {
  flex-wrap: wrap;
  gap: 6px;
}
.incident-registry .ir-evidence-card {
  overflow: hidden;
}
.incident-registry .ir-evidence-visual {
  height: auto;
  min-height: 205px;
  max-height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.incident-registry .ir-evidence-visual img {
  display: block;
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
}
`;