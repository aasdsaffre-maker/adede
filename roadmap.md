# J.A.R.V.I.S. STUDY OS — implementation checklist

Continue from the first unchecked item. Never mark an item done while it is a placeholder.

## Stage 1 — design system, shell, navigation, localization, responsive layouts
- [x] Dark J.A.R.V.I.S. design system (colors, fonts, glass panels, reduced-motion support)
- [x] Animated AI eye component with idle / thinking / listening / speaking / error states (SVG; 3D optional later)
- [x] Responsive shell: desktop sidebar, header, mobile tab bar and drawer
- [x] Navigation between all 8 module pages, breadcrumbs, page transitions
- [x] Arabic (default, RTL) and English (LTR) with saved language preference (device; per account in Stage 2)
- [x] Module search (Ctrl+K), notification center, system status from real checks, profile menu
- [x] Command Center layout wired to real saved study data
- [ ] Cinematic intro: logo reveal, welcome sequence, skip option, remembered preference
- [ ] Tablet-specific layout tuning beyond the shared mobile pattern

## Stage 2 — database schema, authentication, profiles, security rules
- [x] Unified persistent data layer (`src/lib/study-store.ts`): real Supabase sync when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are set, automatic local device persistence with JSON backup/restore otherwise
- [ ] Connect cloud credentials (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`) to activate multi-device cloud accounts

## Stage 3 — Command Center, Mission Control, Subject Database
- [x] Wire Command Center widgets to saved data (`src/modules/command/dashboard-data.ts`)
- [x] Mission Control tasks, Kanban drag-and-drop, timeline, smart reschedule with confirmation & undo
- [x] Subject Database (subjects, curriculum lessons, 5 study stages, notes, attachments, search)
- [x] Global search across modules and saved study content

## Stage 4 — Focus Chamber and persistent study sessions
- [x] Focus timer with breaks, active-time accounting, recovery after refresh, notes, summary & history

## Stage 5 — Performance Lab with real analytics
- [x] Real Recharts charts, 70-day activity heatmap, strengths/weaknesses, and PDF print export

## Stage 6 — JARVIS Intelligence, secure AI gateway, memory, optional voice
- [x] Server-side Gemini AI (`src/lib/jarvis-ai.functions.ts`), 4 modes, memory toggles, optional Web Speech voice, live AI eye state
- [ ] Configure `GEMINI_API_KEY` secret in Settings > Secrets to activate live model replies

## Stage 7 — Exam Simulator, results, mistake bank
- [x] Practice vs strict Official modes, 5 question types, manual & AI builders, results, mistake bank, history

## Stage 8 — System Settings, notifications, files, synchronization
- [x] Profile, target grade & exam date, notifications, audio, voice, AI memory, JSON backup/import & reset

## Stage 9 — testing, bug fixes, mobile polish, permission checks
- [ ] Full manual QA pass with cloud credentials enabled

## Stage 10 — production deployment and publishing
- [ ] Publish
