# AEON --- AI Handover Document

**Project:** AEON --- Urban Emergency Intelligence\
**Handover date:** 30 November 2026\
**Current phase:** Dataset acquisition and quality assessment\
**Local project:** `D:\AEON`\
**GitHub:** https://github.com/rishiraajbhatta/AEON

------------------------------------------------------------------------

## 1. Project purpose

AEON is an AI-powered urban accident detection and emergency-response
coordination prototype focused on Bengaluru.

Its intended workflow is:

1.  Ingest authorised CCTV footage, prerecorded videos, or clearly
    labelled simulated camera streams.
2.  Detect road users and objects in video frames.
3.  Track objects across consecutive frames.
4.  Analyse temporal behaviour to identify potential collisions, falls,
    rollovers, fires/smoke, and road obstructions.
5.  Create a candidate incident with supporting evidence.
6.  Present the candidate to a human operator for review and
    verification.
7.  Support a controlled notification workflow and track
    delivery/response status.
8.  Provide operational and safety analytics.

**Safety and honesty constraints** - The current prototype does not have
access to real Bengaluru municipal CCTV feeds. - Do not describe
synthetic camera previews, sample incidents, or simulated telemetry as
live CCTV or real accident statistics. - AI detections are candidate
incidents, not proof of an accident or injury. - A human operator must
verify an incident before real external notifications. - Do not claim
that AEON is connected to India's 112 emergency system or that sending a
message to 112 guarantees dispatch. Such integrations require formal
authorisation and approved interfaces. - Severity estimates are triage
hints, not medical assessments.

## 2. Architecture direction: AI engine, not just an ML model

The agreed product name is **AEON AI Engine**. It will combine several
techniques:

  -----------------------------------------------------------------------
  Layer                   Role                    Likely approach
  ----------------------- ----------------------- -----------------------
  Object detection        Detect cars,            Pretrained lightweight
                          motorcycles, buses,     YOLO model
                          trucks, pedestrians,    
                          etc.                    

  Object tracking         Maintain object         ByteTrack or another
                          identities between      CPU-suitable tracker
                          frames                  

  Temporal incident       Examine movement and    Rules and/or a temporal
  analysis                interactions over time  ML model

  Incident classification Classify candidate      Trained/fine-tuned
                          event type              model where justified

  Decision support        Combine evidence and    Transparent rules and
                          prioritise operator     confidence/evidence
                          review                  aggregation

  API/service             Expose inference and    Python service, likely
                          incident candidates to  FastAPI
                          the application         
  -----------------------------------------------------------------------

Machine learning is a core part of the AI engine, but AEON's overall AI
system also includes computer vision, tracking, temporal reasoning, and
decision-support logic.

**Hardware constraint:** Development machine is a Windows laptop with 16
GB RAM, Intel i5 CPU, and no NVIDIA GPU. Design for CPU inference and
modest memory use. Do not assume CUDA is available. Avoid training large
models from scratch.

## 3. User's development and collaboration preferences

-   Give beginner-friendly, precise, step-by-step instructions.
-   Provide one clear next action at a time.
-   Do not assume a file, folder, package, or feature exists until
    verified.
-   For substantial code changes, provide complete replacement code
    rather than fragments.
-   Prefer creating new files separately where practical.
-   Do not ask for screenshots unnecessarily; use command output where
    possible.
-   Do not say a task is complete until the user has run it and
    confirmed the result.
-   Keep instructions focused; avoid repeating completed setup.
-   User prefers ambitious, polished software UI, but the current work
    is focused on the AI/data layer.

## 4. AEON visual identity (for future frontend work)

Keep the existing visual system consistent: - Cyan accent: approximately
`#75E8E1`. - Dark obsidian/graphite backgrounds. - Signal red for
emergency states. - Green only sparingly for healthy-state indicators. -
Crosshair-style AEON logo and wordmark. - Space Grotesk for primary
typography; DM Mono for technical labels. - Do not introduce lime green
as a competing primary accent.

The landing page is the visual source of truth.

## 5. Local environment

  Item                         Value
  ---------------------------- ------------------------------------------------
  OS / shell                   Windows, Windows PowerShell 5.1
  Project root                 `D:\AEON`
  Frontend                     `D:\AEON\frontend`
  Backend                      `D:\AEON\backend`
  AI engine                    `D:\AEON\ai-engine`
  Datasets                     `D:\AEON\datasets`
  Python virtual environment   `D:\AEON\.venv`
  Python executable            `D:\AEON\.venv\Scripts\python.exe`
  GPU                          No NVIDIA GPU; assume CPU-only
  RAM                          16 GB
  CPU                          Intel i5
  Node                         v24.12.0
  npm                          11.6.2
  Frontend stack               Next.js 16.4.6, React 19, TypeScript, Tailwind

Activate Python environment in PowerShell when needed:

``` powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
& D:\AEON\.venv\Scripts\Activate.ps1
```

Or call the virtual-environment Python directly:

``` powershell
D:\AEON\.venv\Scripts\python.exe
```

Run npm commands from `D:\AEON\frontend`, not the project root.

## 6. GitHub status

The initial AEON project has already been pushed successfully.

-   Repository: `https://github.com/rishiraajbhatta/AEON`
-   Branch: `main`
-   Initial commit: `7739f19`
-   Commit message: `Initial commit: AEON urban intelligence platform`
-   29 files committed, approximately 21,381 insertions.
-   `.venv` and `frontend/node_modules` are ignored.
-   Sensitive-file check was performed before the initial push.
-   Backend, AI engine, datasets, and docs folders initially contained
    `.gitkeep` placeholders.

Do not repeat initial Git setup. Future work should use ordinary
`git status`, `git add`, `git commit`, and `git push` after verifying
changes. Dataset archives and large model weights should generally
remain out of Git; inspect `.gitignore` and use appropriate external
dataset/model storage.

## 7. Existing frontend state

The frontend is already built and the user has tested the main pages:

-   `/` --- cinematic landing page.
-   `/command` --- Command Centre with MapLibre map, metrics, incident
    feed, camera list, notification popover, and camera inspector.
-   `/incidents` --- Incident Registry with filters, evidence
    presentation, operator review decisions, timeline, response
    preparation, and localStorage persistence.
-   `/vision` --- Vision Network with synthetic camera monitoring grid
    and inspector.
-   `/map` --- City Intelligence Map.
-   `/analytics` --- Urban Insights charts and demo metrics.
-   `/settings` --- System Settings; user confirmed it opens from
    Command Centre navigation.

Important frontend caveats: - Existing camera feeds, camera health
values, detections, incidents, and analytics are demo/synthetic unless
later connected to actual authorised sources. - Vision Network
start/stop actions are local demo state, not real camera controls. -
Analytics time-range selector currently changes the label but uses fixed
demo data. - Incident Registry stores review and prepared-response demo
records in browser localStorage under `aeon_prepared_responses` and
`aeon_incident_reviews`. - One map label, "LIVE GEOSPATIAL VIEW," should
eventually be changed to clearly communicate demo/non-live status. - The
Command Centre and other pages are not yet integrated with a working AI
pipeline or backend.

## 8. Dataset acquisition --- current progress

The user downloaded a Kaggle dataset intended for CCTV accident
detection.

**Dataset archive** - Local archive:
`D:\AEON\datasets\cctv_accident_dataset.zip` - Archive size: 261,511,923
bytes (about 261.5 MB). - Extracted folder:
`D:\AEON\datasets\cctv_accident_dataset` - Extracted image root:
`D:\AEON\datasets\cctv_accident_dataset\data` - Original ZIP has been
retained. - The extraction script skipped non-image files, including one
`.lnk` shortcut. - 989 JPEG images were extracted.

The user originally renamed the downloaded file to
`cctv_accident_dataset`; Windows/Python inspection confirmed the actual
filename is `cctv_accident_dataset.zip`.

### Dataset structure

``` text
D:\AEON\datasets\
├── .gitkeep
├── cctv_accident_dataset.zip
├── duplicate_conflicts.jpg          # generated contact sheet
└── cctv_accident_dataset\
    └── data\
        ├── train\
        │   ├── Accident\
        │   └── Non Accident\
        ├── val\
        │   ├── Accident\
        │   └── Non Accident\
        └── test\
            ├── Accident\
            └── Non Accident\
```

### Class distribution

  Split          Accident   Non Accident     Total
  ------------ ---------- -------------- ---------
  Train               369            422       791
  Validation           46             52        98
  Test                 47             53       100
  **Total**       **462**        **527**   **989**

This is a fairly balanced but small image dataset. It is potentially
useful for an initial accident-versus-non-accident image classification
experiment. It is **not a video dataset** and cannot, by itself, teach
the model how an accident unfolds across time.

Do not overstate what it can do. It is not sufficient as the sole
training source for AEON's intended temporal CCTV accident detection
system.

## 9. Dataset quality audit --- results

Pillow was already installed in the virtual environment
(`Pillow 13.0.0`).

Audit results:

  Check                                              Result
  ------------------------------------------------ --------
  Total images                                          989
  Readable images                                       989
  Corrupted images                                        0
  1280 × 720 images                                     957
  720 × 576 images                                       32
  Unique SHA-256 hashes                                 965
  Exact duplicate groups                                 24
  Duplicate groups crossing splits                       11
  Duplicate groups with conflicting class labels          5

### Full duplicate-group findings

The duplicate audit found these 24 exact-hash groups:

1.  `val\Non Accident\test8_23.jpg` ---
    `train\Non Accident\test9_23.jpg`
2.  `val\Non Accident\test8_24.jpg` ---
    `train\Non Accident\test9_24.jpg`
3.  `val\Non Accident\test8_9.jpg` --- `train\Non Accident\test9_9.jpg`
4.  `val\Non Accident\test9_12.jpg` --- `train\Accident\test8_12.jpg`
    **conflicting labels**
5.  `val\Non Accident\test9_15.jpg` --- `train\Accident\test8_15.jpg`
    **conflicting labels**
6.  `val\Non Accident\test9_6.jpg` --- `train\Non Accident\test8_6.jpg`
7.  `val\Non Accident\test9_8.jpg` --- `train\Non Accident\test8_8.jpg`
8.  `train\Accident\test8_13.jpg` --- `train\Non Accident\test9_13.jpg`
    **conflicting labels**
9.  `train\Accident\test8_14.jpg` --- `train\Non Accident\test9_14.jpg`
    **conflicting labels**
10. `train\Accident\test8_16.jpg` --- `train\Non Accident\test9_16.jpg`
    **conflicting labels**
11. `train\Non Accident\test8_1.jpg` ---
    `train\Non Accident\test9_1.jpg`
12. `train\Non Accident\test8_10.jpg` ---
    `train\Non Accident\test9_10.jpg`
13. `train\Non Accident\test8_17.jpg` ---
    `train\Non Accident\test9_17.jpg`
14. `train\Non Accident\test8_18.jpg` ---
    `train\Non Accident\test9_18.jpg`
15. `train\Non Accident\test8_19.jpg` ---
    `train\Non Accident\test9_19.jpg`
16. `train\Non Accident\test8_2.jpg` ---
    `train\Non Accident\test9_2.jpg`
17. `train\Non Accident\test8_20.jpg` ---
    `test\Non Accident\test9_20.jpg`
18. `train\Non Accident\test8_21.jpg` ---
    `train\Non Accident\test9_21.jpg`
19. `train\Non Accident\test8_4.jpg` ---
    `train\Non Accident\test9_4.jpg`
20. `train\Non Accident\test8_5.jpg` ---
    `train\Non Accident\test9_5.jpg`
21. `train\Non Accident\test8_7.jpg` ---
    `train\Non Accident\test9_7.jpg`
22. `train\Non Accident\test9_11.jpg` ---
    `test\Non Accident\test8_11.jpg`
23. `train\Non Accident\test9_22.jpg` ---
    `test\Non Accident\test8_22.jpg`
24. `train\Non Accident\test9_3.jpg` --- `test\Non Accident\test8_3.jpg`

The audit's 11 cross-split duplicate groups are exact copies across
train/validation/test. The remaining groups are within the training
split.

Five groups have contradictory labels. The conflicting groups are 4, 5,
8, 9, and 10 above.

### Contact sheet generated

A script generated:

`D:\AEON\datasets\duplicate_conflicts.jpg`

It is a contact sheet of the five conflicting images, with their file
paths printed alongside. The script printed:

``` text
Conflicting groups: 5
Contact sheet saved: datasets/duplicate_conflicts.jpg
```

**The contact sheet has NOT yet been uploaded to ChatGPT or visually
inspected.** The user has not yet told us whether the five images depict
accidents or normal traffic. Do not guess their labels.

## 10. Immediate next action

Ask the user to upload this generated image into the chat:

``` text
D:\AEON\datasets\duplicate_conflicts.jpg
```

Then visually inspect the five images and help determine the correct
class labels. If an image is ambiguous, mark it as ambiguous rather than
guessing.

Do not delete or overwrite source images yet.

Once the conflicting labels are understood, create a reproducible
cleaned dataset in a **new output directory**, preserving the original
extracted dataset and ZIP. Handle exact duplicates carefully: - Remove
duplicate copies from evaluation splits to avoid train/test leakage. -
Resolve identical images with conflicting labels by visual review; if
still ambiguous, exclude them from the classification experiment. -
Preserve a manifest/CSV recording original path, hash, chosen label,
split, and exclusion reason. - Do not simply move an identical image
between splits and then claim the dataset is independent if adjacent
frames from the same source video remain in multiple splits. -
Investigate source-video identity or filename patterns. Group frames
from the same source clip into one split wherever possible. -
Recalculate class distribution after cleaning.

## 11. Dataset strategy beyond this first dataset

The next major data task is to find a suitable dataset containing actual
traffic accident **video sequences**, ideally with clip-level labels,
temporal annotations, or bounding boxes.

Potential research directions to investigate (do not assume availability
or licensing until verified): - DoTA (Detection of Traffic Anomaly):
traffic anomaly videos and temporal/spatial annotations. - DAD (Driver
Accident Detection): driving videos for accident anticipation/detection;
check camera viewpoint suitability. - BDD100K: large driving dataset
useful for road-object and scene understanding, but not a dedicated CCTV
accident dataset. - Kaggle traffic accident video datasets and
competitions: inspect actual media, annotation quality, dataset terms,
and whether files are videos or only extracted frames.

The user specifically asked to source datasets from Kaggle. Use Kaggle
as a primary discovery source, but supplement with established research
datasets where appropriate. Do not download large datasets until
checking size, format, labels, license, and hardware/storage
requirements.

The first dataset was introduced in the conversation as Kaggle "Accident
Detection from CCTV Footage." Its suitability and exact provenance
should be re-verified against the Kaggle dataset page before making
formal research claims. Do not assume the dataset is authoritative
merely because it is hosted on Kaggle.

## 12. Training strategy --- not started

No model has been trained yet. No AI inference pipeline has been
implemented yet. No packages have been installed for model training
beyond existing Pillow.

Do not jump directly into training. Suggested order:

1.  Finish visual review and duplicate/data-leakage handling for the
    first dataset.
2.  Find and inspect a genuine video dataset suitable for temporal
    accident analysis.
3.  Define an evaluation protocol and clip-level split strategy.
4.  Choose CPU-suitable models.
5.  Build a reproducible data-preparation pipeline and manifest.
6.  Establish a baseline model.
7.  Evaluate using precision, recall, F1, confusion matrix, and
    false-positive rate; include per-class metrics.
8.  Add object detection/tracking and temporal reasoning.
9.  Test on separate videos not used in training.
10. Expose a documented inference API for integration with AEON.

Potential technical direction: - Use a small pretrained object detector
rather than training a detector from scratch. - Use CPU-capable
inference, perhaps a small YOLO-family model with an appropriate
runtime, after checking current licensing and package compatibility. -
Add tracking (e.g., ByteTrack) if feasible on CPU. - Develop temporal
incident logic over multiple frames. A single-frame classifier or
bounding-box overlap is not sufficient evidence of a collision. - Treat
model confidence as a score, not proof. - Use separate, held-out videos
for final evaluation.

## 13. What has NOT been done

To avoid confusion, the following are not complete: - No dataset
cleaning has been performed. - No duplicate images have been deleted or
moved. - No conflicting labels have been corrected. - No video dataset
has been selected or downloaded. - No model has been trained or
fine-tuned. - No YOLO model or tracker has been installed or configured
for AEON. - No AI-engine source files have been created yet;
`D:\AEON\ai-engine` was initially just a placeholder directory. - No
backend incident API or AI integration has been implemented. - No real
CCTV, emergency-service, SMS, or dispatch integration exists.

## 14. Recommended next conversation message

The user has already generated the contact sheet. The next assistant
should say:

"Please upload `D:\AEON\datasets\duplicate_conflicts.jpg` here so I can
inspect the five contradictory images. We will not modify the originals
until we know which labels are wrong."

Then continue one verified step at a time.
