import argparse
import json
import math
from pathlib import Path

RIDER_VEHICLES = {"motorcycle", "bicycle"}


def bbox_iou(b1: list[float], b2: list[float]) -> float:
    x1 = max(b1[0], b2[0])
    y1 = max(b1[1], b2[1])
    x2 = min(b1[2], b2[2])
    y2 = min(b1[3], b2[3])
    inter_w = max(0.0, x2 - x1)
    inter_h = max(0.0, y2 - y1)
    inter_area = inter_w * inter_h
    if inter_area == 0.0:
        return 0.0
    area1 = max(0.0, b1[2] - b1[0]) * max(0.0, b1[3] - b1[1])
    area2 = max(0.0, b2[2] - b2[0]) * max(0.0, b2[3] - b2[1])
    union_area = area1 + area2 - inter_area
    return inter_area / union_area if union_area > 0.0 else 0.0


def center_distance(c1: list[float], c2: list[float]) -> float:
    return math.hypot(c1[0] - c2[0], c1[1] - c2[1])


def is_rider_pair(cls_a: str, cls_b: str) -> bool:
    pair = {cls_a, cls_b}
    return "person" in pair and bool(pair & RIDER_VEHICLES)


def analyze_jsonl(
    jsonl_path: Path,
    out_path: Path,
    iou_threshold: float = 0.05,
    dist_threshold: float = 40.0,
    ped_iou_threshold: float = 0.25,
    ped_dist_threshold: float = 65.0,
    min_stop_frames: int = 4,
    stop_window: int = 25,
    min_entry_speed: float = 1.5,
) -> None:
    if not jsonl_path.exists():
        raise FileNotFoundError(f"Tracking JSONL not found: {jsonl_path}")

    frames = []
    with jsonl_path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                frames.append(json.loads(line))

    track_history: dict[int, list[tuple[int, list[float], str]]] = {}
    raw_interactions = []

    for rec in frames:
        f_idx = rec["sampled_frame_index"]
        dets = [d for d in rec.get("detections", []) if d.get("track_id") is not None]

        for d in dets:
            tid = int(d["track_id"])
            track_history.setdefault(tid, []).append((f_idx, d["center_xy"], d["class_name"]))

        for i in range(len(dets)):
            for j in range(i + 1, len(dets)):
                a, b = dets[i], dets[j]
                if is_rider_pair(a["class_name"], b["class_name"]) or (a["class_name"] == "person" and b["class_name"] == "person"):
                    continue
                dist = round(center_distance(a["center_xy"], b["center_xy"]), 1)
                iou = round(bbox_iou(a["bbox_xyxy"], b["bbox_xyxy"]), 3)
                has_ped = "person" in (a["class_name"], b["class_name"])
                req_iou = ped_iou_threshold if has_ped else iou_threshold
                req_dist = ped_dist_threshold if has_ped else dist_threshold
                if iou >= req_iou and dist <= req_dist:
                    raw_interactions.append(
                        {
                            "sampled_frame_index": f_idx,
                            "track_ids": sorted([int(a["track_id"]), int(b["track_id"])]),
                            "classes": [a["class_name"], b["class_name"]],
                            "center_dist_px": dist,
                            "iou": iou,
                        }
                    )

    # Detect sustained stops (moving >= 10 px/step then staying <= 2.5 px/step for min_stop_frames)
    sustained_stops = []
    for tid, pts in track_history.items():
        steps = []
        for k in range(1, len(pts)):
            prev_f, prev_c, cls_name = pts[k - 1]
            curr_f, curr_c, _ = pts[k]
            df = curr_f - prev_f
            if df <= 0 or df > 2:
                steps.append((curr_f, None, cls_name))
                continue
            spd = center_distance(prev_c, curr_c) / df
            steps.append((curr_f, spd, cls_name))

        for m in range(1, len(steps) - min_stop_frames + 1):
            _, prev_spd, cls_name = steps[m - 1]
            if prev_spd is None or prev_spd < min_entry_speed:
                continue
            window = steps[m : m + min_stop_frames]
            if all(s is not None and s <= 2.5 for _, s, _ in window):
                sustained_stops.append(
                    {
                        "track_id": tid,
                        "class": cls_name,
                        "stop_start_frame": window[0][0],
                        "stop_end_frame": window[-1][0],
                        "entry_speed_px_per_step": round(prev_spd, 2),
                        "avg_stopped_speed": round(sum(s for _, s, _ in window) / len(window), 2),
                    }
                )
                break

    # Correlate close vehicle/pedestrian interactions with sustained stops
    correlated_incidents = []
    for inter in raw_interactions:
        f_idx = inter["sampled_frame_index"]
        tids = set(inter["track_ids"])
        matching_stops = [
            st
            for st in sustained_stops
            if st["track_id"] in tids and abs(st["stop_start_frame"] - f_idx) <= stop_window
        ]
        if matching_stops:
            correlated_incidents.append(
                {
                    "sampled_frame_index": f_idx,
                    "track_ids": inter["track_ids"],
                    "classes": inter["classes"],
                    "iou": inter["iou"],
                    "center_dist_px": inter["center_dist_px"],
                    "associated_stops": matching_stops,
                    "priority": "high_priority_review",
                }
            )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    summary = {
        "source_jsonl": str(jsonl_path),
        "sampled_frames_analyzed": len(frames),
        "filtered_close_interactions": len(raw_interactions),
        "sustained_stop_events": len(sustained_stops),
        "correlated_incident_candidates": len(correlated_incidents),
        "disclaimer": "Candidate signals only for human review; not proof of an accident or injury.",
        "correlated_candidates": correlated_incidents,
        "sustained_stops": sustained_stops,
        "sample_close_interactions": raw_interactions[:15],
    }

    out_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(
        f"Analyzed {len(frames)} frames | close_interactions={len(raw_interactions)} | "
        f"sustained_stops={len(sustained_stops)} | correlated={len(correlated_incidents)} | out={out_path}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Refined candidate incident analyzer for AEON")
    parser.add_argument("--jsonl", required=True, type=Path, help="Input tracking JSONL path")
    parser.add_argument("--out", required=True, type=Path, help="Output candidate summary JSON path")
    parser.add_argument("--iou-threshold", type=float, default=0.05, help="Minimum vehicle-vehicle bounding box IoU")
    parser.add_argument("--dist-threshold", type=float, default=40.0, help="Maximum vehicle-vehicle center distance in pixels")
    parser.add_argument("--min-stop-frames", type=int, default=4, help="Consecutive low-speed frames for a stop")
    parser.add_argument("--stop-window", type=int, default=25, help="Max frame gap between interaction and stop")
    parser.add_argument("--min-entry-speed", type=float, default=1.5, help="Minimum prior speed before a stop")
    args = parser.parse_args()
    analyze_jsonl(
        args.jsonl,
        args.out,
        iou_threshold=args.iou_threshold,
        dist_threshold=args.dist_threshold,
        min_stop_frames=args.min_stop_frames,
        stop_window=args.stop_window,
        min_entry_speed=args.min_entry_speed,
    )


if __name__ == "__main__":
    main()

