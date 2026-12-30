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
    "i": "21",
    "t": "Telegram Mini App in Rust",
    "tag": "Rust · Telegram · SSH",
    "p": [
      "automation"
    ],
    "l": "A small app inside Telegram that lets me run my Mac from my phone: see what the scheduled jobs did, approve the next step, and send work to my Windows PC. The server behind it is written in Rust.",
    "b": [
      "The Rust server builds every screen itself, so the phone only has to show HTML. Its only libraries read JSON and TOML.",
      "Telegram signs who opened the app. The server checks that HMAC signature, the person and the age of the sign-in before it shows anything.",
      "The Mac and the Windows PC work together over SSH: the Mac sends graphics work to the PC, and the PC can ask the Mac questions.",
      "The PC's key may start only two programs on the Mac. Each request is recognised in full or refused, and none of it is handed to a shell.",
      "More than 290 automated tests, many of them about what must be refused."
    ],
    "g": [
      "Rust",
      "Telegram Mini Apps",
      "SSH",
      "HMAC",
      "macOS",
      "Windows"
    ],
    "c": [
      "ai"
    ]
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
    "blurb": "Pipelines and automation"
  },
  {
    "key": "web",
    "label": "Web",
    "blurb": "Sites, web apps and backend APIs"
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
