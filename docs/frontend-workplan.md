PR 1 — Branch name: feature/multitenancy-schema-rls

Goal
Implement minimum viable multitenancy at the DB level with real isolation:
- Add organizations + memberships (user ↔ org) with roles: owner, admin
- Add org_id to customers, debts, payments, settings
- Make settings per-org (not global)
- Add RLS policies to enforce org isolation for authenticated users
- Add helper SQL functions: is_org_member(org_id), is_org_owner(org_id)
- Add indexes/constraints for common queries

Constraints
- Do NOT implement org switching, invites, billing, or subdomains.
- Do NOT open any table access to anon.
- Keep existing enums/status fields as defined.

Deliverables
- SQL migration(s) for schema changes
- RLS policies + helper functions
- Short README notes on how to apply migrations locally/dev

Validation
- Provide a small manual validation checklist: create two orgs/memberships and prove data isolation via queries.
  Stop after PR is ready with a PR description draft and testing results.

PR 2 — Branch name: feature/org-bootstrap-single-org

Goal
Implement “single-org per user” bootstrap flow:
- On first authenticated session, ensure the user has:
    - an organization
    - a membership (owner)
    - settings row with default bcv_rate (choose a safe placeholder and force admin to update)
- Provide a server-side bootstrap mechanism (BFF) so UI can rely on current org scope.

Implementation notes
- Add an internal endpoint (e.g., POST /api/auth/bootstrap) or integrate bootstrap into the existing auth flow/middleware.
- Return { orgId, role, orgName } for the session context.
- Ensure idempotency: calling bootstrap multiple times should not duplicate data.

Non-goals
- No org switcher UI
- No invites

Stop after PR is ready with PR description + testing checklist.

PR 3 — Branch name: feature/org-scope-repositories

Goal
Ensure every admin use-case and repository query/mutation is scoped by org:
- Implement/extend an AuthContextProvider that provides { userId, orgId, role }
- All repositories MUST filter by org_id and enforce it on writes
- Use-cases should receive scope via context (do not pass org_id from the client)
- Ensure handlers load scope at the start and reject if missing

Acceptance criteria
- It is impossible (via any admin API endpoint) to read/write records outside the user’s org.
- Public endpoints remain separate and use server-side credentials.

Stop after PR is ready with PR description + testing checklist.

PR 4 — Branch name: feature/admin-app-shell-nav

Goal
Build the admin UI shell (no business screens yet):
- Mobile bottom tabs: Home, Customers, Payments, Settings
- Desktop sidebar/topbar with same routes
- Header shows Business Name (from org scope)
- Add TanStack Query provider at app root for admin routes
- Add auth guard for admin routes (redirect to login if not authenticated)
- Add toast system + basic error boundary UI

Constraints
- Keep it minimal and consistent.
- No complex theming.
- No org switching.

Stop after PR is ready with PR description + manual UI checks list.

PR 5 — Branch name: feature/customers-list-create

Goal
Implement Customers screens:
- /(admin)/customers list with search (name/phone)
- /(admin)/customers/new create customer form (name, phone E.164, email optional)
- Use DataTable + loading/empty/error states
- Wire to BFF endpoints:
    - GET /api/customers?search=
    - POST /api/customers

Acceptance criteria
- Client + server validation (Zod)
- Successful creation navigates to customer detail and shows toast
- Search works and is debounced (or server-driven)

Stop after PR is ready with PR description + testing checklist.

PR 6 — Branch name: feature/customer-detail-debts

Goal
Implement customer detail view and debt management:
- /(admin)/customers/[id] shows customer info + debts list (filter by status)
- Create debt (modal or page):
    - base currency (USD/Bs)
    - amount in base currency
    - due date optional
    - description optional
    - server uses current settings.bcv_rate to freeze debt.exchange_rate and compute stored amounts
- Show per-debt actions:
    - Copy public portal link (/pay/[debt_id])
    - Send WhatsApp reminder (opens wa.me URL returned by API)

Endpoints
- GET /api/customers/:id (or use existing list + select if that’s current design)
- GET /api/debts?customer_id=...&status=...
- POST /api/debts
- POST /api/debts/:id/send-whatsapp

Acceptance criteria
- Debt list shows status badge + USD/Bs display (today’s BCV rate)
- WhatsApp button opens wa.me link
- Copy link works

Stop after PR is ready with PR description + testing checklist.

PR 7 — Branch name: feature/payments-queue-confirm

Goal
Implement payments validation queue:
- /(admin)/payments list with filter tabs: Pending / Confirmed / Rejected
- Default to pending_verification
- Payment detail modal/drawer:
    - amount/currency/method/reference
    - receipt link (secured; use signed URL or protected endpoint)
    - linked debt summary
    - actions: Confirm / Reject

Endpoints
- GET /api/payments?status=
- POST /api/payments/:id/confirm
- POST /api/payments/:id/reject

Rules
- Confirm must update payment and recalculate debt status atomically (transaction/RPC if available).
- Reject must not change debt totals.
- Show toasts and refresh relevant queries (payments, debts, kpis).

Stop after PR is ready with PR description + testing checklist.

PR 8 — Branch name: feature/settings-bcv-rate

Goal
Implement settings management:
- /(admin)/settings screen with:
    - bcv_rate numeric input (>0)
    - save button
    - helper text explaining usage for “today’s” equivalences

Endpoints
- GET /api/settings
- PATCH /api/settings

Acceptance criteria
- Shows current rate
- Validates input
- On save, shows toast and updates cached UI displays

Stop after PR is ready with PR description + testing checklist.

PR 9 — Branch name: feature/public-portal-pay

Goal
Implement public debtor portal:
- /pay/[debt_id]
    - Show minimal debt summary and current balance
    - Show USD/Bs with “BCV rate today: X”
    - Report payment form:
        - amount, currency, method required
        - reference optional
        - receipt upload optional
        - require at least one: reference OR receipt
    - Success state: “Payment submitted. Pending verification.”

Public endpoints (BFF)
- GET /api/public/debts/:debtId (minimal DTO; no extra PII)
- POST /api/public/uploads/receipt (multipart)
- POST /api/public/debts/:debtId/payments

Security
- Rate limit public POST endpoints (IP + debtId)
- Validate upload type/size and sanitize
- Store receipt as private; return only path; generate signed URL only when needed

Stop after PR is ready with PR description + testing checklist.

PR 10 — Branch name: test/mvp-critical-flows

Goal
Add minimum tests and final polish:
- Unit tests for key use-cases (CreateDebt, ReportPayment, ConfirmPayment)
- Add a lightweight E2E smoke test plan (Playwright optional if project already has it)
- Verify error states, empty states, loading skeletons
- Ensure no console.logs
- Run lint/build/tests

Acceptance criteria
- Document a short “MVP smoke test” checklist:
    - create customer
    - create debt
    - open public portal
    - report payment
    - confirm payment
    - verify debt status changes
    - update BCV rate
      Stop after PR is ready with PR description + test results.
