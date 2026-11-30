import argparse
import json
from pathlib import Path
from typing import Any

import cv2
import numpy as np

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
AI_ENGINE_DIR = ROOT_DIR / "ai-engine"
CANDIDATES_DIR = AI_ENGINE_DIR / "accident" / "outputs"
TRACKING_DIR = AI_ENGINE_DIR / "tracking" / "outputs"
EVIDENCE_DIR = CANDIDATES_DIR / "evidence"
SEARCH_DIRS = [ROOT_DIR / "datasets", AI_ENGINE_DIR, ROOT_DIR]


def find_video_for_stem(video_stem: str) -> Path | None:
    raw = video_stem.strip().lower()
    norm = raw.replace("_", " ").replace("-", " ")
    candidates: list[Path] = []
    for base in SEARCH_DIRS:
        if not base.exists():
            continue
        for ext in ("*.mp4", "*.avi", "*.mov", "*.mkv", "*.webm"):
            candidates.extend(base.rglob(ext))

    for p in candidates:
        p_raw = p.stem.lower()
        p_norm = p_raw.replace("_", " ").replace("-", " ")
        if p_raw == raw or p_norm == norm:
            return p

    parts = [part for part in norm.split() if len(part) >= 4]
    if parts:
        for p in candidates:
            p_norm = p.stem.lower().replace("_", " ").replace("-", " ")
            if all(part in p_norm for part in parts):
                return p
    return None


def load_frame_tracks(jsonl_path: Path, target_frame_idx: int | None) -> list[dict[str, Any]]:
    if not jsonl_path.exists():
        return []
    best_frame_idx: int | None = None
    best_diff = 10**9
    by_frame: dict[int, list[dict[str, Any]]] = {}

    with jsonl_path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                rec = json.loads(line)
            except json.JSONDecodeError:
                continue
            f_idx = rec.get("frame_index")
            if f_idx is None:
                continue
            f_int = int(f_idx)
            by_frame.setdefault(f_int, []).append(rec)
            if target_frame_idx is not None:
                diff = abs(f_int - target_frame_idx)
                if diff < best_diff:
                    best_diff = diff
                    best_frame_idx = f_int

    if best_frame_idx is not None:
        return by_frame.get(best_frame_idx, [])
    return next(iter(by_frame.values()), [])


def render_evidence_image(
    video_path: Path | None,
    tracks: list[dict[str, Any]],
    candidate: dict[str, Any],
    inc_id: str,
    video_stem: str,
    out_path: Path,
) -> Path:
    frame = None
    used_video = False
    target_frame = candidate.get("sampled_frame_index")

    if video_path is not None and video_path.exists():
        cap = cv2.VideoCapture(str(video_path))
        if cap.isOpened():
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
            if isinstance(target_frame, int) and target_frame >= 0:
                seek_idx = min(target_frame, max(0, total_frames - 1)) if total_frames > 0 else target_frame
                cap.set(cv2.CAP_PROP_POS_FRAMES, seek_idx)
            ok, img = cap.read()
            if (not ok or img is None) and total_frames > 0:
                cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                ok, img = cap.read()
            if ok and img is not None:
                frame = img
                used_video = True
        cap.release()

    if frame is None:
        frame = np.full((540, 960, 3), (22, 27, 36), dtype=np.uint8)
        cv2.rectangle(frame, (28, 56), (932, 508), (52, 64, 82), 2)
        lines = [
            f"NO SOURCE VIDEO FOUND FOR CLIP: {video_stem}",
            f"Candidate ID: {inc_id} | Frame: {target_frame} | Timestamp: {candidate.get('video_timestamp', 'N/A')}",
            f"Track IDs: {candidate.get('track_ids', [])} | Classes: {candidate.get('classes', [])}",
            f"IoU: {candidate.get('iou', 0.0)} | Center Dist: {candidate.get('center_dist_px', 0.0)} px",
            "Rendered from candidate metadata only. Attach matching .mp4 to extract frame pixels.",
        ]
        y = 115
        for text_line in lines:
            cv2.putText(frame, text_line, (56, y), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (215, 225, 238), 2)
            y += 58

    if used_video:
        highlight_tracks = set(candidate.get("track_ids") or [])
        for rec in tracks:
            bbox = rec.get("bbox") or rec.get("xyxy")
            if not (isinstance(bbox, list) and len(bbox) == 4):
                continue
            x1, y1, x2, y2 = [int(round(float(v))) for v in bbox]
            tid = rec.get("track_id", rec.get("id", "?"))
            cls_name = rec.get("class_name", rec.get("cls", "obj"))
            is_hit = tid in highlight_tracks
            color = (0, 180, 255) if is_hit else (110, 140, 160)
            thickness = 3 if is_hit else 1
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, thickness)
            label = f"{cls_name} ID:{tid}"
            cv2.putText(frame, label, (x1, max(20, y1 - 8)), cv2.FONT_HERSHEY_SIMPLEX, 0.55, color, 2)

    ts = candidate.get("video_timestamp", f"frame {target_frame}")
    iou = candidate.get("iou", 0.0)
    dist_px = candidate.get("center_dist_px", 0.0)
    src_tag = video_path.name if used_video and video_path else "METADATA-ONLY"
    banner = f"{inc_id} | {src_tag} | {ts} | IoU={iou} | dist={dist_px}px"
    cv2.rectangle(frame, (0, 0), (frame.shape[1], 34), (15, 20, 28), -1)
    cv2.putText(frame, banner, (12, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.52, (240, 245, 255), 2)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), frame)
    return out_path


def export_all_evidence() -> dict[str, str]:
    EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
    exported: dict[str, str] = {}

    for cand_file in sorted(CANDIDATES_DIR.glob("*_candidates.json")):
        if cand_file.name.endswith("_v2.json"):
            continue
        try:
            data = json.loads(cand_file.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue

        video_stem = cand_file.stem.replace("_candidates", "")
        video_path = find_video_for_stem(video_stem)
        jsonl_candidates = sorted(TRACKING_DIR.glob(f"{video_stem}_stride*.jsonl"))
        jsonl_path = jsonl_candidates[0] if jsonl_candidates else (TRACKING_DIR / f"{video_stem}_stride5.jsonl")

        for idx, item in enumerate(data.get("correlated_candidates", []), start=1):
            inc_id = f"AI-{video_stem.upper().replace(' ', '-')}-{idx:02d}"
            target_frame = item.get("sampled_frame_index")
            tracks = load_frame_tracks(jsonl_path, int(target_frame) if isinstance(target_frame, int) else None)
            out_file = EVIDENCE_DIR / f"{inc_id}.jpg"
            render_evidence_image(video_path, tracks, item, inc_id, video_stem, out_file)
            exported[inc_id] = str(out_file)

    return exported


def main() -> None:
    parser = argparse.ArgumentParser(description="Export annotated evidence snapshots for AEON candidates.")
    parser.add_argument("--incident-id", default=None, help="Optional single incident ID to export.")
    args = parser.parse_args()

    result = export_all_evidence()
    if args.incident_id:
        print(json.dumps({args.incident_id: result.get(args.incident_id)}, indent=2))
    else:
        print(f"Exported {len(result)} evidence snapshots to {EVIDENCE_DIR}")


if __name__ == "__main__":
    main()
