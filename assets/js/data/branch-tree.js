// GENERATED FILE -- do not edit.
//
// Source: assets/js/data/branch-tree.json
// Regenerate: python3 tools/site/build_branch_js.py
//
// The CV spine (stages) and the projects hanging off it (nodes).
// stages[]: id, kind, role, since, until, period, bullets, skills
// nodes[]:  i, t, tag, l, since, basis, stage, link, seq, evidence

export const STAGES = [
  {
    "kind": "education",
    "role": "BSc Computer Science, University of York",
    "since": "2018-01",
    "until": "2021-01",
    "period": "2018 - 2021",
    "bullets": [],
    "skills": null,
    "id": "stage-1"
  },
  {
    "kind": "education",
    "role": "MSc Project Management, Finance and Risk, City, University of London",
    "since": "2021-01",
    "until": "2022-01",
    "period": "2021 - 2022",
    "bullets": [],
    "skills": null,
    "id": "stage-2"
  },
  {
    "kind": "role",
    "role": "Movie6 Mobile App",
    "since": null,
    "until": null,
    "period": null,
    "bullets": [
      "Fixed UI/logic defects using RxSwift and integrated AI-driven recommendation features with PM",
      "Improved test coverage and refactored legacy code"
    ],
    "skills": [
      "RxSwift",
      "XCTest"
    ],
    "id": "stage-3"
  },
  {
    "kind": "role",
    "role": "iOS Developer, GreenTomato",
    "since": "2023-04",
    "until": "2023-08",
    "period": "Apr 2023 - Aug 2023",
    "bullets": [
      "Built enterprise iOS app using UIKit with MVVM, integrating RESTful APIs with data caching in an Agile team",
      "Explored KMM (Kotlin Multiplatform Mobile) concepts to accelerate cross-platform development learning curve"
    ],
    "skills": [
      "Swift",
      "UIKit",
      "MVVM",
      "Kotlin Multiplatform Mobile (KMM)",
      "RESTful APIs"
    ],
    "id": "stage-4"
  },
  {
    "kind": "role",
    "role": "Software Developer, Hang Seng Bank (GreenTomato Secondment)",
    "since": "2023-08",
    "until": "2024-09",
    "period": "Aug 2023 - Sep 2024",
    "bullets": [
      "Created the iOS POC from scratch in SwiftUI, architected with MVVM and clean architecture principles following banking design guidelines",
      "Aligned architecture, business logic and UI behaviour with the Android (Kotlin) team to keep the iOS and Android apps consistent",
      "Translated business requirements into detailed technical designs, reviewed against the Android implementation",
      "Implemented comprehensive unit testing achieving 85% code coverage; strengthened UI and E2E testing to reduce defects",
      "Delivered three major releases on schedule, coordinated with the Android team",
      "Resolved concurrency issues in cloud-deployed workflows, including thread safety, race conditions, and deadlocks",
      "Streamlined iOS build and deployment with Jenkins CI/CD pipelines"
    ],
    "skills": [
      "Swift",
      "SwiftUI",
      "MVVM",
      "Clean Architecture",
      "Android (cross-platform alignment)",
      "XCTest",
      "Jenkins",
      "CI/CD",
      "AWS",
      "E2E Testing"
    ],
    "id": "stage-5"
  },
  {
    "kind": "role",
    "role": "Software Developer, Octopus Cards Limited (Appnovation Secondment)",
    "since": "2024-09",
    "until": "2026-06",
    "period": "Sep 2024 - Jun 2026",
    "bullets": [
      "Architected and delivered native iOS (Swift) features for the Octopus app, aligning architecture, logic and UX with the Android (Kotlin) team to keep feature parity across platforms",
      "Integrated iAM Smart (HKSAR digital identity) OAuth 2.0 authentication on iOS, including app-to-app redirect, authorization code exchange and secure token storage in Keychain; aligned the flow with the Android implementation",
      "Designed the web-to-native architecture embedding React JS web components in native WebViews, with a JavaScript bridge for secure data exchange, deep linking and navigation",
      "Developed React JS front-end modules backed by Node.js services and REST APIs to power in-app web journeys",
      "Coordinated with PMs and third-party vendors; managed sprints in Jira and automated builds via CI/CD",
      "Utilized Claude (AI coding assistant) to accelerate code reviews, prototype architectural designs, and generate boilerplate code"
    ],
    "skills": [
      "Swift",
      "iOS",
      "React JS",
      "Node.js",
      "React Native",
      "iAM Smart OAuth 2.0",
      "WebView / JS Bridge",
      "Android (cross-platform alignment)",
      "Jira",
      "CI/CD",
      "Claude (AI-assisted development)"
    ],
    "id": "stage-6"
  },
  {
    "kind": "personal",
    "role": "AI Operations Assistant Platform",
    "since": "2026-01",
    "until": null,
    "period": "2026 - Present",
    "bullets": [
      "Designed and operate a multi-agent AI automation system with provider failover for guaranteed uptime, and manage OAuth token lifecycle for third-party API integrations — directly transferable to the iAM Smart OAuth work above",
      "Diagnose live production issues through structured root-cause testing rather than assumption, a verify-before-claim discipline suited to data-sensitive operations"
    ],
    "skills": [
      "AI/LLM integration",
      "OAuth & API authentication",
      "workflow automation",
      "production debugging"
    ],
    "id": "stage-7"
  },
  {
    "kind": "personal",
    "role": "Self-Hosted Generative AI Image & Video Pipeline",
    "since": "2026-01",
    "until": null,
    "period": "2026 - Present",
    "bullets": [
      "Run open-source image models (Qwen Image text-to-image and image-edit) through ComfyUI on a local GPU machine, instead of relying only on paid cloud APIs",
      "Built a Python wrapper that turns exported ComfyUI workflows into reusable templates with named placeholders (prompt, seed, steps, input image), submits them to the ComfyUI API, polls for completion and collects the outputs, usable from both the command line and scheduled jobs",
      "Automated scheduled daily pipelines that generate storyboard images locally, produce short video clips via a cloud video model, edit them together, and deliver the result through Telegram; an unattended end-to-end run has completed successfully",
      "Designed a fallback so the pipeline switches to a cloud image model when the local machine is unreachable, and checks outputs before delivery"
    ],
    "skills": [
      "ComfyUI",
      "open-source diffusion models (Qwen Image)",
      "Python automation",
      "REST API integration",
      "scheduled workflows",
      "local GPU inference"
    ],
    "id": "stage-8"
  },
  {
    "kind": "personal",
    "role": "Job Application Automation Pipeline",
    "since": "2026-01",
    "until": null,
    "period": "2026 - Present",
    "bullets": [
      "Built a Python pipeline that scans job sources and ATS APIs on a schedule (about 12,000 listings per run), filters them with rule-based and LLM scoring, and tailors a CV and cover letter per role, with a fact-check step that rejects claims not backed by the master CV",
      "Delivers each shortlisted job to Telegram as an approval card; one tap sends the application by email over SMTP, or opens a pre-filled ATS form in a browser for a human to review and submit, so nothing is submitted unattended",
      "Operates it in production: persistent job and event store, de-duplication, logged send failures instead of silent ones, and fixes found by reading live logs (a crash-looping Telegram poller, a mail-filing step that stalled for 12 minutes, malformed addresses)"
    ],
    "skills": [
      "Python",
      "LLM integration",
      "workflow automation",
      "Playwright / browser automation",
      "SMTP",
      "Telegram Bot API",
      "SQLite",
      "scheduled jobs"
    ],
    "id": "stage-9"
  },
  {
    "kind": "ownwork",
    "role": "Own work since leaving Octopus Cards Limited",
    "since": "2026-06",
    "until": null,
    "period": null,
    "bullets": [],
    "skills": null,
    "id": "stage-10"
  }
];

export const NODES = [
  {
    "i": "01",
    "t": "StepFlow — Gait & Activity App",
    "tag": "iOS · SwiftUI · HealthKit",
    "l": "A walking-quality tracker for iPhone and Apple Watch. Reads real HealthKit and Core Motion data, scores each gait on symmetry and impact, and turns it into a report a doctor can read.",
    "since": "2026-01-29",
    "basis": "git-first-author-date",
    "evidence": {
      "repo": "gaitflow",
      "commits": 524,
      "origin": "git@github.com:mkwu7380/gaitflow.git",
      "file": null
    },
    "stage": "stage-6",
    "link": "date-overlap",
    "seq": 1
  },
  {
    "i": "07",
    "t": "Jellyfish — AI Short Drama Studio",
    "tag": "AI video · OSS",
    "l": "An open-source studio for AI-generated vertical short dramas, which I set up and extended locally as the production stack for my own drama series.",
    "since": "2026-03-04",
    "basis": "git-first-author-date",
    "evidence": {
      "repo": "Jellyfish",
      "commits": 45,
      "origin": "https://github.com/Forget-C/Jellyfish.git",
      "file": null
    },
    "stage": "stage-6",
    "link": "date-overlap",
    "seq": 2
  },
  {
    "i": "10",
    "t": "TaskFlow",
    "tag": "React · Node",
    "l": "A full-stack task management application — React front end, Node backend, PostgreSQL — with JWT auth and a monorepo layout.",
    "since": "2026-03-22",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "taskflow",
      "commits": null,
      "origin": null,
      "file": "PRODUCT_BACKLOG.md"
    },
    "stage": "stage-6",
    "link": "date-overlap",
    "seq": 3
  },
  {
    "i": "03",
    "t": "MK AI Group — 5-agent routing system",
    "tag": "Python · Multi-agent",
    "l": "A self-hosted multi-agent platform where a router dispatches specialist work to dedicated profiles, each with isolated tools, memory and skills.",
    "since": "2026-04-08",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "hermes/profiles",
      "commits": null,
      "origin": null,
      "file": "personal/workspace/skills/himalaya/_meta.json"
    },
    "stage": "stage-7",
    "link": "cv-named",
    "seq": 4
  },
  {
    "i": "09",
    "t": "campus_api",
    "tag": "Django · REST",
    "l": "A Django + Django REST Framework backend for a campus services platform — the JWT auth, async task queue and deployment setup done properly.",
    "since": "2026-05-23",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "campus_api",
      "commits": null,
      "origin": null,
      "file": "manage.py"
    },
    "stage": "stage-6",
    "link": "date-overlap",
    "seq": 5
  },
  {
    "i": "18",
    "t": "Volleyball Coaching Assets",
    "tag": "Sports science",
    "l": "Periodised training prescriptions and coaching content for volleyball, produced with a dedicated sports agent.",
    "since": "2026-05-28",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "hermes/projects/personal/scripts",
      "commits": null,
      "origin": null,
      "file": "volleyball-detailed-poster.py"
    },
    "stage": "stage-6",
    "link": "date-overlap",
    "seq": 6
  },
  {
    "i": "12",
    "t": "ES Day Trading & Swing Signal System",
    "tag": "Python · IBKR",
    "l": "Rule-based signal engines for US index futures, connected to Interactive Brokers — risk rules first, signal-hunting second.",
    "since": "2026-06-29",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "hermes/projects/trading/research/swing_signal",
      "commits": null,
      "origin": null,
      "file": "signal_engine.py"
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 7
  },
  {
    "i": "13",
    "t": "Finance Research Scripts",
    "tag": "Python · Quant research",
    "l": "Quantitative studies on index investing, executed as reproducible scripts with testable logic.",
    "since": "2026-06-29",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "hermes/projects/trading/research",
      "commits": null,
      "origin": null,
      "file": "swing_signal/signal_engine.py"
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 8
  },
  {
    "i": "08",
    "t": "《未拆封》Unsealed — short-drama series",
    "tag": "Creative · Writing",
    "l": "An original Hong Kong-style vertical short-drama series I wrote and produce: 20 episodes of 60–90 seconds, in 9:16.",
    "since": "2026-09-25",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "ai-drama",
      "commits": null,
      "origin": null,
      "file": "scripts/short-drama-master-outline.md"
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 9
  },
  {
    "i": "19",
    "t": "CFA Revise",
    "tag": "React · Education",
    "l": "A React + Vite quiz app for revising CFA Level I style multiple-choice questions — 83 original questions across all 10 topic areas.",
    "since": "2026-10-03",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "cfa-revise",
      "commits": null,
      "origin": null,
      "file": "src/main.jsx"
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 10
  },
  {
    "i": "02",
    "t": "Job Application Pipeline",
    "tag": "Python · Automation",
    "l": "A Python pipeline that scans job sources and ATS APIs on a schedule, scores and tailors each application, then hands it to me for approval — nothing is submitted unattended.",
    "since": "2026-10-16",
    "basis": "git-first-author-date",
    "evidence": {
      "repo": "job-hunter",
      "commits": 194,
      "origin": "https://github.com/mkwu7380/job-hunter.git",
      "file": null
    },
    "stage": "stage-9",
    "link": "cv-named",
    "seq": 11
  },
  {
    "i": "16",
    "t": "Voice & Avatar Studio",
    "tag": "Avatar · Local AI",
    "l": "Local voice cloning, dubbing and talking-avatar rendering — plus upstream contributions to the open-source tools I build on.",
    "since": "2026-10-28",
    "basis": "git-first-author-date",
    "evidence": {
      "repo": "mesh-avatar-studio",
      "commits": 10,
      "origin": "https://github.com/shinshin86/mesh-avatar-studio.git",
      "file": null
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 12
  },
  {
    "i": "17",
    "t": "EveryCompanyClaw — Automation Business Site",
    "tag": "Web · Business",
    "l": "A marketing and product site for an AI automation consultancy, with lead-capture landing pages per product.",
    "since": "2026-11-09",
    "basis": "git-first-author-date",
    "evidence": {
      "repo": "hermes/projects/company/site",
      "commits": 4,
      "origin": "https://github.com/everycompanyclaw/everycompanyclaw.github.io.git",
      "file": null
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 13
  },
  {
    "i": "05",
    "t": "Generative Image & Video Pipeline",
    "tag": "Python · Self-hosted GPU",
    "l": "Open-source image models running through ComfyUI on a local GPU machine, wrapped in Python and driven by scheduled jobs — not a paid cloud API.",
    "since": "2026-11-14",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "vrm-pipeline",
      "commits": null,
      "origin": null,
      "file": "probe_donor.py"
    },
    "stage": "stage-8",
    "link": "cv-named",
    "seq": 14
  },
  {
    "i": "11",
    "t": "Instagram Auto-Reply & Research",
    "tag": "Meta Graph API",
    "l": "An Instagram automation service: keyword-triggered comment replies on the official Meta API, plus a competitor and reel research pipeline.",
    "since": "2026-11-28",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "hermes/projects/ig-research",
      "commits": null,
      "origin": null,
      "file": "reels/DgA6e-AiNv-/video.info.json"
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 15
  },
  {
    "i": "15",
    "t": "Leg Shape 3D Adjuster",
    "tag": "3D · Three.js",
    "l": "An offline-capable Three.js tool for exploring leg shape and training load, built on a CC0 base mesh.",
    "since": "2026-12-03",
    "basis": "git-first-author-date",
    "evidence": {
      "repo": "leg-slim",
      "commits": 7,
      "origin": null,
      "file": null
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 16
  },
  {
    "i": "06",
    "t": "1-on-1 AI Setup Service",
    "tag": "Product · Service",
    "l": "A productised consulting offer: 90 minutes, in Cantonese, one workflow at a time — leaving the client with a working setup instead of a subscription.",
    "since": "2026-12-04",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "mk_ai_setup",
      "commits": null,
      "origin": null,
      "file": "offer_v1.html"
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 17
  },
  {
    "i": "14",
    "t": "Jawline Lab",
    "tag": "3D · Three.js",
    "l": "An interactive 3D model for understanding how head position, jaw angle and body fat affect the jawline — plus the exercises that address it.",
    "since": "2026-12-08",
    "basis": "earliest-own-file-mtime",
    "evidence": {
      "repo": "jawline-3d",
      "commits": null,
      "origin": null,
      "file": "research.md"
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 18
  },
  {
    "i": "20",
    "t": "TripFlow — Trip Planning App",
    "tag": "iOS · SwiftUI · MapKit",
    "l": "A trip planner for independent travellers, live on the App Store. Itinerary, routes and budget work on the phone without an account; sync starts only if you sign in with Apple.",
    "since": "2026-12-16",
    "basis": "git-first-author-date",
    "evidence": {
      "repo": "travel-planner",
      "commits": 637,
      "origin": "https://github.com/mkwu7380/tripflow.git",
      "file": null
    },
    "stage": "stage-10",
    "link": "after-employment",
    "seq": 19
  }
];

/** The nodes under a stage, in catalogue order. */
export function nodesForStage(stageId) {
  return NODES.filter((n) => n.stage === stageId);
}

/** The stage a node hangs off, or null. */
export function stageOf(nodeId) {
  const n = NODES.find((x) => x.i === nodeId);
  return n ? STAGES.find((s) => s.id === n.stage) || null : null;
}
