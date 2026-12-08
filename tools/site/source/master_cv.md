# Michael Chun Kin Wu

**Phone:** 61242099  |  **Email:** wuchunkin123@gmail.com  |  **GitHub:** github.com/mkwu7380  |  **LinkedIn:** linkedin.com/in/michael-chun-kin-wu-67952b141

## PROFILE SUMMARY

Mobile and software developer building native iOS apps (Swift, SwiftUI) for major Hong Kong financial and payment platforms, with working knowledge of Android (Kotlin) from aligning iOS and Android implementations, and full-stack experience in React JS and Node.js. Experienced in digital identity integration (iAM Smart OAuth), web-to-native architecture, cloud deployment and CI/CD. Leverages AI coding assistants (Claude) to accelerate development and improve code quality, and runs open-source generative image and video models on self-hosted hardware (ComfyUI, Qwen Image).

## PROFESSIONAL EXPERIENCE

### Software Developer, Octopus Cards Limited (Appnovation Secondment)

Sep 2024 - Jun 2026

- Architected and delivered native iOS (Swift) features for the Octopus app, aligning architecture, logic and UX with the Android (Kotlin) team to keep feature parity across platforms

- Integrated iAM Smart (HKSAR digital identity) OAuth 2.0 authentication on iOS, including app-to-app redirect, authorization code exchange and secure token storage in Keychain; aligned the flow with the Android implementation

- Designed the web-to-native architecture embedding React JS web components in native WebViews, with a JavaScript bridge for secure data exchange, deep linking and navigation

- Developed React JS front-end modules backed by Node.js services and REST APIs to power in-app web journeys

- Coordinated with PMs and third-party vendors; managed sprints in Jira and automated builds via CI/CD

- Utilized Claude (AI coding assistant) to accelerate code reviews, prototype architectural designs, and generate boilerplate code

**Skills Used:** Swift, iOS, React JS, Node.js, React Native, iAM Smart OAuth 2.0, WebView / JS Bridge, Android (cross-platform alignment), Jira, CI/CD, Claude (AI-assisted development)

### Software Developer, Hang Seng Bank (GreenTomato Secondment)

Aug 2023 - Sep 2024

- Created the iOS POC from scratch in SwiftUI, architected with MVVM and clean architecture principles following banking design guidelines

- Aligned architecture, business logic and UI behaviour with the Android (Kotlin) team to keep the iOS and Android apps consistent

- Translated business requirements into detailed technical designs, reviewed against the Android implementation

- Implemented comprehensive unit testing achieving 85% code coverage; strengthened UI and E2E testing to reduce defects

- Delivered three major releases on schedule, coordinated with the Android team

- Resolved concurrency issues in cloud-deployed workflows, including thread safety, race conditions, and deadlocks

- Streamlined iOS build and deployment with Jenkins CI/CD pipelines

**Skills Used:** Swift, SwiftUI, MVVM, Clean Architecture, Android (cross-platform alignment), XCTest, Jenkins, CI/CD, AWS, E2E Testing

### iOS Developer, GreenTomato

Apr 2023 - Aug 2023

- Built enterprise iOS app using UIKit with MVVM, integrating RESTful APIs with data caching in an Agile team

- Explored KMM (Kotlin Multiplatform Mobile) concepts to accelerate cross-platform development learning curve

**Skills Used:** Swift, UIKit, MVVM, Kotlin Multiplatform Mobile (KMM), RESTful APIs

### Movie6 Mobile App

- Fixed UI/logic defects using RxSwift and integrated AI-driven recommendation features with PM

- Improved test coverage and refactored legacy code

**Skills Used:** RxSwift, XCTest

## PERSONAL PROJECTS

### AI Operations Assistant Platform

2026 - Present

- Designed and operate a multi-agent AI automation system with provider failover for guaranteed uptime, and manage OAuth token lifecycle for third-party API integrations — directly transferable to the iAM Smart OAuth work above

- Diagnose live production issues through structured root-cause testing rather than assumption, a verify-before-claim discipline suited to data-sensitive operations

**Skills Used:** AI/LLM integration, OAuth & API authentication, workflow automation, production debugging

### Self-Hosted Generative AI Image & Video Pipeline

2026 - Present

- Run open-source image models (Qwen Image text-to-image and image-edit) through ComfyUI on a local GPU machine, instead of relying only on paid cloud APIs

- Built a Python wrapper that turns exported ComfyUI workflows into reusable templates with named placeholders (prompt, seed, steps, input image), submits them to the ComfyUI API, polls for completion and collects the outputs, usable from both the command line and scheduled jobs

- Automated scheduled daily pipelines that generate storyboard images locally, produce short video clips via a cloud video model, edit them together, and deliver the result through Telegram; an unattended end-to-end run has completed successfully

- Designed a fallback so the pipeline switches to a cloud image model when the local machine is unreachable, and checks outputs before delivery

**Skills Used:** ComfyUI, open-source diffusion models (Qwen Image), Python automation, REST API integration, scheduled workflows, local GPU inference

### Job Application Automation Pipeline

2026 - Present

- Built a Python pipeline that scans job sources and ATS APIs on a schedule (about 12,000 listings per run), filters them with rule-based and LLM scoring, and tailors a CV and cover letter per role, with a fact-check step that rejects claims not backed by the master CV

- Delivers each shortlisted job to Telegram as an approval card; one tap sends the application by email over SMTP, or opens a pre-filled ATS form in a browser for a human to review and submit, so nothing is submitted unattended

- Operates it in production: persistent job and event store, de-duplication, logged send failures instead of silent ones, and fixes found by reading live logs (a crash-looping Telegram poller, a mail-filing step that stalled for 12 minutes, malformed addresses)

**Skills Used:** Python, LLM integration, workflow automation, Playwright / browser automation, SMTP, Telegram Bot API, SQLite, scheduled jobs

## TECHNICAL SKILLS

Languages: Swift, Kotlin, Java, JavaScript, Python, Shell

Mobile: iOS (SwiftUI, UIKit), Android (Kotlin, working knowledge), React Native, KMM, iAM Smart OAuth 2.0

Web: React JS, Node.js, RESTful APIs, PostgreSQL

AI & Automation: LLM/AI agent integration, self-hosted generative AI (ComfyUI, Qwen Image, open-source diffusion models), OAuth & API auth, workflow automation, production monitoring

Tools & Platforms: AWS, Jenkins, Fastlane, Jira, Claude (AI Coding Assistant)

CI/CD: Jenkins, Fastlane, cloud deployment pipelines (AWS), automated testing & linting workflows

Certifications: AWS Cloud Foundations, React

## EDUCATION

BSc Computer Science, University of York2018 - 2021

MSc Project Management, Finance and Risk, City, University of London2021 - 2022
