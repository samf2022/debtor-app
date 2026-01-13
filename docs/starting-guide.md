Read CLAUDE.md and follow it strictly.

Before coding:
1) Open and summarize the key constraints from:
- docs/architecture.md
- docs/cobros-mvp-specs.md

Then start with PR 4 (feature/admin-app-shell-nav):
- Build the admin AppShell with mobile bottom tabs (Home, Customers, Payments, Settings)
- Desktop sidebar/topbar with same routes
- Add TanStack Query provider for admin routes
- Add toast notifications + loading/empty/error states scaffolding

Constraints:
- No org switcher, no invites, single-org UX
- UI must call /api/** only (BFF), no direct Supabase calls

Create a new branch, implement, run npm run lint and npm run build, and draft the PR description.
Stop after the PR is ready.
