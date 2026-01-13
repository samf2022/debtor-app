# CLAUDE.md — Project Instructions (Collections SaaS MVP)

You are working in this repository to build a **functional MVP** for a **bimonetary (USD/Bs) collections system** in a **Venezuelan context**, delivered as a **SaaS (multi-business)** product.

Your job is to implement features **faithfully** to the docs and constraints below, with **small, shippable PRs**, strong **data isolation**, and a clean **hexagonal architecture**.

---

## 0) Golden Rules (read first)

1. **BFF only (Next.js API is the trust boundary).**
    - The client must NOT call Supabase directly for critical operations.
    - Use `/app/api/**` route handlers for all mutations and sensitive reads.

2. **Hexagonal architecture boundaries are non-negotiable.**
    - Domain has no external deps.
    - Use-cases orchestrate business logic.
    - Repositories/adapters implement ports.
    - UI calls API routes only.

3. **Multi-business SaaS with “minimum viable multitenancy”.**
    - Must have real tenant isolation from day 1 (no cross-tenant reads/writes).
    - Avoid product complexity for now: **no org switcher**, **no invites**, **no subdomains**, **no advanced RBAC**.
    - Assume **one organization per user** for MVP UX.

4. **API response shape is mandatory everywhere.**
    - Success: `{ "data": T, "meta"?: {...} }`
    - Error: `{ "error": { "code": "...", "message": string, "details"?: any } }`

5. **Security is not optional.**
    - Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client.
    - Public endpoints `/api/public/*` must be handled server-side with minimal DTOs.
    - Receipt uploads must be private + signed URLs for access.
    - Rate limit public POST endpoints (IP + debtId).

6. **Keep PRs small and shippable.**
    - One focused feature per PR.
    - Run checks before finishing.

---

## 1) Documentation Map (source of truth)

Before implementing any feature:
- Open the relevant doc(s), summarize key constraints, then code.

Docs:
- `docs/architecture.md` — Hexagonal + Next.js BFF boundaries + flows + security model
- `docs/cobros-mvp-specs.md` — MVP scope, requirements, out-of-scope items
- `docs/ui-spec.md` — Screens, components, wireframes, acceptance criteria (frontend source of truth)
- `docs/api-contract.md` — DTOs + request/response examples + error codes
- `docs/frontend-workplan.md` — PR-by-PR execution plan (PR1…PR10)

If any conflict exists:
1) `docs/architecture.md` wins for trust boundaries/security,
2) `docs/api-contract.md` wins for contract shapes,
3) `docs/cobros-mvp-specs.md` wins for scope.

---

## 2) Tech Stack & Tooling

- **Next.js (App Router)** + **TypeScript (strict)**
- **Tailwind** + **Lucide** (optionally shadcn/ui if already installed)
- **TanStack Query** for client data fetching/caching
- **Zod** for runtime validation (requests + DTOs)
- **Supabase** (Postgres/Auth/Storage)

---

## 3) Repository Structure (expected)

src/
├── domain/ # Business logic (NO external dependencies)
│ ├── entities/ # Organization, Membership, Customer, Debt, Payment, Settings
│ ├── value-objects/ # Money, ExchangeRate, PhoneE164, Status enums, OrgId, Role (keep minimal in MVP)
│ └── rules/ # Bimonetary logic, tolerances, state transitions
│
├── application/ # Use cases and ports
│ ├── use-cases/ # CreateDebt, ReportPayment, ConfirmPayment, etc.
│ ├── ports/ # Interfaces: AuthContext, Repositories, Storage, Clock, etc.
│ └── dtos/ # DTOs (validated via Zod at boundaries)
│
├── infrastructure/ # External adapters (Supabase)
│ ├── supabase/
│ │ ├── repositories/ # *RepositorySupabase implementations
│ │ ├── storage/ # ReceiptStorageSupabase (private bucket + signed URLs)
│ │ ├── auth/ # AuthProviderSupabase
│ │ └── mappers/ # DB <-> Domain mapping
│ └── config/ # env, client initialization
│
├── interfaces/ # Entry points (primary adapters)
│ └── http/
│ ├── handlers/ # Request handlers (call use-cases)
│ └── validators/ # Zod schemas for requests
│
└── app/ # Next.js App Router
├── api/ # API routes (thin wrappers calling handlers)
├── (admin)/ # Admin UI routes (authenticated)
├── pay/[debt_id]/ # Public debtor portal
└── components/ # Reusable React components


---

## 4) Dependency Rules (CRITICAL)

1. **Domain** depends on NOTHING external
2. **Application** depends only on Domain + Ports
3. **Infrastructure** implements ports, depends on Domain/Application
4. **Interfaces/HTTP** depends on Application/Domain, never on Infrastructure directly (except wiring)
5. **UI** calls HTTP API routes only, not repositories

Flow:
`UI → /app/api route → interfaces/http handler → application use-case → domain rules/entities → repositories/storage ports`

---

## 5) Minimum Viable Multitenancy (SaaS, multi-business)

### 5.1 Data model requirements (non-negotiable)
- Introduce:
    - `organizations`
    - `memberships (user_id, org_id, role)`
- All tenant tables MUST include `org_id`:
    - `customers`, `debts`, `payments`, `settings`
- All queries MUST filter by `org_id`
- All inserts MUST include `org_id` (derived from auth context — never from client input)
- `settings` must be **per-org**, not global

### 5.2 UX simplification (allowed)
- Single-org per user for now (no org switcher)
- Roles limited to: `owner`, `admin`
- No invites, no team management UI

### 5.3 Authorization & scope (CRITICAL)
Create/implement an `AuthContext` port that returns:
```ts
type AuthScope = { userId: string; orgId: string; role: 'owner' | 'admin' };
```
### Rules:

- Resolve scope server-side at request start.

- Never accept orgId from the client.

- Every use-case must receive scope (directly or via context).

- Every repository must enforce org scoping.

### 5.4 RLS (defense-in-depth)

- Use Supabase Row Level Security to prevent cross-tenant access.

- RLS is not the primary auth mechanism (BFF is), but must be present.

- Public endpoints should not rely on RLS; handle them server-side via BFF.

## 6) API Conventions

### 6.1 Route structure

- Base: /api/

- Resources plural: customers, debts, payments, settings

- Public endpoints: /api/public/*

- Non-CRUD actions as sub-routes: /confirm, /reject, /send-whatsapp, /mark-paid

## 6.2 Response format (MANDATORY)

All endpoints must return JSON using one of these two shapes.

### Success

```json
{
  "data": "T",
  "meta": {
    "pagination": "optional",
    "totals": "optional"
  }
}
````

## 6.3 Validation

- All request bodies/params MUST be validated with **Zod** in `interfaces/http/validators`.
- Never trust client inputs.
- Validate both:
    - **Admin** endpoints (`/api/*`)
    - **Public** endpoints (`/api/public/*`)
- Validation errors MUST return the standard error shape:
    - `code: "VALIDATION_ERROR"`

---

## 6.4 Key endpoints (MVP)

### Admin (authenticated)

- `GET /api/customers`
- `POST /api/customers`

- `GET /api/debts`
- `POST /api/debts`

- `POST /api/debts/:id/mark-paid`
- `POST /api/debts/:id/send-whatsapp`

- `GET /api/payments?status=pending_verification|confirmed|rejected`
- `POST /api/payments/:id/confirm`
- `POST /api/payments/:id/reject`

- `GET /api/settings`
- `PATCH /api/settings`

- `GET /api/dashboard/kpis`

- `POST /api/import/customers-debts` *(MVP+)*

### Public (no auth)

- `GET /api/public/debts/:debtId` *(minimal DTO)*
- `POST /api/public/debts/:debtId/payments`
- `POST /api/public/uploads/receipt`

---

## 7) Business Rules (bimonetary / Venezuela)

- UI should display USD and Bs equivalents using **current** `settings.bcv_rate` (“today’s rate”).
- Debt creation must store a frozen `debt.exchange_rate` at creation time.
- Payment confirmation must:
    - update payment status, and
    - recalculate debt status (`pending` / `partial` / `paid`) with tolerance.
- Prefer atomic updates for the confirm flow (transaction or RPC) to avoid inconsistent states.

---

## 8) UI/UX Guidelines (MVP)

- **Mobile-first**, then adapt to desktop.
- Navigation:
    - Mobile: bottom tabs (**Home**, **Customers**, **Payments**, **Settings**)
    - Desktop: sidebar/topbar with the same sections
- Feedback:
    - Loading skeletons and empty states
    - Toast notifications on mutations
- Public portal `/pay/[debt_id]`:
    - Minimal UI and minimal data exposure
    - Show balance and “BCV rate today”
    - Payment report form with receipt upload and/or reference

---

## 9) Security Checklist (must pass)

- [ ] Validate all inputs with Zod
- [ ] Never expose `SUPABASE_SERVICE_ROLE_KEY` to client
- [ ] Public DTOs expose minimal info (avoid extra PII)
- [ ] Receipt storage is private + accessed via signed URLs or protected endpoints
- [ ] Rate limit public POST endpoints (IP + debtId)
- [ ] Sanitize uploads (mime/type/size, server-side)
- [ ] All admin reads/writes are org-scoped and covered by RLS

---

## 10) Coding Guidelines

### 10.1 Use-case pattern

- Use-cases live in `src/application/use-cases/*`
- They receive:
    - `scope: AuthScope`
    - required repositories/ports
    - validated DTOs
- They return domain results or typed errors.

### 10.2 Typed errors

- Use consistent error codes (see API format).
- Do not throw raw errors to the client; map errors to the API shape.

### 10.3 No business logic in handlers/components

- Handlers validate + call use-cases + map errors.
- UI is dumb: calls APIs, renders states, no business rules beyond formatting.

### 10.4 Simplicity over over-engineering

- Keep value objects minimal for MVP.
- Avoid premature abstractions.

---

## 11) Git Workflow & PR Standards

### 11.1 Branch naming

Use one of:

- `feature/<short-description>`
- `fix/<short-description>`
- `chore/<short-description>`
- `test/<short-description>`

### 11.2 Commit messages

Format:

- `feat(scope): message`
- `fix(scope): message`
- `chore(scope): message`
- `test(scope): message`

### 11.3 PR checklist (required)

Before opening PR:

- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] run unit tests (if present)
- [ ] No `console.log`s
- [ ] No dead code / unused imports
- [ ] UI has loading + empty + error states

### 11.4 PR description template

Include:

- **Summary**
- **Changes**
- **Testing**
- **Screenshots** (if UI)
- **Notes / Follow-ups**

---

## 12) Out of Scope (for now)

Do NOT implement these unless explicitly requested:

- WhatsApp Business API integration (only `wa.me` link generation)
- Background jobs/queues/advanced automations
- Accounting/ledger features
- Org switching UI
- Invites/team management
- Billing/plans/subscriptions
- Subdomains per business
- Advanced RBAC beyond owner/admin

---

## 13) How to start a task (required behavior)

When given a task:

1. Open the relevant doc(s) in the Documentation Map.
2. Summarize the constraints you will follow (bullet points).
3. Create a small branch.
4. Implement with minimal surface area changes.
5. Run checks.
6. Draft PR description.
7. **Stop after the PR is ready** unless explicitly asked to continue.
