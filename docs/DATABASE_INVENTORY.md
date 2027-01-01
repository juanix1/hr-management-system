# Development database inventory

**Environment:** Neon development branch `hr-management-system-dev`  
**Database:** `neondb`  
**Status:** Existing schema inspected; no schema changes made during this inventory.

## Existing application tables

- `attendance_records`
- `audit_events`
- `candidates`
- `departments`
- `employees`
- `leave_requests`
- `leave_types`
- `memberships`
- `organisations`

## Membership roles observed

`owner`, `hr_admin`, `manager`, `employee`, `recruiter`.

## Verified employee model details

- Employees are organisation-scoped with a unique employee number per organisation.
- Records include optional Auth user ID, department, manager employee, name, work email, employment status, start date, and creation timestamp.
- Observed employment statuses: `active`, `probation`, `on_leave`, `terminated`.

## Baseline notes

- Attendance validation, leave approval, recruitment stages, employee self-service permissions, and privacy boundaries still require implementation and testing.
- Managed Auth tables live in `neon_auth`; do not manually alter them.
- This is an observed baseline, not a migration. Make future changes additive and versioned.
