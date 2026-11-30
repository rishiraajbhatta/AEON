import argparse
import json
import time
from pathlib import Path
from ultralytics import YOLO

DEFAULT_MODEL = Path(r"D:\AEON\ai-engine\models\yolov8n.pt")
ROAD_USER_CLASS_IDS = [0, 1, 2, 3, 5, 7]


def run_tracking(
    video_path: Path,
    output_path: Path,
    model_path: Path = DEFAULT_MODEL,
    imgsz: int = 640,
    vid_stride: int = 5,
    conf: float = 0.35,
) -> None:
    if not video_path.exists():
        raise FileNotFoundError(f"Video not found: {video_path}")
    if not model_path.exists():
        raise FileNotFoundError(f"Model not found: {model_path}")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    model = YOLO(str(model_path))

    start_time = time.time()
    frame_idx = 0
    total_detections = 0

    stream = model.track(
        source=str(video_path),
        imgsz=imgsz,
        vid_stride=vid_stride,
        conf=conf,
        classes=ROAD_USER_CLASS_IDS,
        tracker="bytetrack.yaml",
        device="cpu",
        persist=True,
        verbose=False,
        stream=True,
    )

    with output_path.open("w", encoding="utf-8") as out_f:
        for result in stream:
            frame_idx += 1
            boxes_data = []
            if result.boxes is not None and len(result.boxes) > 0:
                xyxy_list = result.boxes.xyxy.cpu().tolist()
                conf_list = result.boxes.conf.cpu().tolist()
                cls_list = result.boxes.cls.cpu().tolist()
                ids_list = (
                    result.boxes.id.int().cpu().tolist()
                    if result.boxes.id is not None
                    else [None] * len(xyxy_list)
                )

                for bbox, det_conf, cls_id, track_id in zip(
                    xyxy_list, conf_list, cls_list, ids_list
                ):
                    x1, y1, x2, y2 = [round(float(v), 1) for v in bbox]
                    cx = round((x1 + x2) / 2.0, 1)
                    cy = round((y1 + y2) / 2.0, 1)
                    cls_int = int(cls_id)
                    boxes_data.append(
                        {
                            "track_id": int(track_id) if track_id is not None else None,
                            "class_id": cls_int,
                            "class_name": model.names.get(cls_int, str(cls_int)),
                            "confidence": round(float(det_conf), 3),
                            "bbox_xyxy": [x1, y1, x2, y2],
                            "center_xy": [cx, cy],
                        }
                    )

            total_detections += len(boxes_data)
            record = {
                "sampled_frame_index": frame_idx,
                "video": video_path.name,
                "detections": boxes_data,
            }
            out_f.write(json.dumps(record) + "\n")

    elapsed = round(time.time() - start_time, 2)
    print(
        f"Done: {video_path.name} | sampled_frames={frame_idx} | "
        f"detections={total_detections} | elapsed={elapsed}s | out={output_path}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="AEON CPU YOLOv8 tracker telemetry runner")
    parser.add_argument("--video", required=True, type=Path, help="Path to input video file")
    parser.add_argument("--out", required=True, type=Path, help="Path to output JSONL file")
    parser.add_argument("--model", default=DEFAULT_MODEL, type=Path, help="Path to YOLO .pt model")
    parser.add_argument("--imgsz", default=640, type=int, help="Inference image size")
    parser.add_argument("--vid-stride", default=5, type=int, help="Frame stride")
    parser.add_argument("--conf", default=0.35, type=float, help="Confidence threshold")
    args = parser.parse_args()

    run_tracking(
        video_path=args.video,
        output_path=args.out,
        model_path=args.model,
        imgsz=args.imgsz,
        vid_stride=args.vid_stride,
        conf=args.conf,
    )


if __name__ == "__main__":
    main()