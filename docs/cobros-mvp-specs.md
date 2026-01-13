# PRD: Sistema de Gestión de Cobros Bimonetario (Venezuela) — MVP

## 1. Visión
Desarrollar una aplicación web **mobile-first** para negocios retail en Venezuela que permita:
- Gestionar **cuentas por cobrar** en **Bs.** y **USD**.
- Enviar **recordatorios por WhatsApp**.
- Permitir que el cliente **reporte pagos** (con referencia y/o captura) para que el comercio los **valide**.

---

## 2. Alcance del MVP
Incluye:
- CRUD básico de **Clientes**, **Deudas** y gestión de **Pagos reportados**.
- Portal público `/pay/[debt_id]` para reportar pagos.
- Dashboard admin con **KPIs** y módulo de **validación de pagos**.
- Configuración de **tasa BCV**.

Fuera de alcance (por ahora):
- WhatsApp Business API (se inicia con links `wa.me`).
- Automatizaciones avanzadas (colas/jobs) y contabilidad completa.

---

## 3. Stack Tecnológico
- **Next.js (App Router)** + Tailwind CSS + Lucide React.
- **Backend/BFF:** Next.js (Route Handlers en `app/api`, Server Actions cuando aplique).
- **BaaS:** Supabase (PostgreSQL, Auth, Storage).
- **Data sync:** TanStack Query.
- **Deploy:** Vercel.

> Referencias:
> - Arquitectura (Hexagonal + System Design + Data Flow): [`docs/architecture.md`](docs/architecture.md)
> - Contrato API (Endpoints + DTOs + errores): `docs/api-contract.md`

---

## 4. Modelo de Datos (Supabase)

### Organizations (NEW - Multi-tenancy)
- `id` (uuid, PK)
- `name` (text)
- `created_at` (timestamptz)

### Memberships (NEW - User ↔ Org)
- `id` (uuid, PK)
- `user_id` (uuid, FK -> auth.users)
- `org_id` (uuid, FK -> Organizations)
- `role` (enum: `owner`, `admin`)
- `created_at` (timestamptz)
- **Unique constraint:** `(user_id, org_id)`

### Customers
- `id` (uuid, PK)
- `org_id` (uuid, FK -> Organizations) ← **NEW**
- `name` (text)
- `phone` (text, formato internacional)
- `email` (text, opcional)

### Debts
- `id` (uuid, PK)
- `org_id` (uuid, FK -> Organizations) ← **NEW**
- `customer_id` (FK -> Customers)
- `amount_usd` (numeric)
- `amount_bs` (numeric)
- `exchange_rate` (numeric) — tasa al crear
- `due_date` (date)
- `status` (enum: `pending`, `paid`, `partial`)
- `description` (text)

### Payments
- `id` (uuid, PK)
- `org_id` (uuid, FK -> Organizations) ← **NEW**
- `debt_id` (FK -> Debts)
- `amount` (numeric)
- `currency` (enum: `bs`, `usd`)
- `payment_method` (text)
- `reference` (text)
- `receipt_url` (text)
- `status` (enum: `pending_verification`, `confirmed`, `rejected`)

### Settings (per-org)
- `id` (uuid, PK)
- `org_id` (uuid, FK -> Organizations, UNIQUE) ← **NEW**
- `bcv_rate` (numeric)

---

## 4.1 Multi-tenancy (Minimum Viable)

### Approach
- **Real data isolation** between businesses from day 1.
- **Single org per user** assumed (no org switcher).
- Roles limited to: `owner`, `admin`.

### Auth Context
Every authenticated request resolves:
```typescript
{ userId: string, orgId: string, role: 'owner' | 'admin' }
```

### Org Scoping Rules
1. All repositories **must** filter by `org_id`.
2. All mutations **must** include `org_id`.
3. Public endpoints (`/api/public/*`) bypass RLS, use BFF with service key.

### First Login / Signup Flow
1. User signs up via Supabase Auth.
2. Trigger/hook creates:
   - New `organization` record
   - New `membership` (user → org, role = `owner`)
   - New `settings` record for org (default `bcv_rate`)
3. User is now ready to use the app.

### Non-goals (explicitly excluded)
- Org switching UI
- Team invites / management
- Billing / plans
- Subdomains
- Advanced RBAC beyond owner/admin

---

## 5. Funcionalidades Principales (MVP)

### 5.1 Gestión de Datos
- **Carga manual:** formularios rápidos para clientes y deudas.
- **Importación masiva:** CSV/Excel para cargar clientes y deudas históricas.

### 5.2 Recordatorios por WhatsApp
- Generar links `wa.me` con mensaje pre-redactado.
- Disparadores: manual (masivo) + vista de vencimientos diarios.

### 5.3 Portal del Deudor (Público)
- Ruta: `/pay/[debt_id]`
- Visualiza saldo y tasa vigente.
- Permite **reportar pago** (monto/moneda/método + referencia y/o captura).

### 5.4 Dashboard del Comercio (Admin)
- KPI: deuda activa total (vista en USD).
- KPI: ranking de morosidad (Top 10).
- Validación de pagos: confirmar/rechazar; al confirmar se actualiza estado de deuda.

### 5.5 Settings (Admin)
- Actualización manual de `bcv_rate` (MVP).

---

## 6. Reglas de Negocio
1. **Bimonetarismo:** mostrar siempre equivalentes según `Settings.bcv_rate`.
2. **Validación flexible:** el admin puede marcar deuda como pagada aunque exista discrepancia menor por decimales.

---

## 7. UX/UI Requirements
- **Mobile-first + Responsive:** debe adaptarse correctamente a **desktop** y tablets.
- **Navegación:**
    - Mobile: bottom tabs (Inicio, Clientes, Pagos, Ajustes).
    - Desktop: layout equivalente (sidebar/topbar) manteniendo rutas/secciones.
- **Feedback:** loading states y toasts tras acciones (ej. validar pago).
