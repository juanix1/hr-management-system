-- Initial domain schema. Applied only to the isolated development branch.
CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  slug text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE organization_members (
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner','admin','manager','staff','viewer')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('invited','active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id,user_id)
);
CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  actor_user_id text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_org_created_idx ON audit_events(organization_id,created_at DESC);

CREATE TABLE departments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), name text NOT NULL, manager_employee_id uuid);
CREATE TABLE positions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), title text NOT NULL, department_id uuid REFERENCES departments(id));
CREATE TABLE employees (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), employee_number text NOT NULL, user_id text, first_name text NOT NULL, last_name text NOT NULL, work_email text, phone text, department_id uuid REFERENCES departments(id), position_id uuid REFERENCES positions(id), employment_status text NOT NULL DEFAULT 'active' CHECK(employment_status IN ('active','probation','on_leave','terminated')), start_date date NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organization_id,employee_number));
ALTER TABLE departments ADD CONSTRAINT departments_manager_employee_fk FOREIGN KEY(manager_employee_id) REFERENCES employees(id);
CREATE TABLE employment_contracts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES employees(id), contract_type text NOT NULL, starts_on date NOT NULL, ends_on date, salary_amount numeric(14,2), salary_currency char(3) NOT NULL DEFAULT 'KES', status text NOT NULL DEFAULT 'active' CHECK(status IN ('draft','active','ended')));
CREATE TABLE leave_policies (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), name text NOT NULL, days_per_year numeric(6,2) NOT NULL CHECK(days_per_year>=0));
CREATE TABLE leave_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES employees(id), policy_id uuid NOT NULL REFERENCES leave_policies(id), starts_on date NOT NULL, ends_on date NOT NULL, reason text, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','cancelled')), reviewed_by text, CHECK(ends_on>=starts_on));
CREATE TABLE attendance_records (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES employees(id), clock_in timestamptz NOT NULL, clock_out timestamptz, source text NOT NULL DEFAULT 'manual', CHECK(clock_out IS NULL OR clock_out>=clock_in));
