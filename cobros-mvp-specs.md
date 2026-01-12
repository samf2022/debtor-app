# PRD: Sistema de Gestión de Cobros Bimonetario (Venezuela)

## 1. Visión del Proyecto
Desarrollar un MVP de una aplicación web **Mobile-First** para negocios retail en Venezuela. El sistema permite gestionar cuentas por cobrar en Bolívares (Bs.) y Dólares (USD), automatizar recordatorios por WhatsApp y permitir que los clientes reporten sus propios pagos para validación del comercio.

---

## 2. Stack Tecnológico
- **Frontend:** Next.js (App Router) + Tailwind CSS + Lucide React (Icons).
- **Backend (BFF/API):** Next.js Backend (Route Handlers en `app/api`, Server Actions cuando aplique) para exponer endpoints, orquestar casos de uso y centralizar reglas de negocio.
- **Backend/BaaS:** Supabase (PostgreSQL, Auth, Storage para capturas de pago).
- **Estado Global:** TanStack Query (React Query) para sincronización de datos.
- **Despliegue:** Vercel.

---

## 2.1. Arquitectura y Enfoque de Diseño (Arquitectura Hexagonal)
El proyecto debe seguir un patrón de **arquitectura hexagonal (Ports & Adapters)** para mantener el dominio independiente del framework y de proveedores externos.

### Principios
- **Dominio aislado:** Entidades y reglas de negocio sin dependencias de Next.js/Supabase.
- **Casos de uso (Application):** Orquestan flujos (crear deuda, reportar pago, confirmar pago, etc.) y dependen de **interfaces (puertos)**, no de implementaciones.
- **Adaptadores (Infrastructure):**
    - **Adaptadores primarios (entrada):** Route Handlers / Server Actions de Next.js (HTTP) que reciben requests y llaman casos de uso.
    - **Adaptadores secundarios (salida):** Implementaciones concretas para Supabase (DB/Auth/Storage), WhatsApp link builder, integraciones futuras.
- **Inversión de dependencias:** Los adaptadores dependen del núcleo (puertos), nunca al revés.

### Rol de Next.js + Supabase
- **Next.js** actuará como **backend principal (BFF)**: valida input, aplica reglas, maneja autorización, y expone endpoints al frontend.
- **Supabase** se usará como **infraestructura**: persistencia (Postgres), autenticación (Auth), almacenamiento (Storage) y políticas (RLS).
- Se prioriza el acceso a Supabase **desde el backend de Next.js** para proteger llaves sensibles y centralizar lógica (evitar “lógica crítica” en el cliente).

### Estructura sugerida (referencial)
- `src/domain/` (entidades, value objects, reglas)
- `src/application/` (casos de uso, puertos/interfaces, DTOs)
- `src/infrastructure/` (repositorios Supabase, storage, mappers, config)
- `src/interfaces/http/` (controllers/handlers Next.js, validaciones request/response)

---

## 3. Modelo de Datos (Esquema de Base de Datos)
El sistema debe manejar las siguientes tablas en Supabase:

### 3.1. Customers
- `id` (uuid, PK)
- `name` (text)
- `phone` (text) - Formato internacional (ej: +58412...)
- `email` (text, opcional)

### 3.2. Debts (Deudas)
- `id` (uuid, PK)
- `customer_id` (FK -> Customers)
- `amount_usd` (numeric)
- `amount_bs` (numeric)
- `exchange_rate` (numeric) - Tasa BCV al momento de creación.
- `due_date` (date)
- `status` (enum: 'pending', 'paid', 'partial')
- `description` (text)

### 3.3. Payments (Pagos reportados)
- `id` (uuid, PK)
- `debt_id` (FK -> Debts)
- `amount` (numeric)
- `currency` (enum: 'bs', 'usd')
- `payment_method` (text) - Ej: Pago Móvil, Zelle, Efectivo.
- `reference` (text)
- `receipt_url` (text) - Link a Supabase Storage (captura de pantalla).
- `status` (enum: 'pending_verification', 'confirmed', 'rejected')

### 3.4. Settings
- `bcv_rate` (numeric) - Tasa del día (actualizable manualmente o via API).

---

## 4. Funcionalidades Principales (MVP)

### 4.1. Gestión de Datos
- **Carga Manual:** Formulario rápido para nuevos clientes y deudas.
- **Importación Masiva:** Parser de archivos CSV/Excel para cargar lista de clientes y deudas históricas de una sola vez.

### 4.2. Motor de Mensajería (WhatsApp)
- **Lógica de Envío:** Generar links de `wa.me` con mensajes pre-redactados.
- **Contenido del Mensaje:**  
  `"Hola [Nombre], tu saldo es $[MontoUSD] / [MontoBs]. Tasa BCV: [Tasa]. Paga aquí: [Link_Portal]".`
- **Disparadores:** Botón manual masivo y lista de vencimientos diarios.

### 4.3. Portal del Deudor (Público)
- **Ruta dinámica:** `/pay/[debt_id]`.
- Muestra saldo actualizado a la tasa BCV del día.
- Formulario para que el cliente adjunte captura, referencia y monto.

### 4.4. Dashboard del Comercio (Admin)
- **KPI 1:** Deuda total activa convertida a USD.
- **KPI 2:** Ranking de morosidad (Top 10 clientes con más días de retraso).
- **Módulo de Validación:** Lista de pagos pendientes por revisar. Al confirmar, la factura cambia a `'paid'`.

---

## 5. Reglas de Negocio Específicas
1. **Bimonetarismo:** Las deudas se crean en una moneda base pero el sistema debe mostrar siempre el equivalente según la tasa `Settings.bcv_rate`.
2. **Validación Flexible:** El dueño del negocio puede marcar una deuda como "Pagada" incluso si el reporte del cliente tiene una pequeña discrepancia por decimales.

---

## 6. UX/UI Requirements
- **Mobile-First + Responsive:** La interfaz se diseña primero para móviles, pero debe **adaptarse fluidamente** a tablet y desktop (responsive design), manteniendo legibilidad, jerarquía visual y eficiencia en pantallas grandes.
- **Diseño en Desktop:** En escritorio, los módulos deben aprovechar el espacio adicional (ej. tablas más anchas, paneles laterales, vistas en 2 columnas) sin romper el flujo definido para móvil.
- **Navegación:**
    - **Mobile:** Bottom tabs para el dueño (Inicio, Clientes, Pagos, Ajustes).
    - **Desktop (responsive):** La navegación puede cambiar a sidebar/topbar manteniendo las mismas secciones y rutas.
- **Feedback:** Estados de carga y notificaciones tipo "Toast" tras validar pagos.


---

## 7. Convenciones de Endpoints (BFF Next.js + Supabase)

### 7.1. Principios
- **Next.js como BFF:** el frontend consume endpoints internos (Route Handlers en `app/api/**`) que ejecutan casos de uso del núcleo (hexagonal) y acceden a Supabase mediante adaptadores.
- **No lógica crítica en el cliente:** cálculos de saldo, validación de pagos, cambios de estado y autorización se ejecutan en backend.
- **Separación hexagonal:**
    - HTTP (Next.js handlers) = adaptadores primarios
    - Repositorios/Storage/Auth Supabase = adaptadores secundarios
    - Casos de uso = Application
    - Reglas y entidades = Domain

### 7.2. Convención de rutas
- Base: `/api/*`
- Recursos en plural: `customers`, `debts`, `payments`, `settings`
- Endpoints públicos explícitos: `/api/public/*`
- Acciones que no son CRUD puro se expresan como sub-rutas: `.../confirm`, `.../reject`, `.../send-reminders`
- Se recomienda incluir `v1` si se desea versionado: `/api/v1/...` (opcional para MVP, recomendado)

### 7.3. Autenticación y autorización
- **Admin (comercio):** requiere sesión válida (Supabase Auth). Endpoints bajo `/api/*` (excepto `/api/public/*`).
- **Portal deudor (público):** accesible sin login, pero con controles:
    - Validar que `debt_id` exista
    - Solo exponer datos mínimos necesarios
    - Evitar acceso masivo: rate limit básico a nivel app/proxy si aplica

> **Nota:** RLS en Supabase se mantiene como defensa adicional, pero el BFF es el punto principal de control.

### 7.4. Formato estándar de respuesta y errores
- **Respuesta OK:**  
  `{ "data": ..., "meta": { ... } }` (meta opcional: paginación, totales)
- **Error:**  
  `{ "error": { "code": "VALIDATION_ERROR|UNAUTHORIZED|NOT_FOUND|CONFLICT|INTERNAL", "message": "...", "details": [...] } }`
- **Validación:** Zod (o equivalente) en handlers antes de ejecutar casos de uso.

### 7.5. Endpoints propuestos (MVP)

#### 7.5.1. Customers (Admin)
- `GET /api/customers?search=&page=&pageSize=`  
  Lista clientes (con búsqueda por nombre/teléfono).
- `POST /api/customers`  
  Crea cliente.
- `GET /api/customers/:id`  
  Detalle cliente.
- `PATCH /api/customers/:id`  
  Edita datos básicos.

**Casos de uso típicos:**
- `CreateCustomer`
- `ListCustomers`
- `UpdateCustomer`

#### 7.5.2. Debts (Admin)
- `GET /api/debts?status=&dueFrom=&dueTo=&customerId=&page=&pageSize=`  
  Lista deudas con filtros.
- `POST /api/debts`  
  Crea deuda (almacena `exchange_rate` “al momento”).
- `GET /api/debts/:id`  
  Detalle deuda + pagos asociados.
- `PATCH /api/debts/:id`  
  Actualiza campos permitidos (ej. descripción, fecha, status bajo reglas).
- `POST /api/debts/:id/mark-paid`  
  Marca como pagada manualmente (regla de validación flexible).
- `POST /api/debts/:id/send-whatsapp`  
  Devuelve link `wa.me` con mensaje prearmado (o registra el intento si se decide).

**Casos de uso típicos:**
- `CreateDebt`
- `ListDebts`
- `GetDebtDetail`
- `MarkDebtAsPaid`
- `BuildWhatsappReminderLink`

#### 7.5.3. Payments (Admin + Público para reportar)
**Admin:**
- `GET /api/payments?status=pending_verification&page=&pageSize=`  
  Lista pagos pendientes.
- `POST /api/payments/:id/confirm`  
  Confirma pago y actualiza estado de deuda según reglas.
- `POST /api/payments/:id/reject`  
  Rechaza pago.

**Público (Portal deudor):**
- `POST /api/public/debts/:debtId/payments`  
  Reporte de pago del cliente (monto, moneda, referencia, método, recibo).
- `POST /api/public/uploads/receipt`  
  Subida de captura (si se separa el flujo en 2 pasos); retorna `receipt_url`.

**Casos de uso típicos:**
- `ReportPayment`
- `ListPendingPayments`
- `ConfirmPayment`
- `RejectPayment`
- `UploadReceipt`

#### 7.5.4. Settings / BCV Rate (Admin)
- `GET /api/settings`  
  Obtiene settings (incluye `bcv_rate`).
- `PATCH /api/settings`  
  Actualiza `bcv_rate` manualmente.
- *(Opcional MVP+)* `POST /api/settings/bcv/sync`  
  Sincroniza tasa vía fuente externa (si se implementa luego).

**Casos de uso típicos:**
- `GetSettings`
- `UpdateBcvRate`

#### 7.5.5. Dashboard (Admin)
- `GET /api/dashboard/kpis`  
  KPI 1: deuda activa convertida a USD (según tasa actual).
- `GET /api/dashboard/delinquency-top?limit=10`  
  KPI 2: ranking morosidad.

**Casos de uso típicos:**
- `GetDashboardKpis`
- `GetDelinquencyRanking`

#### 7.5.6. Importación Masiva (Admin)
- `POST /api/import/customers-debts`  
  Recibe CSV/Excel (o archivo ya subido) y ejecuta parser + carga.

**Casos de uso típicos:**
- `ImportCustomersAndDebts`

### 7.6. Mapeo rápido a Hexagonal (Ports & Adapters)

- **HTTP Adapter (Next.js Route Handler):**  
  Parse/validate request → llama `UseCase.execute(dto)` → responde JSON.

- **Ports (Interfaces) en Application:**
    - `CustomerRepository`, `DebtRepository`, `PaymentRepository`
    - `SettingsRepository`
    - `ReceiptStorage` (para Storage)
    - `AuthProvider` (sesión/usuario)

- **Adapters (Supabase):**
    - Implementan repositorios (Postgres) + storage + auth (usando supabase client en server).
