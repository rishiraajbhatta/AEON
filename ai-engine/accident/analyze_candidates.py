import argparse
import json
import math
from pathlib import Path

RIDER_VEHICLES = {"motorcycle", "bicycle"}
VEHICLE_CLASSES = {"car", "motorcycle", "bicycle", "bus", "truck"}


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


def bbox_aspect_ratio(bbox: list[float]) -> float:
    w = max(1.0, float(bbox[2]) - float(bbox[0]))
    h = max(1.0, float(bbox[3]) - float(bbox[1]))
    return w / h


def angle_diff_deg(a: float, b: float) -> float:
    diff = abs(a - b) % 360.0
    return 360.0 - diff if diff > 180.0 else diff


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
    enable_solo_anomalies: bool = True,
    max_duplicate_iou: float = 0.90,
) -> None:
    if not jsonl_path.exists():
        raise FileNotFoundError(f"Tracking JSONL not found: {jsonl_path}")

    frames = []
    with jsonl_path.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                frames.append(json.loads(line))

    track_history: dict[int, list[tuple[int, list[float], list[float], str]]] = {}
    raw_interactions = []

    for rec in frames:
        f_idx = rec["sampled_frame_index"]
        dets = [d for d in rec.get("detections", []) if d.get("track_id") is not None]

        for d in dets:
            tid = int(d["track_id"])
            track_history.setdefault(tid, []).append(
                (f_idx, d["center_xy"], d["bbox_xyxy"], d["class_name"])
            )

        for i in range(len(dets)):
            for j in range(i + 1, len(dets)):
                a, b = dets[i], dets[j]
                if is_rider_pair(a["class_name"], b["class_name"]) or (
                    a["class_name"] == "person" and b["class_name"] == "person"
                ):
                    continue
                dist = round(center_distance(a["center_xy"], b["center_xy"]), 1)
                iou = round(bbox_iou(a["bbox_xyxy"], b["bbox_xyxy"]), 3)
                has_ped = "person" in (a["class_name"], b["class_name"])
                req_iou = ped_iou_threshold if has_ped else iou_threshold
                req_dist = ped_dist_threshold if has_ped else dist_threshold
                is_duplicate_box = (not has_ped) and (iou >= max_duplicate_iou) and (dist <= 12.0)
                if (not is_duplicate_box) and iou >= req_iou and dist <= req_dist:
                    raw_interactions.append(
                        {
                            "sampled_frame_index": f_idx,
                            "track_ids": sorted([int(a["track_id"]), int(b["track_id"])]),
                            "classes": [a["class_name"], b["class_name"]],
                            "center_dist_px": dist,
                            "iou": iou,
                            "incident_type": "multi_object_collision",
                        }
                    )

    # Detect sustained stops
    sustained_stops = []
    for tid, pts in track_history.items():
        steps = []
        for k in range(1, len(pts)):
            prev_f, prev_c, _, cls_name = pts[k - 1]
            curr_f, curr_c, _, _ = pts[k]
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
    seen_keys: set[tuple] = set()

    for inter in raw_interactions:
        f_idx = inter["sampled_frame_index"]
        tids = set(inter["track_ids"])
        matching_stops = [
            st
            for st in sustained_stops
            if st["track_id"] in tids and abs(st["stop_start_frame"] - f_idx) <= stop_window
        ]
        if matching_stops:
            key = ("multi", f_idx, tuple(inter["track_ids"]))
            if key not in seen_keys:
                seen_keys.add(key)
                sev_score = round(110.0 + inter["iou"] * 50.0 + len(matching_stops) * 10.0, 2)
                correlated_incidents.append(
                    {
                        "sampled_frame_index": f_idx,
                        "track_ids": inter["track_ids"],
                        "classes": inter["classes"],
                        "iou": inter["iou"],
                        "center_dist_px": inter["center_dist_px"],
                        "associated_stops": matching_stops,
                        "incident_type": "multi_object_collision",
                        "severity_score": sev_score,
                        "priority": "high_priority_review",
                    }
                )

    # Multi-signal solo crash detection (rollover/flip, overspeed impact, barrier/pole deflection)
    solo_anomalies = []
    if enable_solo_anomalies:
        for tid, pts in track_history.items():
            if len(pts) < 6:
                continue
            veh_classes = sorted({p[3] for p in pts if p[3] in VEHICLE_CLASSES})
            if not veh_classes:
                continue
            primary_cls = pts[-1][3] if pts[-1][3] in VEHICLE_CLASSES else veh_classes[0]

            net_disp = center_distance(pts[0][1], pts[-1][1])
            if net_disp < 45.0:
                continue

            steps_all: list[tuple[int, float, float, float]] = []
            headings: list[tuple[int, float]] = []
            for k in range(1, len(pts)):
                f0, c0, _, _ = pts[k - 1]
                f1, c1, _, _ = pts[k]
                df = f1 - f0
                if df <= 0 or df > 5:
                    continue
                dx = c1[0] - c0[0]
                dy = c1[1] - c0[1]
                dist = math.hypot(dx, dy)
                spd = dist / df
                steps_all.append((f1, spd, dx, dy))
                if dist >= 4.0:
                    headings.append((f1, math.degrees(math.atan2(dy, dx))))

            if len(steps_all) < 5:
                continue

            peak_idx = max(range(len(steps_all)), key=lambda i: steps_all[i][1])
            peak_frame, peak_spd, _, _ = steps_all[peak_idx]
            if peak_spd < 24.0:
                continue

            post_steps = steps_all[peak_idx + 1 :]
            if not post_steps:
                continue

            min_post_spd = min(s for _, s, _, _ in post_steps)
            track_stops = [st for st in sustained_stops if st["track_id"] == tid]

            # Corroborating physical crash signals after peak speed
            signals: list[str] = []

            # A) Severe deceleration (>= 78% speed drop to <= 4.5 px/step)
            if min_post_spd <= min(4.5, peak_spd * 0.22):
                signals.append("severe_deceleration")

            # B) Bounding-box aspect distortion (rolling/flipping)
            ratios = [bbox_aspect_ratio(p[2]) for p in pts]
            ar_span = round(max(ratios) - min(ratios), 2)
            if ar_span >= 0.85:
                signals.append("aspect_flip_distortion")

            # C) Detector class flicker across distinct vehicle types during violent motion
            if len(veh_classes) >= 3:
                signals.append("multi_class_roll_flicker")

            # D) Upward vertical bounce/launch or sharp trajectory deflection (65-145 deg)
            has_bounce_or_turn = any(dy <= -15.0 for _, _, _, dy in post_steps)
            deflection_deg = 0.0
            impact_frame = peak_frame
            for h_i in range(1, len(headings)):
                f_prev, ang_prev = headings[h_i - 1]
                f_curr, ang_curr = headings[h_i]
                if f_curr >= peak_frame and (f_curr - f_prev) <= 4:
                    turn = angle_diff_deg(ang_prev, ang_curr)
                    if 65.0 <= turn <= 145.0:
                        has_bounce_or_turn = True
                        deflection_deg = max(deflection_deg, turn)
                        impact_frame = f_curr
                        break
            if has_bounce_or_turn:
                signals.append("trajectory_deflection_or_bounce")

            if len(signals) >= 2:
                if "aspect_flip_distortion" in signals or "multi_class_roll_flicker" in signals:
                    inc_type = "solo_spin_roll_crash"
                elif deflection_deg >= 65.0:
                    inc_type = "solo_barrier_or_deflection_crash"
                else:
                    inc_type = "solo_overspeed_crash"

                # Pick the frame of sharpest transition after peak speed for snapshot clarity
                snap_frame = impact_frame
                if snap_frame == peak_frame:
                    slow_candidates = [f for f, s, _, _ in post_steps if s <= 4.5]
                    if slow_candidates:
                        snap_frame = slow_candidates[0]

                sev_score = round(85.0 + len(signals) * 8.0 + min(20.0, peak_spd * 0.4), 2)
                an_item = {
                    "sampled_frame_index": snap_frame,
                    "track_ids": [tid],
                    "classes": [primary_cls],
                    "iou": 0.0,
                    "center_dist_px": 0.0,
                    "peak_speed_px_per_step": round(peak_spd, 2),
                    "aspect_ratio_span": ar_span,
                    "crash_signals": signals,
                    "associated_stops": track_stops,
                    "incident_type": inc_type,
                    "severity_score": sev_score,
                    "priority": "high_priority_review",
                }
                solo_anomalies.append(an_item)
                correlated_incidents.append(an_item)

    correlated_incidents.sort(
        key=lambda item: (
            -float(item.get("severity_score") or 0.0),
            int(item.get("sampled_frame_index") or 0),
        )
    )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    summary = {
        "source_jsonl": str(jsonl_path),
        "sampled_frames_analyzed": len(frames),
        "filtered_close_interactions": len(raw_interactions),
        "sustained_stop_events": len(sustained_stops),
        "solo_vehicle_anomalies": len(solo_anomalies),
        "correlated_incident_candidates": len(correlated_incidents),
        "disclaimer": "Candidate signals only for human review; not proof of an accident or injury.",
        "correlated_candidates": correlated_incidents,
        "solo_anomalies": solo_anomalies,
        "sustained_stops": sustained_stops,
        "sample_close_interactions": raw_interactions[:15],
    }

    out_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(
        f"Analyzed {len(frames)} frames | close_interactions={len(raw_interactions)} | "
        f"sustained_stops={len(sustained_stops)} | solo_anomalies={len(solo_anomalies)} | "
        f"correlated={len(correlated_incidents)} | out={out_path}"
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
    parser.add_argument("--disable-solo-anomalies", action="store_true", help="Disable single-vehicle crash anomaly rules")
    args = parser.parse_args()
    analyze_jsonl(
        args.jsonl,
        args.out,
        iou_threshold=args.iou_threshold,
        dist_threshold=args.dist_threshold,
        min_stop_frames=args.min_stop_frames,
        stop_window=args.stop_window,
        min_entry_speed=args.min_entry_speed,
        enable_solo_anomalies=not args.disable_solo_anomalies,
    )


if __name__ == "__main__":
    main()
