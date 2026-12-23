# Jarvis Study Command Center

Build the actual shared application shell for J.A.R.V.I.S. STUDY OS, including:

1. The main responsive application layout for desktop and mobile.
2. Global navigation connecting all 8 modules.
3. Arabic and English localization with correct RTL/LTR layout switching.
4. The dark futuristic J.A.R.V.I.S. visual identity.
5. Shared header, sidebar, navigation states, and reusable UI components.
6. Persistent language preference.
7. A working initial dashboard and navigation between all 8 module pages.

Do not stop at a written plan or static mockup. Implement the working application, run it, and show me the result.

Keep the architecture modular so the remaining features can be implemented in the next stages. Do not remove or simplify the agreed project requirements.

--- Agreed project requirements (full product brief, for context; this build covers the shell above) ---

J.A.R.V.I.S. STUDY OS
Subtitle: STUDY COMMAND
Product category: Personal AI-Powered Study Operating System.

The owner is a beginner who does not know programming. Make technical decisions independently, avoid unnecessary questions, explain required manual steps in simple Arabic.

Core principles: real functionality over visual appearance; reliable data persistence; no fabricated information; privacy and security by design; excellent desktop and mobile experience; modular and maintainable architecture; no unnecessary user decisions; no misleading completion claims. The target grade of 93% is a user-defined goal, NOT an AI prediction.

Technical architecture: React, TypeScript, Tailwind CSS, reusable component system, Supabase PostgreSQL, Supabase Authentication, Supabase Storage, Supabase Edge Functions or secure server-side functions, Recharts or equivalent, Three.js or React Three Fiber for the holographic eye when practical, reliable form validation, automated testing where supported. Modular monolith with shared authentication, shared database, shared design system, shared application services, separate functional modules, clear separation between frontend and privileged backend operations. Never place AI provider keys or privileged database credentials in frontend files.

Visual identity: a cinematic futuristic laboratory inspired by the JARVIS atmosphere in Tony Stark's technology environment, NOT a copy of an existing movie interface. Deep black, midnight navy, electric blue, cyan, subtle silver details, controlled holographic illumination, sophisticated transparency and glass effects, refined micro-interactions, smooth transitions, professional typography, strong visual hierarchy.

Central visual element: a distinctive, animated AI eye with layered holographic details that reacts to application state: gentle idle animation, thinking animation when AI is processing, listening animation when microphone input is active, response animation while speaking, an error state, and never pretending to listen when the microphone is inactive.

Opening experience: cinematic J.A.R.V.I.S. intro, elegant logo reveal, short welcome sequence, skip intro option, remember intro preference.

Responsive design: desktop command center, tablet adaptation, mobile navigation, no horizontal overflow, touch-friendly controls, fast loading, accessible contrast and keyboard navigation, reduced motion support, graceful fallbacks when 3D is unavailable, avoid heavy 3D on low-powered devices.

Internationalization: complete Arabic and English. Arabic: true RTL layout, correct alignment and typography, RTL navigation, Arabic dates and labels where appropriate. English: true LTR layout and typography. Language switching updates the entire application without losing data. Save language preference per user. Translate every page, message, validation error, button, dialog, notification, and setting. Default language Arabic, English available. Dark mode is the primary theme.

Global shell: J.A.R.V.I.S. brand identity, navigation system, user profile, global search, notification center, AI assistant access, language selector, system status, responsive mobile menu, breadcrumbs where useful, consistent page transitions. The eight main modules must always be accessible:
1. Command Center
2. Mission Control
3. Subject Database
4. Focus Chamber
5. Performance Lab
6. JARVIS Intelligence
7. Exam Simulator
8. System Settings
All modules share the same user identity and database.

Command Center (initial dashboard): welcome message, date and time, current study status, user profile; large holographic AI eye with AI state indicator and quick assistant activation; widgets for target grade 93%, days remaining until next exam, overall mission completion, today's/completed/pending tasks, next planned study session, recent study activity, revision alerts, upcoming exams, important notifications; quick actions (start studying, open Mission Control, open Subject Database, start an exam, ask JARVIS, view performance). All metrics must come from actual saved data; with no data show a useful empty state; do not invent progress; show system status only after actual checks.

Rules: never claim a feature is complete if it is only a placeholder; do not replace real features with decorative buttons; do not invent records or results. Keep a clear implementation checklist of all stages so later work continues from the exact unfinished task:
Stage 1: design system, shell, navigation, localization, responsive layouts.
Stage 2: database schema, authentication, profiles, security rules.
Stage 3: Command Center, Mission Control, Subject Database.
Stage 4: Focus Chamber and persistent study sessions.
Stage 5: Performance Lab with real analytics.
Stage 6: JARVIS Intelligence, secure AI gateway, memory, optional voice.
Stage 7: Exam Simulator, results, mistake bank.
Stage 8: System Settings, notifications, files, synchronization.
Stage 9: testing, bug fixes, mobile polish, permission checks.
Stage 10: production deployment and publishing.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/47bc46af-8700-49f6-9366-908c3543bf08).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
