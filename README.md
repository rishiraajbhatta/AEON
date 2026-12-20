AEON — AI-Assisted Road Incident Detection & Emergency Response
3xRV Hackathon | Theme: Citizen-First Bengaluru — Using AI to make civics services and governance more reliable
Team: VisionX

AEON is a prototype that explores how computer vision and an incident-coordination dashboard can help identify potential road accidents from CCTV footage and support a faster, more organised response.

The system is designed around a human-in-the-loop workflow: an AI model flags a possible incident, an operator reviews the alert, and only then can the incident move through the response workflow. AEON is a hackathon prototype, not a deployed emergency service.
The problem
Road accidents require timely awareness and coordination. In a city environment, manually monitoring many camera feeds can make it difficult to notice every incident quickly and organise the information needed by responders.
Our approach
AEON brings together an AI-assisted vision pipeline, an incident-management backend and a live-style command dashboard.
1. Observe: Process camera footage or sample inputs through the vision pipeline.
2. Detect: Identify a possible accident and produce a detection result.
3. Review: Present the alert to an operator for human verification.
4. Coordinate: Display verified incident information in the command interface.
5. Track: Review incident status, camera status and analytics in one place.
Key capabilities
- AI-assisted accident / non-accident image classification.
- Human review before an alert is treated as a confirmed incident.
- Incident dashboard for reviewing and managing reported events.
- Map interface centred on Bengaluru for incident visualisation.
- Camera-status and incident-overview panels.
- Vision, analytics and settings interfaces.
- Demo workflow that illustrates how incident information could be reviewed and coordinated.
Important: The dashboard includes illustrative/demo records and metrics. They are not live Bengaluru incident statistics, and the prototype does not connect to real CCTV infrastructure or contact emergency services.

Technology stack
Layer	Technologies
Frontend	Next.js, React, TypeScript, Tailwind CSS
Mapping	MapLibre GL
Backend API	Python, FastAPI
Computer vision	Python, OpenCV, Ultralytics
AI model workflow	Accident / non-accident image classification
Project structure
The repository is organised into the following main areas:
AEON/
├── frontend/    # Web dashboard and user interface
├── backend/     # API and application backend
├── ai-engine/   # Computer-vision and inference components
├── datasets/    # Dataset assets / dataset organisation
└── docs/        # Project documentation
The exact files and run commands may vary with the current repository version. Refer to the dependency and configuration files inside each component before starting the services.
Dataset
The prototype dataset was organised into two classes:
- Accident: 462 images
- Non-Accident: 527 images
- Total: 989 images
Recorded split:
Split	Accident	Non-Accident	Total
Training	369	422	791
Validation	46	52	98
Test	47	53	100
Total	462	527	989
These figures describe the dataset organisation, not model accuracy. Model performance should be reported only after evaluation on an appropriate held-out test set using metrics such as precision, recall, F1-score and a confusion matrix.
Running the project
AEON has separate frontend, backend and AI-engine components. To run it locally:
1. Clone the repository:git clone https://github.com/rishiraajbhatta/AEON.git
   cd AEON
2. Install the frontend dependencies from the frontend/ directory using the package manager and scripts defined in its package.json.
3. Set up the Python environment for the backend and AI engine, then install the dependencies listed in their respective requirements files.
4. Configure any required environment variables using the example configuration files, if provided. Do not commit API keys, credentials, or .env files.
5. Start the backend, AI service and frontend using the run scripts documented in their respective directories.
Note: Check the current project files for the exact commands, ports and environment variable names. Do not assume the demo is connected to external services.
Prototype limitations and responsible use
- This is a hackathon prototype and has not been deployed on live Bengaluru CCTV feeds.
- Detection quality depends on dataset coverage, camera angle, lighting, occlusion and video quality.
- False positives and false negatives are possible.
- Human verification is required before treating an AI alert as a confirmed incident.
- Demo incidents, camera statuses and analytics are illustrative.
- The prototype does not automatically dispatch responders or contact real emergency helplines.
- Any real deployment would require authorised camera access, privacy and security safeguards, operational testing, and coordination with the relevant authorities.
Future improvements
- Expand and diversify the dataset across weather, lighting, road types and camera viewpoints.
- Evaluate the model with precision, recall, F1-score, confusion matrix and false-alarm analysis.
- Explore temporal, video-level incident detection rather than relying only on individual images.
- Add evidence clips, confidence calibration and an auditable human-review trail.
- Test latency, reliability and scalability with authorised camera feeds.
- Design and validate any emergency-escalation workflow with the appropriate authorities.
Team
VisionX — 3xRV Hackathon
Links
- GitHub repository: https://github.com/rishiraajbhatta/AEON
AEON demonstrates a possible citizen-first application of AI: helping people notice potential road incidents and organise the information needed for a responsible response.
