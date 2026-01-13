# Arquitectura: System Design + Data Flow (Hexagonal + Next.js Backend + Supabase)

## 1. Objetivo de la arquitectura
Diseñar un sistema donde:
- La **lógica de negocio (dominio)** sea independiente de Next.js y Supabase.
- Next.js funcione como **BFF (Backend for Frontend)** y punto único de orquestación.
- Supabase se use como **infraestructura** (DB/Auth/Storage) detrás de adaptadores.
- Sea fácil **evolucionar** (cambiar proveedor, añadir colas, jobs, integraciones) sin reescribir el núcleo.

---

## 2. Vista de alto nivel (Componentes)
**Cliente (Browser / Mobile Web)**
- UI (Next.js App Router)
- TanStack Query para cache/sync

**Backend (Next.js en Vercel)**
- Route Handlers (`app/api/**`) y/o Server Actions
- Validación de input (Zod)
- Autorización (sesión Supabase, claims)
- Orquestación de casos de uso (Application)

**Infraestructura (Supabase)**
- Postgres (tablas: organizations, memberships, customers, debts, payments, settings)
- Auth (login admin, sesiones)
- Storage (receipts)
- RLS (org isolation as defense-in-depth)

---

## 3. Arquitectura Hexagonal (Ports & Adapters)

### 3.1 Capas y responsabilidades
**Domain**
- Entidades: `Organization`, `Membership`, `Customer`, `Debt`, `Payment`, `Settings`
- Reglas: bimonetarismo, tolerancias, transición de estados (`pending/partial/paid`, etc.)
- Value Objects (opcional): `Money`, `ExchangeRate`, `PhoneE164`, `DebtStatus`, `PaymentStatus`, `OrgId`, `Role`

**Application**
- Casos de uso (Use Cases): crean/leen/actualizan agregados y aplican reglas
- **Auth Context** propagado a todos los casos de uso:
    ```typescript
    interface AuthContext {
      userId: string;
      orgId: string;
      role: 'owner' | 'admin';
    }
    ```
- Puertos (interfaces) que definen dependencias:
    - `OrganizationRepository`
    - `MembershipRepository`
    - `CustomerRepository`
    - `DebtRepository`
    - `PaymentRepository`
    - `SettingsRepository`
    - `ReceiptStorage`
    - `AuthContextProvider` (resuelve AuthContext desde sesión)
    - (Opcional) `Clock`, `IdGenerator`

**Infrastructure (Adapters secundarios)**
- Implementaciones con Supabase:
    - Repositorios (Postgres)
    - Storage (subida/lectura de receipts)
    - Auth (validación de sesión, lectura de user/org)
- Mappers: DB ⇄ Domain / DTO

**Interfaces (Adapters primarios)**
- HTTP Handlers (Next.js): parsean requests, validan, llaman casos de uso y devuelven response
- (Opcional) Webhooks o Cron endpoints en el futuro

### 3.2 Regla de dependencias
- Domain **no depende** de nada.
- Application depende solo de **puertos**.
- Infrastructure e Interfaces dependen del núcleo (Domain/Application), nunca al revés.

---

## 4. Diseño de ejecución (Runtime) y límites de confianza

### 4.1 Next.js como BFF (límites)
- El **cliente no** habla directo con Supabase para operaciones críticas.
- El **backend** centraliza:
    - Validación (Zod)
    - Autorización (sesión y permisos)
    - Reglas de negocio (use cases)
    - Acceso a Supabase mediante adaptadores

### 4.2 Claves y seguridad
- `SUPABASE_SERVICE_ROLE_KEY` **solo en server** (Route Handlers / Server Actions).
- `SUPABASE_ANON_KEY` solo si se requiere para sesiones, preferiblemente manejado server-side.
- Storage de receipts:
    - Recomendado: bucket privado + **signed URLs** (evita exposición pública).
- RLS:
    - Se usa como defensa adicional (no única).
    - La autorización primaria vive en el BFF.

---

## 5. Modelo de datos (Ownership y consistencia)

### 5.1 Tablas (Supabase)
- `organizations` (tenant container)
- `memberships` (user ↔ org, roles: owner/admin)
- `customers` (org_id scoped)
- `debts` (org_id scoped, incluye `exchange_rate` al crear)
- `payments` (org_id scoped, status de verificación)
- `settings` (org_id scoped, `bcv_rate` vigente)

### 5.2 Multi-tenancy: Org Isolation

**All tenant-scoped tables include `org_id`:**
- `customers.org_id`
- `debts.org_id`
- `payments.org_id`
- `settings.org_id`

**Repository queries MUST always include org_id:**
```typescript
// CORRECT
const customers = await supabase
  .from('customers')
  .select('*')
  .eq('org_id', authContext.orgId);

// WRONG - never do this
const customers = await supabase
  .from('customers')
  .select('*');
```

### 5.3 Consistencia de estados
- Un `Payment` confirmado puede disparar cambio en `Debt.status`:
    - `paid` si cubre total (con tolerancia configurable)
    - `partial` si cubre parte
    - `pending` si aún no hay pagos confirmados

> Recomendación: las actualizaciones de `payments` y `debts` deben ejecutarse en una **transacción** (o lógica equivalente) desde el repositorio/adaptador.

---

## 5.4 RLS Policies (Defense-in-Depth)

RLS provides database-level isolation as a safety net. Primary authorization lives in the BFF.

### Helper Functions
```sql
-- Check if user is member of an org
CREATE OR REPLACE FUNCTION is_org_member(check_org_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = auth.uid()
    AND org_id = check_org_id
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Check if user is owner of an org
CREATE OR REPLACE FUNCTION is_org_owner(check_org_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM memberships
    WHERE user_id = auth.uid()
    AND org_id = check_org_id
    AND role = 'owner'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Get user's org_id (assumes single org per user)
CREATE OR REPLACE FUNCTION get_user_org_id()
RETURNS uuid AS $$
  SELECT org_id FROM memberships
  WHERE user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER;
```

### Policy Examples
```sql
-- Customers: users can only access their org's customers
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own org customers"
  ON customers FOR SELECT
  USING (is_org_member(org_id));

CREATE POLICY "Users can insert to own org"
  ON customers FOR INSERT
  WITH CHECK (org_id = get_user_org_id());

CREATE POLICY "Users can update own org customers"
  ON customers FOR UPDATE
  USING (is_org_member(org_id));

CREATE POLICY "Users can delete own org customers"
  ON customers FOR DELETE
  USING (is_org_member(org_id));

-- Apply similar policies to: debts, payments, settings
```

### Public Endpoints Bypass
Public endpoints (`/api/public/*`) use `SUPABASE_SERVICE_ROLE_KEY` which bypasses RLS. The BFF handles authorization for these routes.

---

## 6. Data Flow (Flujos principales)

### 6.1 Autenticación Admin (sesión)
**Actor:** Admin
**Flujo:**
1. Admin inicia sesión (Supabase Auth).
2. El cliente obtiene cookie/token de sesión.
3. En cada request a `/api/**`, el BFF:
    - lee sesión (adaptador Auth)
    - **resuelve membership** (user → org, role)
    - valida que exista y tenga permisos
4. Solo entonces ejecuta el caso de uso **con AuthContext**.

**Datos que viajan:**
- `access_token`/cookies (cliente → BFF)
- `AuthContext { userId, orgId, role }` (BFF → Application)

### 6.1.1 First Signup Flow (Org Creation)
**Actor:** New User
**Secuencia:**
1. User signs up via Supabase Auth.
2. Database trigger `on_auth_user_created`:
   - Creates new `organization` (name = user email or default)
   - Creates `membership` (user_id, org_id, role = 'owner')
   - Creates `settings` (org_id, bcv_rate = default)
3. User is redirected to dashboard, AuthContext resolves normally.

```sql
-- Trigger example
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
DECLARE
  new_org_id uuid;
BEGIN
  -- Create organization
  INSERT INTO organizations (id, name)
  VALUES (gen_random_uuid(), COALESCE(NEW.raw_user_meta_data->>'business_name', NEW.email))
  RETURNING id INTO new_org_id;

  -- Create membership
  INSERT INTO memberships (user_id, org_id, role)
  VALUES (NEW.id, new_org_id, 'owner');

  -- Create default settings
  INSERT INTO settings (org_id, bcv_rate)
  VALUES (new_org_id, 0);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

---

### 6.2 Crear Deuda (Admin)
**Actor:** Admin → BFF → Supabase  
**Secuencia:**
1. UI envía `CreateDebtRequest` al BFF.
2. Handler valida DTO (Zod).
3. Use Case `CreateDebt`:
    - obtiene `settings.bcv_rate` si no viene tasa explícita
    - calcula montos duales (usd/bs) según moneda base
    - persiste `debt` con `exchange_rate` “al momento”
4. Repo Supabase inserta en `debts`.
5. BFF responde `DebtDTO`.

**Notas de consistencia:**
- `exchange_rate` de la deuda NO cambia retroactivamente.
- Para mostrar equivalencias “al día”, se usa `settings.bcv_rate` en consultas/vistas.

---

### 6.3 Visualización de Deuda en Portal Público (lectura)
**Actor:** Deudor (sin login)  
**Secuencia:**
1. Cliente abre `/pay/[debt_id]`.
2. UI llama `GET` (o `POST` de lectura si se prefiere) a `/api/public/debts/:id`.
3. BFF:
    - valida `debt_id`
    - consulta deuda + customer mínimo + payments (si aplica)
    - consulta `settings.bcv_rate`
    - calcula saldos “al día” (equivalencias)
4. Responde un DTO público (minimizado).

**Principio:** exponer **lo mínimo necesario** (sin PII extra).

---

### 6.4 Subir Recibo (Portal Público)
**Actor:** Deudor → BFF → Supabase Storage  
**Secuencia:**
1. UI envía `multipart/form-data` a `/api/public/uploads/receipt`.
2. BFF:
    - valida tipo/tamaño
    - guarda en Storage (bucket privado recomendado)
    - retorna `receipt_url` (idealmente signed url o path + endpoint para firmar)
3. UI guarda `receipt_url` para reportar pago.

---

### 6.5 Reportar Pago (Portal Público)
**Actor:** Deudor → BFF → DB  
**Secuencia:**
1. UI envía `ReportPaymentRequest` a `/api/public/debts/:debtId/payments`.
2. BFF:
    - valida DTO (monto, moneda, método, y `reference` o `receipt_url`)
    - verifica que exista `debtId`
3. Use Case `ReportPayment`:
    - crea registro en `payments` con `status = pending_verification`
4. Repo Supabase inserta en `payments`.
5. Respuesta: `PaymentDTO`.

---

### 6.6 Confirmar Pago (Admin)
**Actor:** Admin → BFF → DB  
**Secuencia:**
1. Admin confirma desde dashboard: `/api/payments/:id/confirm`.
2. BFF valida sesión + permisos.
3. Use Case `ConfirmPayment`:
    - obtiene `payment` y `debt`
    - aplica overrides si vienen (monto/moneda/status)
    - marca `payment.status = confirmed`
    - recalcula estado de deuda según sumatoria confirmada y tolerancia:
        - `paid` / `partial` / `pending`
4. Repo actualiza `payments` y `debts` (ideal: transacción).
5. Respuesta incluye `payment` y `debt` actualizados.

---

### 6.7 Generar Recordatorio WhatsApp (Admin)
**Actor:** Admin → BFF  
**Secuencia:**
1. Admin solicita enviar recordatorio.
2. Use Case `BuildWhatsappReminderLink`:
    - obtiene deuda + customer
    - obtiene `settings.bcv_rate`
    - compone mensaje y `wa.me` URL
3. Respuesta: `wa_url` + `message`.

> Este flujo no requiere escribir en DB, salvo que se quiera auditar envíos.

---

### 6.8 Importación Masiva (Admin)
**Actor:** Admin → BFF → DB  
**Secuencia:**
1. Admin sube CSV/XLSX a `/api/import/...`.
2. BFF:
    - valida archivo y estructura mínima
    - parsea filas (streaming si es grande)
3. Use Case `ImportCustomersAndDebts`:
    - normaliza phone E.164
    - upsert customers
    - crea debts asociados (con exchange_rate definido)
4. Repo ejecuta lotes (batch) y retorna métricas y fallos por fila.

**Control:** limitar tamaño de archivo y paginar/segmentar importaciones.

---

## 7. Cálculo de saldos y tasas (estrategia)
- `Debt.exchange_rate`: tasa usada para persistir montos iniciales.
- `Settings.bcv_rate`: tasa vigente para mostrar equivalencias “al día”.
- Para KPIs y vistas:
    - convertir a USD con `settings.bcv_rate` (si el KPI lo define así)
    - o usar montos base persistidos según necesidad contable

---

## 8. Observabilidad y errores (arquitectura operativa)
- **Logging server-side** en handlers (request-id, user-id, endpoint, latencia).
- **Errores normalizados**:
    - `VALIDATION_ERROR`, `UNAUTHORIZED`, `NOT_FOUND`, `CONFLICT`, `INTERNAL`
- Métricas recomendadas:
    - tasa de confirmación/rechazo de pagos
    - latencia de endpoints clave
    - ratio de fallos de subida a Storage

---

## 9. Deployment & Runtime
- **Vercel** ejecuta Next.js (Node runtime para handlers que necesiten librerías/streaming).
- **Supabase** como servicio externo (DB/Auth/Storage).
- Variables de entorno separadas por entorno:
    - dev/stage/prod
- Estrategia de caché:
    - TanStack Query (cliente)
    - server caching selectivo (solo lecturas públicas o dashboards si aplica) sin comprometer consistencia

---

## 10. Evolución futura (sin romper el núcleo)
Gracias a puertos/adaptadores, se puede:
- añadir cola/jobs (recordatorios automáticos) implementando `MessageSchedulerPort`
- integrar proveedor WhatsApp Business API real (adapter)
- reemplazar Supabase Storage por S3 sin tocar Domain/Application
- añadir org switcher UI (multi-org per user)
- implementar team invites / management
- añadir billing / plans per org

---

## 11. Tenant Isolation Verification

### Checklist
Before deploying, verify tenant isolation:

- [ ] Create two test organizations (Org A, Org B)
- [ ] Create customers in both orgs
- [ ] Verify Org A user cannot see Org B customers via API
- [ ] Verify Org A user cannot see Org B customers via direct DB query (RLS)
- [ ] Verify public endpoints only expose minimal data
- [ ] Verify receipts in storage are org-scoped or use signed URLs

### Test Queries
```sql
-- As Org A user, this should return 0 rows for Org B data
SELECT * FROM customers WHERE org_id = 'org-b-id';

-- This should fail or return empty (RLS blocks)
SELECT * FROM customers; -- without org_id filter
```

### Integration Test Example
```typescript
describe('Tenant Isolation', () => {
  it('should not allow cross-tenant access', async () => {
    // Create user in Org A
    const userA = await createTestUser({ orgName: 'Org A' });

    // Create customer in Org B
    const orgB = await createTestOrg('Org B');
    const customerB = await createCustomer(orgB.id, { name: 'Customer B' });

    // Try to access customer B as user A
    const response = await api
      .asUser(userA)
      .get(`/api/customers/${customerB.id}`);

    expect(response.status).toBe(404); // or 403
  });
});
```
