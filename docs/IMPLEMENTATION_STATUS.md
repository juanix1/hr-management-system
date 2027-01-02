# First operational implementation

Peoplewell — live dashboard reads employee and pending leave counts; authorized HR administrators can create employee records. Create endpoint: `POST /api/create-record` (employees). Roles: owner, hr_admin.

## Shared security controls

- Browser requests carry the signed-in user's Neon Auth bearer token.
- Server routes verify the token signature and issuer against the project's Neon Auth JWKS.
- The server resolves the user's membership in the product's own Neon development database.
- Queries and inserts are scoped to that membership's organisation or workspace.
- Create routes enforce product-specific membership roles and validate submitted fields.
- Database credentials remain server-side; no database secret is sent to the browser.

## Verification status

SQL query shapes and insert column sets were checked against the existing development-branch PostgreSQL schemas with non-executing EXPLAIN statements. The newest frontend and API changes still require a successful Vercel preview build and authenticated browser testing before they can be called deployed or end-to-end verified.

## Next-stage operational endpoint

`POST /api/create-leave-request` creates a pending leave request and limits employee-role users to their own employee record. Leave balances, approval/rejection and attendance workflows remain to be added.

The new endpoint is committed on the development branch. It has not yet been deployed or browser-tested; the current verification is limited to schema inspection and non-executing SQL planning checks.

## Interface connection

The dashboard now includes a leave-request form populated from active employees and configured leave types.

The form and API are committed to the development branch. The current deployment quota still prevents a fresh preview build, so this interface change has not yet been browser-tested.

## Additional safeguards

Non-HR staff see only their own employee record in the dashboard and can submit leave only for themselves. Owners and HR administrators can manage the wider employee list.

## Leave review workflow

`POST /api/review-leave-request` allows only owners and HR administrators to approve or reject a pending request belonging to their organisation. The pending request row is locked and reviewer identity/time are recorded. Leave balance deduction and overlap/entitlement policy checks are still outstanding; this endpoint does not yet calculate leave balances. Deployment and authenticated browser testing are pending. Multi-organisation accounts fail closed pending explicit organisation selection.


## Leave request safeguards

Leave creation now rejects date ranges overlapping an existing pending or approved request for the same employee. The employee row is locked during the overlap check and insert to reduce concurrent duplicate requests. Leave entitlement/balance calculations, holiday calendars and manager-specific approval policy remain outstanding; deployment and browser testing are pending.


## Leave approval conflict checks

Leave approval now locks the request and employee records and refuses approval if it would overlap another already-approved leave period for that employee. This reduces conflicting approvals; leave entitlement calculations and automated balances are still outstanding.


## Leave approval interface
- The HR overview now returns tenant-scoped pending leave requests for owners and HR administrators.
- The workspace includes approve/reject controls wired to the protected review endpoint; after a decision, the queue refreshes from the database.
- Approval conflicts with already-approved overlapping leave are rejected by the API. Multi-organisation overview access fails closed until an explicit organisation selector is implemented.


## Validation and deployment note (1 Jan 2027)
- `npm install --no-audit --no-fund` followed by `npm run build` completed successfully in an isolated Node 22 build sandbox for the current development branch.
- `npm ci` is not available until a package lockfile is committed; Vercel will need to use its detected install command or the project should add a lockfile in a later maintenance pass.
- A new preview deployment was blocked by the Vercel team quota (`api-deployments-free-per-day`, HTTP 402). The CLI is present in the build sandbox but is logged out, so no CLI deployment fallback was possible. Source remains committed on `development`; no claim is made that this latest revision is deployed.


## Build verification (1 January 2027)
- The current development-branch frontend completed its production build in an isolated Node 22 build sandbox.
- This confirms frontend compilation and bundling only; authenticated browser workflows, API runtime behaviour and provider integrations still require separate verification.
- The latest source is committed on `development`. A fresh Vercel preview deployment remains subject to the team's daily deployment quota; no new deployment is claimed here.


## Employee self-service attendance
- `POST /api/record-attendance` supports clock-in and clock-out for the signed-in employee's own active/probation employee profile.
- Clock-in is limited to one open record per employee and work date; clock-out requires an existing same-day clock-in and can only happen once.
- The API uses the existing unique employee/date constraint and records source as `self_service`. Employees must have an `auth_user_id` linked to their employee profile before self-service attendance is available.
- The UI includes Clock in and Clock out controls.
- Non-executing PostgreSQL EXPLAIN succeeded for the attendance upsert. This confirms SQL planning only, not a live attendance write or timezone policy. Shift schedules, late/early rules, corrections, manager review and attendance reports remain outstanding.
- Latest source is committed on `development`; Vercel preview deployment is blocked by the daily deployment quota, so this revision is not yet browser-verified.

- Attendance work dates now use the `Africa/Nairobi` calendar date rather than relying on the database server's timezone, while preserving timestamptz clock-in/out values.


## Latest development build verification (1 January 2027)
- The Kenya-local attendance update passed `npm install --no-audit --no-fund` and `npm run build` in a Node 22 sandbox. This confirms frontend production bundling; authenticated attendance and shift-policy tests remain outstanding.


## Organisation membership safety audit (1 January 2027)
- The operational record-creation endpoint now rejects ambiguous multi-organisation membership with HTTP 409 rather than silently choosing the first membership.
- Protected operational endpoints were reviewed for first-membership selection. The remaining `LIMIT 1` uses are limited to the workspace-creation existence guard and the `/api/me` membership-list response; neither is used to select an organisation for a business operation.
- Multi-workspace accounts now require an explicit active-workspace choice; protected requests are scoped to that selected workspace and the API verifies membership on every protected request.


## Final workspace and infrastructure verification — 2 January 2027

- Multi-workspace accounts now require an explicit active-workspace choice when more than one membership exists. The choice is persisted in browser storage, changing it updates the active selection, and protected interface requests send the selected workspace ID.
- Every protected API route is covered by the workspace-security test: bearer-token verification, selected-workspace header, membership validation, tenant-scoped lookup, and fail-closed handling unless exactly one membership matches.
- The development security/build workflow passed after the explicit selector change: security tests, production build, and runtime smoke test.
- The production Neon branch has its product migration applied and the public application tables verified. Production Neon Auth is provisioned, localhost origins are disabled, and the production Vercel origin is trusted.
- Production-only database and Neon Auth environment variables are saved in the matching Vercel project. This does not mean a new production deployment has occurred.
- Fresh Vercel deployments are currently blocked by the team's daily deployment API quota. The tested code remains on the `development` branch; production `main` has not been replaced.
