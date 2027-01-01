import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";

const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
const issuer = process.env.NEON_AUTH_ISSUER;
const databaseUrl = process.env.DATABASE_URL;
const jwks = jwksUrl ? createRemoteJWKSet(new URL(jwksUrl)) : null;

export default async function handler(request: any, response: any) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed." });
  }
  const authorization = request.headers.authorization;
  const token = typeof authorization === "string" && authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return response.status(401).json({ error: "Authentication required." });
  if (!jwks || !issuer || !databaseUrl) return response.status(503).json({ error: "Overview is not configured." });
  let userId: string;
  try {
    const verified = await jwtVerify(token, jwks, { issuer });
    if (typeof verified.payload.sub !== "string" || !verified.payload.sub) return response.status(401).json({ error: "Invalid session identity." });
    userId = verified.payload.sub;
  } catch {
    return response.status(401).json({ error: "Session is invalid or expired." });
  }
  const selectedWorkspaceId = typeof request.headers["x-workspace-id"] === "string" ? request.headers["x-workspace-id"] : "";
  if (!selectedWorkspaceId) return response.status(400).json({ error: "Select an active workspace." });
  try {
    const sql = neon(databaseUrl);
    const memberships = await sql`SELECT organisation_id AS scope_id, role FROM public.memberships WHERE auth_user_id = ${userId} AND organisation_id = ${selectedWorkspaceId} LIMIT 2`;
    if (memberships.length !== 1) return response.status(403).json({ error: "The selected workspace is not available to this account." });
    const scopeId = memberships[0].scope_id;
    const canViewAllEmployees = ["owner", "hr_admin"].includes(memberships[0].role);
    const [employees, leave, recent] = await Promise.all([
      sql`SELECT COUNT(*) FILTER (WHERE employment_status IN ('active','probation','on_leave'))::int AS current, COUNT(*)::int AS total FROM public.employees WHERE organisation_id = ${scopeId}`,
      sql`SELECT COUNT(*) FILTER (WHERE l.status = 'pending')::int AS pending FROM public.leave_requests l JOIN public.employees e ON e.id = l.employee_id WHERE e.organisation_id = ${scopeId}`,
      sql`SELECT employee_number, first_name, last_name, employment_status, start_date FROM public.employees WHERE organisation_id = ${scopeId} AND (${canViewAllEmployees} = true OR auth_user_id = ${userId}) ORDER BY created_at DESC LIMIT 6`
    ]);
        const pendingLeaveRequests = canViewAllEmployees ? await sql`SELECT lr.id, e.employee_number, e.first_name || ' ' || e.last_name AS employee_name, lt.name AS leave_type, lr.starts_on::text, lr.ends_on::text, lr.reason FROM public.leave_requests lr JOIN public.employees e ON e.id = lr.employee_id JOIN public.leave_types lt ON lt.id = lr.leave_type_id WHERE e.organisation_id = ${scopeId} AND lr.status = 'pending' ORDER BY lr.starts_on LIMIT 100` : [];
    const options = await Promise.all([
      sql`SELECT id, employee_number, first_name, last_name FROM public.employees WHERE organisation_id = ${scopeId} AND employment_status IN ('active','probation') AND (${canViewAllEmployees} = true OR auth_user_id = ${userId}) ORDER BY first_name, last_name LIMIT 300`,
      sql`SELECT id, name FROM public.leave_types WHERE organisation_id = ${scopeId} ORDER BY name LIMIT 100`
    ]);
    return response.status(200).json({ metrics: [["Current employees", String(employees[0].current), employees[0].total+" employee records"], ["Leave requests", String(leave[0].pending), "Pending approval"], ["Employee records", String(employees[0].total), "Across all departments"]], records: recent.map((r:any)=>[r.employee_number, r.first_name+" "+r.last_name, new Date(r.start_date).toLocaleDateString("en-KE"), r.employment_status]) , employees: options[0], leaveTypes: options[1], pendingLeaveRequests});
  } catch {
    return response.status(503).json({ error: "Workspace overview could not be loaded." });
  }
}
