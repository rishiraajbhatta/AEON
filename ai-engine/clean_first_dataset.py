import csv
import hashlib
import re
import shutil
from pathlib import Path
from PIL import Image

SOURCE_ROOT = Path(r"D:\AEON\datasets\cctv_accident_dataset\data")
OUTPUT_ROOT = Path(r"D:\AEON\datasets\cctv_accident_dataset_cleaned")
MANIFEST_PATH = OUTPUT_ROOT / "manifest.csv"

SPLITS = ("train", "val", "test")
CLASSES = ("Accident", "Non Accident")


def sha256_file(file_path: Path) -> str:
    h = hashlib.sha256()
    with file_path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def extract_group_key(filename: str) -> str:
    stem = Path(filename).stem
    match = re.match(r"^(test\d+)_\d+$", stem)
    if match:
        return match.group(1)
    return f"file:{stem}"


def main() -> None:
    if not SOURCE_ROOT.exists():
        raise FileNotFoundError(f"Source dataset not found: {SOURCE_ROOT}")

    records = []
    by_hash = {}

    for split in SPLITS:
        for label in CLASSES:
            folder = SOURCE_ROOT / split / label
            if not folder.exists():
                continue
            for img_path in sorted(folder.iterdir()):
                if not img_path.is_file() or img_path.suffix.lower() not in {".jpg", ".jpeg"}:
                    continue

                digest = sha256_file(img_path)
                try:
                    with Image.open(img_path) as im:
                        im.verify()
                    readable = True
                except Exception:
                    readable = False

                rec = {
                    "source_path": str(img_path),
                    "original_split": split,
                    "original_label": label,
                    "sha256": digest,
                    "group_key": extract_group_key(img_path.name),
                    "readable": readable,
                    "final_split": "",
                    "final_label": "",
                    "status": "pending",
                    "reason": "",
                }
                records.append(rec)
                by_hash.setdefault(digest, []).append(rec)

    conflicting_hashes = set()
    for digest, group in by_hash.items():
        labels_in_group = {r["original_label"] for r in group}
        if len(labels_in_group) > 1:
            conflicting_hashes.add(digest)

    # Assign preferred split per sequence group so related test8_*/test9_* frames stay together
    group_target_split = {}
    for rec in records:
        gk = rec["group_key"]
        if gk.startswith("test"):
            group_target_split[gk] = "train"
        elif gk not in group_target_split:
            group_target_split[gk] = rec["original_split"]

    seen_clean_hashes = set()
    kept_counts = {s: {"Accident": 0, "Non Accident": 0} for s in SPLITS}
    excluded_count = 0

    for rec in records:
        digest = rec["sha256"]

        if not rec["readable"]:
            rec["status"] = "excluded"
            rec["reason"] = "unreadable_image"
            excluded_count += 1
            continue

        if digest in conflicting_hashes:
            rec["status"] = "excluded"
            rec["final_label"] = "ambiguous"
            rec["reason"] = "conflicting_labels_across_duplicates"
            excluded_count += 1
            continue

        if digest in seen_clean_hashes:
            rec["status"] = "excluded"
            rec["reason"] = "exact_duplicate_already_kept"
            excluded_count += 1
            continue

        seen_clean_hashes.add(digest)
        target_split = group_target_split[rec["group_key"]]
        rec["final_split"] = target_split
        rec["final_label"] = rec["original_label"]
        rec["status"] = "kept"
        rec["reason"] = "clean_unique"

        dest_dir = OUTPUT_ROOT / target_split / rec["final_label"]
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest_file = dest_dir / f"{digest[:12]}_{Path(rec['source_path']).name}"
        shutil.copy2(rec["source_path"], dest_file)
        kept_counts[target_split][rec["final_label"]] += 1

    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "source_path",
        "original_split",
        "original_label",
        "sha256",
        "group_key",
        "readable",
        "final_split",
        "final_label",
        "status",
        "reason",
    ]
    with MANIFEST_PATH.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(records)

    print(f"Manifest written to: {MANIFEST_PATH}")
    print(f"Total scanned: {len(records)} | Excluded: {excluded_count}")
    for split in SPLITS:
        acc = kept_counts[split]["Accident"]
        non_acc = kept_counts[split]["Non Accident"]
        print(f"  {split}: Accident={acc}, Non Accident={non_acc}, Total={acc + non_acc}")


if __name__ == "__main__":
    main()