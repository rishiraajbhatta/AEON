import json
import subprocess
import os
import sqlite3
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Optional

from fastapi import File, UploadFile, BackgroundTasks, FastAPI, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

ROOT_DIR = Path(__file__).resolve().parent.parent
AI_ENGINE_DIR = ROOT_DIR / "ai-engine"
CANDIDATES_DIR = AI_ENGINE_DIR / "accident" / "outputs"
TRACKING_DIR = AI_ENGINE_DIR / "tracking" / "outputs"
DB_PATH = Path(__file__).resolve().parent / "aeon.db"

if str(AI_ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(AI_ENGINE_DIR))

from tracking.run_tracker import run_tracking
from accident.analyze_candidates import analyze_jsonl
from accident.export_evidence import load_frame_tracks, render_evidence_image

IncidentStatus = Literal["ACTIVE", "VERIFYING", "RESOLVED", "REJECTED"]
ReviewState = Literal["PENDING REVIEW", "VERIFIED", "FALSE POSITIVE", "NEEDS REVIEW"]


class ReviewUpdateRequest(BaseModel):
    review: ReviewState
    status: IncidentStatus
    note: str = ""


class NotifyRequest(BaseModel):
    channel: str = "CONTROL_ROOM_DESK"
    note: str = ""


def init_db() -> None:
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS incident_reviews (
                incident_id TEXT PRIMARY KEY,
                review TEXT NOT NULL,
                status TEXT NOT NULL,
                note TEXT NOT NULL DEFAULT '',
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS notification_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_id TEXT NOT NULL,
                channel TEXT NOT NULL,
                note TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def load_saved_reviews() -> dict[str, dict]:
    init_db()
    with sqlite3.connect(DB_PATH) as conn:
        rows = conn.execute(
            "SELECT incident_id, review, status, note, updated_at FROM incident_reviews"
        ).fetchall()
    return {
        r[0]: {
            "review": r[1],
            "status": r[2],
            "note": r[3],
            "updatedAt": r[4],
        }
        for r in rows
    }


def build_incidents() -> list[dict]:
    saved = load_saved_reviews()
    incidents: list[dict] = []

    if CANDIDATES_DIR.exists():
        for cand_file in sorted(CANDIDATES_DIR.glob("*_candidates.json")):
            if cand_file.name.endswith("_v2.json"):
                continue
            try:
                data = json.loads(cand_file.read_text(encoding="utf-8"))
            except json.JSONDecodeError:
                continue

            video_stem = cand_file.stem.replace("_candidates", "")
            correlated = data.get("correlated_candidates", [])
            for idx, item in enumerate(correlated, start=1):
                inc_id = f"AI-{video_stem.upper().replace(' ', '-')}-{idx:02d}"
                classes = item.get("classes", ["vehicle"])
                iou = float(item.get("iou", 0.0))
                dist_px = float(item.get("center_dist_px", 0.0))
                ts = item.get("video_timestamp", f"frame {item.get('sampled_frame_index', '?')}")
                conf_score = min(99, max(55, int(round(65 + min(25.0, iou * 100) + max(0.0, (40.0 - dist_px) * 0.2)))))

                default_inc = {
                    "id": inc_id,
                    "type": "Vehicle-to-vehicle candidate" if "person" not in classes else "Vehicle-pedestrian proximity candidate",
                    "location": f"AI-Engine Clip: {video_stem} (Sampled/Simulated Input)",
                    "time": ts,
                    "confidence": conf_score,
                    "status": "ACTIVE",
                    "severity": "CRITICAL" if item.get("priority") == "high_priority_review" else "HIGH",
                    "coordinates": [77.5946, 12.9716],
                    "description": (
                        f"Candidate signal from {video_stem}_candidates.json at {ts} "
                        f"(tracks {item.get('track_ids')}, IoU={iou}, dist={dist_px}px). "
                        "Human verification required; not proof of an accident or injury."
                    ),
                    "camera": f"AI-{idx:02d}",
                    "cameraName": video_stem,
                    "objects": classes,
                    "review": "PENDING REVIEW",
                    "sourceFile": cand_file.name,
                    "isSampleData": True,
                }

                if inc_id in saved:
                    default_inc["review"] = saved[inc_id]["review"]
                    default_inc["status"] = saved[inc_id]["status"]
                    default_inc["reviewNote"] = saved[inc_id]["note"]
                    default_inc["updatedAt"] = saved[inc_id]["updatedAt"]

                incidents.append(default_inc)

    return incidents


app = FastAPI(title="AEON Backend API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "aeon-backend",
        "disclaimer": "Candidate signals only for human review; not proof of an accident or injury.",
    }


@app.get("/api/summary")
def summary() -> dict:
    summary_path = CANDIDATES_DIR / "batch_summary.json"
    if not summary_path.exists():
        return {"total_videos": 0, "total_correlated_incidents": 0, "videos": []}
    return json.loads(summary_path.read_text(encoding="utf-8"))


@app.get("/api/incidents")
def list_incidents() -> dict:
    items = build_incidents()
    return {
        "count": len(items),
        "disclaimer": "Candidate signals only for human review; not proof of an accident or injury.",
        "incidents": items,
    }


@app.patch("/api/incidents/{incident_id}/review")
def update_review(incident_id: str, payload: ReviewUpdateRequest) -> dict:
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            INSERT INTO incident_reviews (incident_id, review, status, note, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(incident_id) DO UPDATE SET
                review = excluded.review,
                status = excluded.status,
                note = excluded.note,
                updated_at = excluded.updated_at
            """,
            (incident_id, payload.review, payload.status, payload.note, now),
        )
        conn.commit()
    return {
        "incident_id": incident_id,
        "review": payload.review,
        "status": payload.status,
        "note": payload.note,
        "updatedAt": now,
    }


@app.get("/api/notifications")
def list_notifications(limit: int = 25) -> dict:
    init_db()
    safe_limit = max(1, min(200, int(limit)))
    with sqlite3.connect(DB_PATH) as conn:
        rows = conn.execute(
            """
            SELECT id, incident_id, channel, note, created_at
            FROM notification_logs
            ORDER BY id DESC
            LIMIT ?
            """,
            (safe_limit,),
        ).fetchall()
    items = [
        {
            "id": r[0],
            "incident_id": r[1],
            "channel": r[2],
            "note": r[3],
            "createdAt": r[4],
        }
        for r in rows
    ]
    return {"count": len(items), "notifications": items}


@app.post("/api/incidents/{incident_id}/notify")
def log_notification(incident_id: str, payload: NotifyRequest) -> dict:
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    webhook_url = (os.environ.get("AEON_EMERGENCY_WEBHOOK_URL") or "").strip()
    delivery_mode = "local_audit_log"
    webhook_status: Optional[int] = None

    if webhook_url:
        try:
            body = json.dumps(
                {
                    "incident_id": incident_id,
                    "channel": payload.channel,
                    "note": payload.note,
                    "dispatched_at": now,
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                webhook_url,
                data=body,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                webhook_status = resp.getcode()
                delivery_mode = "webhook_dispatched"
        except (urllib.error.URLError, TimeoutError, ValueError):
            delivery_mode = "local_audit_fallback"

    with sqlite3.connect(DB_PATH) as conn:
        cur = conn.execute(
            """
            INSERT INTO notification_logs (incident_id, channel, note, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (incident_id, payload.channel, payload.note, now),
        )
        conn.commit()
        log_id = cur.lastrowid
    return {
        "id": log_id,
        "incident_id": incident_id,
        "channel": payload.channel,
        "note": payload.note,
        "createdAt": now,
        "deliveryMode": delivery_mode,
        "webhookStatus": webhook_status,
        "note_disclaimer": "Logged in local AEON prototype; does not dispatch external emergency services unless AEON_EMERGENCY_WEBHOOK_URL is configured.",
    }




EVIDENCE_DIR = CANDIDATES_DIR / "evidence"
UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)



@app.get("/api/evidence/{incident_id}")
def get_evidence(incident_id: str) -> FileResponse:
    safe_id = Path(incident_id).name
    img_path = EVIDENCE_DIR / f"{safe_id}.jpg"
    if not img_path.exists():
        raise HTTPException(status_code=404, detail=f"No evidence snapshot for {safe_id}")
    return FileResponse(path=str(img_path), media_type="image/jpeg")

@app.post("/api/analyze")
def analyze_video(video_path: str, vid_stride: int = 3, force_retrack: bool = False) -> dict:
    vp = Path(video_path)
    if not vp.exists():
        raise HTTPException(status_code=404, detail=f"Video not found: {video_path}")

    stem = vp.stem.lower()
    jsonl_path = TRACKING_DIR / f"{stem}_stride{vid_stride}.jsonl"
    cand_path = CANDIDATES_DIR / f"{stem}_candidates.json"

    if force_retrack or not jsonl_path.exists():
        run_tracking(video_path=vp, output_path=jsonl_path, vid_stride=vid_stride)

    analyze_jsonl(jsonl_path=jsonl_path, out_path=cand_path)
    return json.loads(cand_path.read_text(encoding="utf-8"))


@app.get("/api/uploads/{filename}")
def get_upload_snapshot(filename: str) -> FileResponse:
    safe_name = Path(filename).name
    img_path = UPLOAD_DIR / safe_name
    if not img_path.exists():
        raise HTTPException(status_code=404, detail=f"Snapshot not found: {safe_name}")
    return FileResponse(path=str(img_path), media_type="image/jpeg")


@app.post("/api/upload-detect")
async def upload_and_detect(
    file: UploadFile = File(...),
    vid_stride: int = 3,
    force_retrack: bool = True,
) -> dict:
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing video filename.")

    safe_stem = Path(file.filename).stem.lower().replace(" ", "_") or "uploaded_clip"
    ext = Path(file.filename).suffix.lower() or ".mp4"
    saved_video = UPLOAD_DIR / f"{safe_stem}{ext}"

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded video file is empty.")
    saved_video.write_bytes(content)

    jsonl_path = TRACKING_DIR / f"upload_{safe_stem}_stride{vid_stride}.jsonl"
    cand_path = CANDIDATES_DIR / f"upload_{safe_stem}_candidates.json"

    if force_retrack or not jsonl_path.exists():
        run_tracking(video_path=saved_video, output_path=jsonl_path, vid_stride=vid_stride)

    analyze_jsonl(jsonl_path=jsonl_path, out_path=cand_path)

    analysis: dict = {}
    if cand_path.exists():
        try:
            loaded = json.loads(cand_path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict):
                analysis = loaded
        except Exception:
            analysis = {}

    correlated = analysis.get("correlated_candidates") or []
    snap_name = f"{safe_stem}_moment.jpg"
    snap_path = UPLOAD_DIR / snap_name

    if correlated:
        top = correlated[0]
        frame_idx = top.get("sampled_frame_index")
        tracks = load_frame_tracks(jsonl_path, frame_idx if isinstance(frame_idx, int) else None)
        render_evidence_image(
            video_path=saved_video,
            tracks=tracks,
            candidate=top,
            inc_id=f"UPLOAD-{safe_stem.upper()}",
            video_stem=safe_stem,
            out_path=snap_path,
        )
        raw_conf = top.get("confidence") or top.get("score")
        if raw_conf is not None:
            conf_val = float(raw_conf)
            conf_pct = round(conf_val * 100, 1) if conf_val <= 1.0 else round(conf_val, 1)
        else:
            iou_val = float(top.get("iou") or 0.0)
            sev_val = float(top.get("severity_score") or 0.0)
            signals_count = len(top.get("crash_signals") or [])
            stop_bonus = 25.0 if (top.get("associated_stops") or analysis.get("sustained_stop_events")) else 0.0
            solo_bonus = max(0.0, (sev_val - 85.0) * 0.45) + signals_count * 2.5 if sev_val > 0 else 0.0
            conf_pct = round(min(98.5, max(62.0, 55.0 + iou_val * 300.0 + stop_bonus + solo_bonus)), 1)

        moment_val = top.get("video_timestamp") or top.get("timestamp_sec")
        if not moment_val:
            moment_val = f"Frame {frame_idx}" if frame_idx is not None else "Crash candidate frame"

        upload_inc_id = f"UPLOAD-{safe_stem.upper()}"
        return {
            "crash_detected": True,
            "incident_id": upload_inc_id,
            "filename": file.filename,
            "confidence_pct": conf_pct,
            "moment": moment_val,
            "sampled_frame_index": frame_idx,
            "candidates_count": len(correlated),
            "incident_type": top.get("incident_type", "multi_object_collision"),
            "crash_signals": top.get("crash_signals", []),
            "screenshot_url": f"http://127.0.0.1:8000/api/uploads/{snap_name}",
            "disclaimer": "Candidate signal only for human review; not proof of an accident or injury.",
        }

    render_evidence_image(
        video_path=saved_video,
        tracks=load_frame_tracks(jsonl_path, None),
        candidate={"sampled_frame_index": 0, "video_timestamp": "00:00", "classes": [], "track_ids": []},
        inc_id=f"INSPECT-{safe_stem.upper()}",
        video_stem=safe_stem,
        out_path=snap_path,
    )
    return {
        "crash_detected": False,
        "filename": file.filename,
        "confidence_pct": 0.0,
        "moment": "No crash moment correlated",
        "sampled_frame_index": None,
        "candidates_count": 0,
        "screenshot_url": f"http://127.0.0.1:8000/api/uploads/{snap_name}",
        "disclaimer": "No crash candidate correlated; candidate signals only for human review.",
    }
