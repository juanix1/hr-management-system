# HR Management — Technical Architecture

## Architecture decision
Standalone React + TypeScript application with Neon-hosted PostgreSQL and private object storage for employee documents. Use server-side API routes/functions for privileged operations. Deploy independently on Vercel. Neon stores structured HR data; private document storage and authentication are separate services.

## Platform boundaries
- Database: one dedicated Neon project/database for HR Management; use pooled connections for serverless workloads.
- Backend: server-side functions validate access and handle sensitive HR operations.
- Authentication: provider and session strategy remain an explicit implementation decision; use least-privilege roles and server-side authorisation.
- File storage: private object storage for employee documents; provider to be selected and validated.
- Hosting/source: dedicated Vercel project and this GitHub repository.

## Application modules
Organisation structure; employee directory; role-based employee records; leave; attendance; recruitment; onboarding; reports; audit.

## Core data domains
Organisations, memberships/roles, departments, job_titles, employees, employee_documents, leave_types, leave_balances, leave_requests, attendance_records, attendance_corrections, candidates, job_openings, applications, onboarding_templates, onboarding_tasks, and audit_events.

## Key rules
- Separate general employee directory access from sensitive HR-document and compensation access.
- Enforce tenant and role access through server-side validation and scoped database queries.
- Record leave balance changes as traceable transactions rather than silent overwrites.
- Attendance corrections require reason, approver, and audit event.
- Candidate and employee personal data needs defined retention, export, and deletion processes.
- Keep payroll out of the first release until local statutory requirements and integration needs are confirmed.
- Keep database and storage credentials server-side.

## Integrations
Email notifications first; attendance devices and payroll systems later through adapters.

## Quality gates
Test least-privilege access, leave accrual and approval rules, attendance corrections, document access, retention, and audit completeness.
