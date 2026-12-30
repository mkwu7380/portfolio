// GENERATED FILE -- do not edit.
//
// Source: assets/js/data/projects.json, assets/js/data/categories.json,
//         assets/js/data/platforms.json
// Regenerate: python3 tools/site/build_projects_js.py
//
// One entry per project.
// i = index, t = title, tag = short stack line, p = platforms it runs on,
// l = lede, b = bullets, g = tech tags, c = category keys.

export const PROJECTS = [
  {
    "i": "01",
    "t": "StepFlow — Gait & Activity App",
    "tag": "iOS · SwiftUI · HealthKit",
    "p": [
      "ios"
    ],
    "l": "A walking-quality tracker for iPhone and Apple Watch. Reads real HealthKit and Core Motion data, scores each gait on symmetry and impact, and turns it into a report a doctor can read.",
    "b": [
      "Native SwiftUI app backed by HealthKit and Core Motion, with a 425-commit history.",
      "Encodes gait signals into a health score, then renders a physician-facing report — an actual product decision, not a demo screen.",
      "Production release with real App Store screenshots, marketing assets and a watchOS companion sharing one Swift framework."
    ],
    "g": [
      "SwiftUI",
      "HealthKit",
      "Core Motion",
      "watchOS",
      "Swift Charts",
      "MVVM"
    ],
    "c": [
      "mobile"
    ],
    "store": "https://apps.apple.com/hk/app/stepflow-step-by-step/id6758419430"
  },
  {
    "i": "20",
    "t": "TripFlow — Trip Planning App",
    "tag": "iOS · SwiftUI · MapKit",
    "p": [
      "ios"
    ],
    "l": "A trip planner for independent travellers, live on the App Store. Itinerary, routes and budget work on the phone without an account; sync starts only if you sign in with Apple.",
    "b": [
      "Day-by-day timelines with drag-and-drop ordering, route maps, travel times between stops, and hand-off to Apple Maps, Google Maps or Waze.",
      "Home Screen and Lock Screen widgets plus a Live Activity show the next stop, and a stop can be ticked off from the widget.",
      "Runs on its own places backend: a Rust importer loads OpenStreetMap and Wikipedia data for a list of 126 cities into Postgres, and a Deno API serves it to the app.",
      "Friends edit one trip together through invite codes, synced with Supabase. Free to use, with a one-off in-app purchase that lifts the trip and stop limits."
    ],
    "g": [
      "SwiftUI",
      "SwiftData",
      "MapKit",
      "WidgetKit",
      "ActivityKit",
      "StoreKit",
      "Supabase",
      "Rust"
    ],
    "c": [
      "mobile"
    ],
    "store": "https://apps.apple.com/hk/app/trip-flow/id6848973380"
  },
  {
    "i": "02",
    "t": "Job Application Pipeline",
    "tag": "Python · Automation",
    "p": [
      "automation"
    ],
    "l": "A Python pipeline that scans job sources and ATS APIs on a schedule, scores and tailors each application, then hands it to me for approval — nothing is submitted unattended.",
    "b": [
      "Scans roughly 12,000 listings per run, filtered by rule-based and LLM scoring.",
      "Tailors CV and cover letter per role, with a fact-check step that rejects claims not backed by the master CV.",
      "Delivers each shortlist to Telegram as an approval card; one tap sends over SMTP or opens a pre-filled ATS form for human review.",
      "Operated in production: persistent job and event store, de-duplication, logged send failures instead of silent ones — bugs found by reading live logs, not guessing."
    ],
    "g": [
      "Python",
      "LLM integration",
      "Playwright",
      "SMTP",
      "Telegram Bot API",
      "SQLite"
    ],
    "c": [
      "ai"
    ]
  },
  {
    "i": "03",
    "t": "MK AI Group — 5-agent routing system",
    "tag": "Python · Multi-agent",
    "p": [
      "automation"
    ],
    "l": "A self-hosted multi-agent platform where a router dispatches specialist work to dedicated profiles, each with isolated tools, memory and skills.",
    "b": [
      "Claw — router and personal assistant; Coding Bot — Swift, watchOS, mobile; Company Bot — operations and business automation; Kai — IBKR and index futures; Sports Bot — volleyball and training science.",
      "Provider failover chain across model providers for guaranteed uptime, plus OAuth token lifecycle management for third-party APIs.",
      "Scheduled cron pipelines for research digests, marketing content, backup rotation and end-of-day reporting."
    ],
    "g": [
      "Python",
      "LLM agents",
      "Provider failover",
      "OAuth 2.0",
      "Cron",
      "REST APIs"
    ],
    "c": [
      "ai"
    ]
  },
  {
    "i": "05",
    "t": "Generative Image & Video Pipeline",
    "tag": "Python · Self-hosted GPU",
    "p": [
      "automation"
    ],
    "l": "Open-source image models running through ComfyUI on a local GPU machine, wrapped in Python and driven by scheduled jobs — not a paid cloud API.",
    "b": [
      "Python wrapper turns exported ComfyUI workflows into reusable templates with named placeholders — prompt, seed, steps, input image.",
      "Scheduled daily jobs generate storyboard images locally, produce short clips via a cloud video model, edit and deliver through Telegram. An unattended end-to-end run has completed successfully.",
      "Fallback switches to a cloud image model when the local machine is unreachable, and checks outputs before delivery."
    ],
    "g": [
      "ComfyUI",
      "Qwen Image",
      "Diffusion",
      "Python",
      "Local GPU"
    ],
    "c": [
      "ai"
    ]
  },
  {
    "i": "06",
    "t": "1-on-1 AI Setup Service",
    "tag": "Product · Service",
    "p": [
      "automation"
    ],
    "l": "A productised consulting offer: 90 minutes, in Cantonese, one workflow at a time — leaving the client with a working setup instead of a subscription.",
    "b": [
      "Fixed scope, fixed price, no lock-in — HK$880 per session covering setup and the first working workflow.",
      "Built the carousel generator, publish script and intake flow that turn a session into a deliverable, with a clear \"no passwords\" rule — the client logs in themselves.",
      "Operated end to end, from enquiry to handover, with Instagram comment and DM intake wired to the auto-reply bot."
    ],
    "g": [
      "Service design",
      "Python",
      "Automation",
      "Instagram"
    ],
    "c": [
      "ai"
    ]
  },
  {
    "i": "07",
    "t": "Jellyfish — AI Short Drama Studio",
    "tag": "AI video · OSS",
    "p": [
      "automation"
    ],
    "l": "An open-source studio for AI-generated vertical short dramas, which I set up and extended locally as the production stack for my own drama series.",
    "b": [
      "Covers the full path: script → smart storyboarding → character, scene and prop consistency → video generation → editing → export.",
      "Global seed plus unified style and asset reuse, addressing the character-drift problem that makes AI drama look inconsistent.",
      "Set up the local environment and generated the typed frontend service layer against it."
    ],
    "g": [
      "AI video",
      "Storyboarding",
      "Consistency",
      "Local setup"
    ],
    "c": [
      "ai"
    ]
  },
  {
    "i": "08",
    "t": "《未拆封》Unsealed — short-drama series",
    "tag": "Creative · Writing",
    "p": [
      "content"
    ],
    "l": "An original Hong Kong-style vertical short-drama series I wrote and produce: 20 episodes of 60–90 seconds, in 9:16.",
    "b": [
      "Authored the series bible and per-episode shotlists — a 23-file production set covering the full 20-episode arc.",
      "Suspense with a revenge engine, structured around cliffhangers placed inside each 90-second episode for short-form retention.",
      "Format and episode length researched against 2026 HK / YouTube Shorts / TikTok performance."
    ],
    "g": [
      "Screenwriting",
      "Series planning",
      "Shotlists",
      "Cantonese"
    ],
    "c": [
      "ai"
    ]
  },
  {
    "i": "09",
    "t": "campus_api",
    "tag": "Django · REST",
    "p": [
      "web"
    ],
    "l": "A Django + Django REST Framework backend for a campus services platform — the JWT auth, async task queue and deployment setup done properly.",
    "b": [
      "JWT authentication with HS256 signing, Celery workers and beat on Redis, PostgreSQL, gunicorn and whitenoise — Kubernetes-ready from day one.",
      "Swagger and ReDoc via drf-spectacular, Sentry error tracking and structured JSON logs.",
      "Full local dev-up script, migration path, tests and linting for students, teachers and administrators."
    ],
    "g": [
      "Django 5",
      "DRF",
      "Celery",
      "PostgreSQL",
      "Kubernetes",
      "Sentry"
    ],
    "c": [
      "web"
    ]
  },
  {
    "i": "10",
    "t": "TaskFlow",
    "tag": "React · Node",
    "p": [
      "web"
    ],
    "l": "A full-stack task management application — React front end, Node backend, PostgreSQL — with JWT auth and a monorepo layout.",
    "b": [
      "npm-workspaces monorepo: Vite React client, Node.js API server, PostgreSQL 16 for data.",
      "JWT auth with short-lived access tokens and rotating refresh tokens, plus a dedicated test database.",
      "Concurrent dev servers, migration scripts and environment-driven configuration for local and CI."
    ],
    "g": [
      "React",
      "Node.js",
      "PostgreSQL",
      "JWT",
      "Vite"
    ],
    "c": [
      "web"
    ]
  },
  {
    "i": "11",
    "t": "Instagram Auto-Reply & Research",
    "tag": "Meta Graph API",
    "p": [
      "automation"
    ],
    "l": "An Instagram automation service: keyword-triggered comment replies on the official Meta API, plus a competitor and reel research pipeline.",
    "b": [
      "Uses Instagram API with Instagram Login — no Facebook Page coupling — with webhook subscription on the comments field.",
      "Public replies and DM replies with the 7-day DM window enforced, keyword routing per media post, and a poller with heartbeat and error log.",
      "Research side harvests competitor reels, scores them and writes analysis reports with Cantonese subtitle scripts for reuse."
    ],
    "g": [
      "Meta Graph API",
      "Python",
      "Webhooks",
      "Scheduling"
    ],
    "c": [
      "ai"
    ]
  },
  {
    "i": "12",
    "t": "ES Day Trading & Swing Signal System",
    "tag": "Python · IBKR",
    "p": [
      "automation"
    ],
    "l": "Rule-based signal engines for US index futures, connected to Interactive Brokers — risk rules first, signal-hunting second.",
    "b": [
      "EMA crossover (5/9) confirmed by RSI and a MACD histogram filter, with fixed stop-loss and take-profit and session-window filtering.",
      "IBKR connector for live and paper trading, a backtest harness, and nightly market-data collection.",
      "Separate swing-signal engine with macro filters, state tracking and an outbox delivery path."
    ],
    "g": [
      "Python",
      "IBKR API",
      "EMA / RSI / MACD",
      "Backtesting",
      "Risk management"
    ],
    "c": [
      "finance"
    ]
  },
  {
    "i": "13",
    "t": "Finance Research Scripts",
    "tag": "Python · Quant research",
    "p": [
      "automation"
    ],
    "l": "Quantitative studies on index investing, executed as reproducible scripts with testable logic.",
    "b": [
      "DCA versus dip-buying comparison and drawdown-recovery modelling over real index data.",
      "Unit tests for the DCA logic so the numbers can be trusted and re-run with fresh data.",
      "Feeds the Cantonese finance short-form content pipeline."
    ],
    "g": [
      "Python",
      "Quant analysis",
      "Index data",
      "Unit testing"
    ],
    "c": [
      "finance"
    ]
  },
  {
    "i": "14",
    "t": "Jawline Lab",
    "tag": "3D · Three.js",
    "p": [
      "web"
    ],
    "l": "An interactive 3D model for understanding how head position, jaw angle and body fat affect the jawline — plus the exercises that address it.",
    "b": [
      "Procedural head, neck and body geometry driven by five sliders, with measurement readouts.",
      "Four evidence-based exercises with animation: chin tuck, SCM stretch, doorway chest pull, wall slide plus scapular squeeze.",
      "research.md cites the evidence base, sample sizes and limitations, with an explicit not-medical-advice disclaimer."
    ],
    "g": [
      "Three.js",
      "Procedural geometry",
      "Interaction design",
      "Evidence research"
    ],
    "c": [
      "3d"
    ]
  },
  {
    "i": "15",
    "t": "Leg Shape 3D Adjuster",
    "tag": "3D · Three.js",
    "p": [
      "web"
    ],
    "l": "An offline-capable Three.js tool for exploring leg shape and training load, built on a CC0 base mesh.",
    "b": [
      "Local vendored Three.js build — runs with no network and no npm dependency.",
      "Training plan side: progressive loading, seated calf raise, slow step-up and leg curl sections with plan versioning in git.",
      "Cause-and-effect research notes compiled alongside the tool."
    ],
    "g": [
      "Three.js",
      "ES modules",
      "Offline-first",
      "Training programming"
    ],
    "c": [
      "3d"
    ]
  },
  {
    "i": "16",
    "t": "Voice & Avatar Studio",
    "tag": "Avatar · Local AI",
    "p": [
      "automation"
    ],
    "l": "Local voice cloning, dubbing and talking-avatar rendering — plus upstream contributions to the open-source tools I build on.",
    "b": [
      "Run an open-source voice studio locally for cloning, design, dubbing and transcription, with heavy model runtimes on my own machine rather than a paid API.",
      "Upstream contributions to the mesh-avatar project: rendering an avatar speaking an audio track, an inpainting flow that lets style references drive the mouth region, and compositing hand-drawn mouth variants back onto the face.",
      "Blender-based VTuber and 2D avatar rigs, plus lip-sync and brain-visualisation scripts written for the pipeline."
    ],
    "g": [
      "Local inference",
      "TTS / cloning",
      "Lip sync",
      "OSS contributions",
      "Blender"
    ],
    "c": [
      "3d",
      "ai"
    ]
  },
  {
    "i": "17",
    "t": "EveryCompanyClaw — Automation Business Site",
    "tag": "Web · Business",
    "p": [
      "web"
    ],
    "l": "A marketing and product site for an AI automation consultancy, with lead-capture landing pages per product.",
    "b": [
      "Services, products, portfolio, payments, terms and privacy pages, plus social-post and Product Hunt launch assets.",
      "Dedicated landing funnels for AI prompt packs, Python script packs and Zapier templates, each with its own offer.",
      "Deployed on GitHub Pages with an audit script that checks the published pages for claims that outrun the evidence."
    ],
    "g": [
      "Static site",
      "GitHub Pages",
      "Conversion copy",
      "Claim auditing"
    ],
    "c": [
      "web"
    ]
  },
  {
    "i": "18",
    "t": "Volleyball Coaching Assets",
    "tag": "Sports science",
    "p": [
      "content"
    ],
    "l": "Periodised training prescriptions and coaching content for volleyball, produced with a dedicated sports agent.",
    "b": [
      "Written prescriptions for shoulder prehab and neck posture programmes, tracked in dated programme folders.",
      "Automated regeneration and verification scripts for training panels, so published content is reproducible and checked."
    ],
    "g": [
      "Training programming",
      "Periodisation",
      "Content automation"
    ],
    "c": [
      "sports"
    ]
  },
  {
    "i": "19",
    "t": "CFA Revise",
    "tag": "React · Education",
    "p": [
      "web"
    ],
    "l": "A React + Vite quiz app for revising CFA Level I style multiple-choice questions — 83 original questions across all 10 topic areas.",
    "b": [
      "Quiz → Results → Review flow with instant correct/incorrect feedback and an explanation per question.",
      "Questions mapped to real Learning Outcome Statement topics.",
      "Score breakdown by topic plus a cumulative missed-questions list persisted in the browser."
    ],
    "g": [
      "React",
      "Vite",
      "State management",
      "Local storage"
    ],
    "c": [
      "web"
    ]
  }
];

export const CATEGORIES = [
  {
    "key": "mobile",
    "label": "iOS",
    "blurb": "Native iOS apps in production"
  },
  {
    "key": "ai",
    "label": "AI",
    "blurb": "LLM agents, pipelines and automation"
  },
  {
    "key": "web",
    "label": "Web",
    "blurb": "Sites, web apps and backend APIs"
  },
  {
    "key": "3d",
    "label": "3D",
    "blurb": "Real-time WebGL and procedural geometry"
  },
  {
    "key": "finance",
    "label": "Finance",
    "blurb": "Trading systems and quant research"
  },
  {
    "key": "sports",
    "label": "Sports",
    "blurb": "Coaching assets and training programming"
  }
];

export const PLATFORMS = [
  {
    "key": "ios",
    "label": "Native iOS",
    "blurb": "Swift, SwiftUI and UIKit apps shipped to the App Store"
  },
  {
    "key": "web",
    "label": "Web",
    "blurb": "Sites, web apps and browser-side 3D"
  },
  {
    "key": "automation",
    "label": "Automation",
    "blurb": "Backend services, pipelines and scheduled jobs"
  },
  {
    "key": "content",
    "label": "Content",
    "blurb": "Written and produced material, not code"
  }
];

// Distinct tech tags across every project, with the projects that use them.
// The sort lives here so it uses `localeCompare`, matching the ordering the
// site has always shown.
export const TAGS = (() => {
  const m = new Map();
  for (const p of PROJECTS) {
    for (const t of p.g) {
      if (!m.has(t)) m.set(t, []);
      m.get(t).push(p.i);
    }
  }
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
})();
