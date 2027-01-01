# Peoplewell — HR Management System

A multi-tenant human-resources workspace for employee records, leave requests, leave review and employee self-service attendance.

## Current capabilities
- Neon Auth sign-in and server-side JWT verification.
- Tenant-scoped employee and leave records.
- Employee creation for authorised HR roles.
- Employee self-service leave requests limited to the employee's own linked profile.
- Leave requests with date-range validation.
- Duplicate/overlapping pending or approved leave requests are rejected.
- HR owners/administrators can approve or reject pending requests.
- Approval checks for conflicts with other approved leave periods.
- Reviewer identity and decision time are recorded.
- Employee self-service clock-in and clock-out.
- Attendance work dates use the Africa/Nairobi calendar date.
- Attendance is limited to one open record per employee per work date.

## Typical workflow
1. HR creates and maintains employee records.
2. An employee with a linked authentication profile submits a leave request.
3. The API checks for overlapping requests and stores it as pending.
4. An authorised HR user reviews and approves or rejects it.
5. An eligible employee clocks in and out through the attendance controls.

## Roles and security
Current roles include owner, HR administrator and employee-level self-service access. Employees can view their own employee record and submit leave/attendance for themselves; HR roles can manage the wider employee list. Protected APIs verify Neon Auth JWTs and scope data to the organisation. Multiple organisation memberships fail closed pending an explicit selector.

## Technology
React, TypeScript, Vite, serverless TypeScript API routes, Neon Postgres and Neon Auth. Attendance work-date logic uses the Africa/Nairobi timezone while retaining timestamp values.

## Local development
Requirements: Node.js 22+ and npm.

```bash
git clone https://github.com/juanix1/hr-management-system.git
cd hr-management-system
npm install
npm run dev
npm run build
```

## Environment variables
- `VITE_NEON_AUTH_URL` — browser-facing Neon Auth endpoint.
- `DATABASE_URL` — server-only Neon Postgres connection string.
- `NEON_AUTH_JWKS_URL` — token verification JWKS URL.
- `NEON_AUTH_ISSUER` — expected JWT issuer.

Use this project's dedicated Neon development branch. Keep database credentials server-side.

## API overview
- `POST /api/create-record` — create supported employee records.
- `POST /api/create-leave-request` — submit a leave request.
- `POST /api/review-leave-request` — approve/reject a pending request.
- `POST /api/record-attendance` — clock in or clock out for the linked employee.

Protected routes require a valid bearer token and enforce employee, role and organisation checks.

## Verification and limitations
The development branch passed production build checks and selected SQL planning checks. These checks do not constitute authenticated HR workflow testing or legal/payroll compliance certification. Leave balances are not yet calculated automatically; attendance shift and lateness policies are incomplete.

## Planned work
Leave entitlements and balance accrual/deduction; holiday calendars and manager approval policies; shift schedules, overtime, late/early rules and attendance corrections; recruitment pipeline; payroll/benefits integrations; HR reports; explicit organisation selector; automated security and end-to-end tests.

## Project status
Active development on `development`; deployment is pending.

## Workspace selection and automated checks

After sign-in, the application loads the user's workspace memberships and displays a workspace selector with each workspace name and role. Protected interface requests send the active workspace in the `x-workspace-id` header. Protected API handlers verify the bearer token, require exactly one membership matching the selected workspace, and use the verified membership scope for tenant-owned data operations. Missing or non-member workspace selections fail closed.

GitHub Actions runs on pushes to `development` and pull requests targeting `development`. It runs the workspace security regression checks, the TypeScript/Vite production build, and a local built-application HTTP smoke test. These automated checks do not replace authenticated end-to-end tests against a live Neon database.
