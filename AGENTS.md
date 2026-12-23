<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture (project rules)

- Modular monolith: each module's logic and screens live in `src/modules/<module>/`; route files in `src/routes/` stay thin and only mount a module. Why: later stages add features per module without touching the shell.
- `src/modules/registry.ts` is the single source for the module list (navigation, search, breadcrumbs, pages). Why: all eight modules must stay reachable from one definition.
- The shared frame lives in `src/components/shell/` and is mounted once in `__root.tsx`; reusable HUD pieces live in `src/components/jarvis/`. Why: one shell and design system for every module.
- All user-facing text comes from `src/i18n/en.ts` and `src/i18n/ar.ts` via `useI18n()`; `ar` must match the shape of `en`. Why: complete Arabic and English coverage.
- Layout uses logical properties (`ms-`, `pe-`, `start-`, `border-e`, `text-start`), never left/right; no letter-spacing on text that can be Arabic (use `.hud-label`). Why: true RTL/LTR switching.
- The saved language is read in the root `beforeLoad` (cookie on the server) so the first paint has the right direction. Why: no flash of the wrong language.
- Screens read data through a module data hook that returns null/empty when nothing is saved, and render `EmptyState`; never hard-code sample figures. Why: no fabricated data.
- `AiEye` state must mirror the real assistant state; "listening" only while the microphone is active. Why: agreed product rule.
- AI calls and privileged data access run only in server functions (`src/lib/*.functions.ts`), never in browser code. Why: keys stay off the client.
- `roadmap.md` is the stage checklist; update it whenever a stage item is finished. Why: later work continues from the exact unfinished task.
