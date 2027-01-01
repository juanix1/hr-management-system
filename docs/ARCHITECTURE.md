# HR Management — Technical Architecture

## Architecture decision
Standalone React + TypeScript application with Supabase Auth/PostgreSQL and private Storage for employee documents. Use dedicated database and deployment.

## Application modules
Organisation structure; employee directory; role-based employee records; leave; attendance; recruitment; onboarding; reports; audit.

## Core data domains
Organisations, memberships/roles, departments, job_titles, employees, employee_documents, leave_types, leave_balances, leave_requests, attendance_records, attendance_corrections, candidates, job_openings, applications, onboarding_templates, onboarding_tasks, and audit_events.

## Key rules
- Separate general employee directory access from sensitive HR-document and compensation access.
- Enforce tenant and role access with RLS and server-side validation.
- Record leave balance changes as traceable transactions rather than silent overwrites.
- Attendance corrections require reason, approver, and audit event.
- Candidate and employee personal data needs defined retention, export, and deletion processes.
- Keep payroll out of the first release until local statutory requirements and integration needs are confirmed.

## Integrations
Email notifications first; attendance devices and payroll systems later through adapters.

## Quality gates
Test least-privilege access, leave accrual and approval rules, attendance corrections, document access, retention, and audit completeness.
