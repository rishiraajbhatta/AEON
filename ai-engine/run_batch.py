import argparse
import json
import subprocess
import sys
from pathlib import Path

import cv2


def get_video_fps(video_path: Path) -> float:
    cap = cv2.VideoCapture(str(video_path))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    cap.release()
    return float(fps) if fps > 0 else 30.0


def format_timestamp(sampled_frame_idx: int, vid_stride: int, fps: float) -> str:
    raw_frame = max(0, (sampled_frame_idx - 1) * vid_stride)
    total_seconds = raw_frame / fps
    minutes = int(total_seconds // 60)
    seconds = total_seconds % 60
    return f"{minutes:02d}:{seconds:05.2f}"


def main() -> None:
    parser = argparse.ArgumentParser(description="AEON Serial Batch Video Telemetry & Triage Runner")
    parser.add_argument("--dataset-dir", required=True, type=Path, help="Root folder containing .mp4 files")
    parser.add_argument("--vid-stride", type=int, default=5, help="Frame sampling stride")
    parser.add_argument("--force-retrack", action="store_true", help="Re-run tracker even if JSONL exists")
    args = parser.parse_args()

    engine_dir = Path(__file__).resolve().parent
    tracker_script = engine_dir / "tracking" / "run_tracker.py"
    analyzer_script = engine_dir / "accident" / "analyze_candidates.py"
    track_out_dir = engine_dir / "tracking" / "outputs"
    cand_out_dir = engine_dir / "accident" / "outputs"
    track_out_dir.mkdir(parents=True, exist_ok=True)
    cand_out_dir.mkdir(parents=True, exist_ok=True)

    videos = sorted(args.dataset_dir.rglob("*.mp4"))
    if not videos:
        print(f"No .mp4 files found under {args.dataset_dir}")
        return

    batch_records = []
    for video_path in videos:
        rel_stem = "_".join(video_path.relative_to(args.dataset_dir).with_suffix("").parts).lower()
        jsonl_path = track_out_dir / f"{rel_stem}_stride{args.vid_stride}.jsonl"
        cand_path = cand_out_dir / f"{rel_stem}_candidates.json"

        if args.force_retrack or not jsonl_path.exists():
            subprocess.run(
                [
                    sys.executable,
                    str(tracker_script),
                    "--video",
                    str(video_path),
                    "--out",
                    str(jsonl_path),
                    "--vid-stride",
                    str(args.vid_stride),
                ],
                check=True,
            )

        subprocess.run(
            [
                sys.executable,
                str(analyzer_script),
                "--jsonl",
                str(jsonl_path),
                "--out",
                str(cand_path),
            ],
            check=True,
        )

        report = json.loads(cand_path.read_text(encoding="utf-8"))
        fps = get_video_fps(video_path)
        for item in report.get("correlated_candidates", []):
            item["video_timestamp"] = format_timestamp(item["sampled_frame_index"], args.vid_stride, fps)

        cand_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

        batch_records.append(
            {
                "video": str(video_path.relative_to(args.dataset_dir)),
                "fps": round(fps, 2),
                "sampled_frames": report["sampled_frames_analyzed"],
                "close_interactions": report["filtered_close_interactions"],
                "sustained_stops": report["sustained_stop_events"],
                "correlated_incidents": report["correlated_incident_candidates"],
                "candidates_file": str(cand_path),
            }
        )

    master_path = cand_out_dir / "batch_summary.json"
    master_summary = {
        "dataset_dir": str(args.dataset_dir),
        "vid_stride": args.vid_stride,
        "total_videos": len(batch_records),
        "total_correlated_incidents": sum(r["correlated_incidents"] for r in batch_records),
        "videos": batch_records,
    }
    master_path.write_text(json.dumps(master_summary, indent=2), encoding="utf-8")
    print(f"Batch complete: {len(batch_records)} videos | master_summary={master_path}")


if __name__ == "__main__":
    main()