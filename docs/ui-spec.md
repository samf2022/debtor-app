UI SPEC (MVP) — Accounts Receivable + Debtor Portal (Venezuela, bimonetary)

Context
- Tech: Next.js App Router + Tailwind + Lucide + TanStack Query. (See docs)
- BFF: Client must NOT call Supabase directly for critical operations; use /api/* endpoints. Public endpoints live under /api/public/*. (See docs)
- Business rules: always show USD/Bs equivalents using current settings.bcv_rate; debt.exchange_rate is frozen at creation (used for persisted amounts), while UI displays “today’s” equivalences with settings.bcv_rate. (See docs)
- Payment flow: debtor reports payment (pending_verification). Admin confirms/rejects; confirming recalculates debt status with tolerance. (See docs)

Multi-tenant (minimum viable, no complexity)
- Assume 1 organization per user for now; no org switcher, no invites, no subdomains.
- UI shows “Business Name” in header (read from current org scope).
- All admin API calls must be scoped server-side to the user’s org (no org selector in UI).

Global UI/UX Requirements
- Mobile-first + responsive desktop/tablet.
- Navigation:
    - Mobile: bottom tabs: Home, Customers, Payments, Settings.
    - Desktop: sidebar or topbar with the same sections/routes.
- Feedback: loading states + toast notifications after actions.
- Public debtor portal (/pay/[debt_id]): minimal UI; show current balance at today’s BCV rate.
- Error handling: API returns either { data, meta? } or { error: { code, message, details? } }. Show user-friendly messages and log details.

------------------------------------------------------------
ROUTES (APP ROUTER)
Admin (authenticated) routes group: /app/(admin)/*
- /(admin)/login (if needed)
- /(admin)/home
- /(admin)/customers
- /(admin)/customers/new
- /(admin)/customers/[id]
- /(admin)/debts (optional: can be merged into customer detail for MVP)
- /(admin)/payments
- /(admin)/settings
- /(admin)/import (optional MVP+)

Public (no auth):
- /pay/[debt_id]

------------------------------------------------------------
SHARED COMPONENTS (reusable)
1) AppShell
- Mobile: bottom tab nav (Home, Customers, Payments, Settings)
- Desktop: sidebar/topbar
- Header: business name + user menu (logout)

2) DataTable
- Supports empty state, loading skeleton, row actions, simple pagination, and a search input.
- Filters: status (dropdown) + date (optional)

3) MoneyDisplay
- Shows: USD and Bs equivalents (two-line or side-by-side)
- Always include label “BCV rate today: X” where relevant.
- Formatting: Bs with thousands separator; USD with 2 decimals.

4) Toasts + ConfirmDialog
- Use to confirm destructive actions (reject payment, mark paid).

5) UploadReceipt
- Drag/drop + file picker
- Shows file constraints (type/size), progress, and returns receipt_url/path from /api/public/uploads/receipt
- Should store only path internally if possible; request signed URL when displaying.

------------------------------------------------------------
ADMIN SCREENS

A) Home (Dashboard) — /(admin)/home
Purpose
- Quick snapshot and shortcuts.

Wireframe (mobile)
[Header: Business Name | User]
[Card] Active debt total (USD view)
[Card] Delinquency Top 10 (simple list)
[Button] View pending payments

Desktop layout: KPI cards row + Top 10 list + Pending payments shortcut.

Data
- GET /api/dashboard/kpis

Acceptance criteria
- Shows “active debt total (USD)” and “Top 10 delinquency” from API.
- Loading skeleton + error state with retry.
- Clicking shortcut goes to Payments with filter pending_verification.

B) Customers list — /(admin)/customers
Purpose
- Manage customers and create debts.

Wireframe (mobile)
[Search: name/phone]
[List]
- CustomerName
- Phone
- Quick stats: #debts pending/partial (optional)
  [+ New Customer]

Row click -> Customer detail.

Data
- GET /api/customers (with optional search query param)

Acceptance criteria
- Search filters list (client-side debounce or server query).
- Empty state: “No customers yet — create your first one”.
- Create button navigates to /customers/new.

C) New Customer — /(admin)/customers/new
Form fields
- Name (required)
- Phone E.164 (required)
- Email (optional)

Wireframe
[Name]
[Phone]
[Email]
[Save] [Cancel]

Data
- POST /api/customers

Acceptance criteria
- Zod-like validation on client + server error surfaced.
- On success: toast “Customer created” and navigate to customer detail.

D) Customer detail — /(admin)/customers/[id]
Purpose
- See customer info + manage their debts.

Wireframe
[Customer header]
- Name, phone, email
  [Actions] (optional) Copy phone, WhatsApp quick link (optional)
  [Section] Debts
- Filter: status (pending/partial/paid)
- List of debts (due date, description, status badge, money display)
  [+ New Debt]

Debt row expands or opens modal:
- Debt details
- Actions: Send WhatsApp reminder, Mark as paid (optional)
- Link to public portal: /pay/[debt_id] (copy link)

Data
- GET /api/customers (or /api/customers/:id if you add it)
- GET /api/debts (filter by customer_id)
- POST /api/debts
- POST /api/debts/:id/send-whatsapp
- POST /api/debts/:id/mark-paid

Acceptance criteria
- Can create a debt for this customer.
- Shows public portal link for each debt.
- WhatsApp action returns wa_url + message and opens wa.me in new tab.
- Mark paid requires confirmation dialog.

E) Create Debt (modal or page) — initiated from Customer detail
Fields
- Base currency selector: USD / Bs
- Amount (in base currency)
- Description (optional)
- Due date (optional)
- (No manual exchange_rate in MVP; use settings.bcv_rate server-side)

Wireframe
[Currency: USD | Bs]
[Amount]
[Due date]
[Description]
[Create]

Data
- POST /api/debts

Acceptance criteria
- On create: UI displays both USD and Bs (equivalences) using current bcv_rate.
- Debt status starts as pending.
- Show “Exchange rate at creation is frozen; today’s display uses current BCV rate” as small helper text (optional).

F) Payments (Validation queue) — /(admin)/payments
Purpose
- Review and confirm/reject reported payments.

Default filter
- status=pending_verification

Wireframe
[Tabs/Filters]
- Status: Pending | Confirmed | Rejected
  [List/Table]
  Row:
- CreatedAt
- Customer name (or debt_id if minimizing)
- Amount + currency
- Method + reference (if provided)
- Receipt link (if provided)
  [Row click -> Payment detail drawer/modal]

Payment detail (modal)
- Payment info (amount/currency/method/reference/receipt)
- Linked debt summary + current debt status
- Actions:
  [Confirm] [Reject]
  Optional overrides (MVP-friendly, can be hidden behind “Edit”):
    - Override amount
    - Override currency

Data
- GET /api/payments?status=...
- POST /api/payments/:id/confirm
- POST /api/payments/:id/reject

Acceptance criteria
- Confirm updates payment status and refreshes linked debt status (pending/partial/paid).
- Reject updates payment status and does NOT change debt totals.
- Receipt link uses signed URL or opens a secured endpoint.
- All actions show loading + toast on success/failure.

G) Settings — /(admin)/settings
Purpose
- Update BCV rate manually (MVP).

Wireframe
[BCV rate input]
[Save]
[Helper text] Used for “today’s” equivalences shown in UI.

Data
- GET /api/settings
- PATCH /api/settings

Acceptance criteria
- Displays current rate.
- Update shows toast “Rate updated”.
- Rate must be > 0; validation errors shown inline.

H) Import (Optional MVP+) — /(admin)/import
Purpose
- Upload CSV/XLSX to bulk create customers & debts.

Wireframe
[Upload CSV/XLSX]
[Show template link]
[Run import]
[Results]
- rows processed
- successes
- failures (per row)

Data
- POST /api/import/customers-debts

Acceptance criteria
- File validation (size/type) and a clear error report.
- Does not block core MVP flows if omitted.

------------------------------------------------------------
PUBLIC DEBTOR PORTAL — /pay/[debt_id]

Purpose
- Show current balance (minimal data exposure) and let debtor report a payment.

Page structure
1) Debt summary card
- “Your balance”
- MoneyDisplay (USD + Bs equivalents, computed with today’s BCV rate)
- “BCV rate today: X”
- Optional: due date + description (only if not exposing extra PII)
- Status badge: pending/partial/paid

2) Report payment form
   Fields:
- Amount (required)
- Currency (required)
- Payment method (required)
- Reference (optional) and/or Receipt upload (optional) — at least one required
- Submit

Receipt flow
- UploadReceipt component calls POST /api/public/uploads/receipt (multipart/form-data).
- Returns receipt_url/path and attaches it to the report payment payload.

On submit success
- Show confirmation state:
  “Payment submitted. Pending verification by the business.”
- Optionally show payment summary.

API
- GET /api/public/debts/:debtId (minimal DTO)
- POST /api/public/uploads/receipt
- POST /api/public/debts/:debtId/payments

Acceptance criteria
- Minimal data exposure: do NOT show unnecessary customer PII.
- Validates inputs (amount > 0, currency present, method present, and reference OR receipt_url provided).
- Rate limiting and file sanitization handled server-side (UI shows friendly messages for “too many requests” or “invalid file”).
- Works well on mobile.

------------------------------------------------------------
CLIENT DATA FETCHING (TanStack Query)
- Use query keys like:
    - ['kpis']
    - ['customers', search]
    - ['customer', id]
    - ['debts', { customerId, status }]
    - ['payments', { status }]
    - ['settings']
- Invalidate relevant keys after mutations:
    - confirm/reject payment -> invalidate payments + linked debts + kpis
    - create debt -> invalidate debts + kpis
    - update settings -> invalidate settings + any views that show bcv_rate

------------------------------------------------------------
COPY / MICROCOPY (Spanish default, optional)
Admin:
- “Pago confirmado”
- “Pago rechazado”
- “Tasa BCV actualizada”

Public:
- “Tu pago fue enviado y será verificado”
- “Sube una captura o coloca la referencia”

------------------------------------------------------------
DONE CRITERIA (MVP)
- Admin can: create customer, create debt, view debts, generate WhatsApp reminder link, view reported payments, confirm/reject payments, update BCV rate.
- Public user can: open /pay/[debt_id], see balance at today’s BCV rate, upload receipt and/or add reference, submit payment report.
- Mobile navigation (bottom tabs) and desktop navigation (sidebar/topbar) work as specified.
