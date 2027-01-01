import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";

const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
const issuer = process.env.NEON_AUTH_ISSUER;
const databaseUrl = process.env.DATABASE_URL;
const jwks = jwksUrl ? createRemoteJWKSet(new URL(jwksUrl)) : null;
const clean = (value: unknown, min: number, max: number) => typeof value === "string" && value.trim().length >= min && value.trim().length <= max ? value.trim() : null;
const optional = (value: unknown, max: number) => value == null || value === "" ? null : clean(value, 1, max);
const money = (value: unknown): string | null => {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 999999999999 ? n.toFixed(2) : null;
};

export default async function handler(request: any, response: any) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed." });
  }
  const authorization = request.headers.authorization;
  const token = typeof authorization === "string" && authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return response.status(401).json({ error: "Authentication required." });
  if (!jwks || !issuer || !databaseUrl) return response.status(503).json({ error: "Record creation is not configured." });
  let userId: string;
  try {
    const verified = await jwtVerify(token, jwks, { issuer });
    if (typeof verified.payload.sub !== "string" || !verified.payload.sub) return response.status(401).json({ error: "Invalid session identity." });
    userId = verified.payload.sub;
  } catch {
    return response.status(401).json({ error: "Session is invalid or expired." });
  }
  const body = request.body && typeof request.body === "object" ? request.body : {};
  const selectedWorkspaceId = typeof request.headers["x-workspace-id"] === "string" ? request.headers["x-workspace-id"] : "";
  if (!selectedWorkspaceId) return response.status(400).json({ error: "Select an active workspace." });
  try {
    const sql = neon(databaseUrl);
    const memberships = await sql`SELECT organisation_id AS scope_id, role FROM public.memberships WHERE auth_user_id = ${userId} AND organisation_id = ${selectedWorkspaceId} ORDER BY id LIMIT 2`;
    if (memberships.length !== 1) return response.status(403).json({ error: "The selected workspace is not available to this account." });
    const scopeId = memberships[0].scope_id;
    const role = memberships[0].role;
    if (!["owner","hr_admin"].includes(role)) return response.status(403).json({ error: "Your workspace role cannot create this record." });
    const number = clean(body.employee_number, 2, 40);
    const first = clean(body.first_name, 1, 100);
    const last = clean(body.last_name, 1, 100);
    const email = optional(body.work_email, 254);
    const start = clean(body.start_date, 10, 10);
    const status = body.employment_status === "probation" ? "probation" : "active";
    if (!number || !first || !last || !start || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return response.status(400).json({ error: "Enter employee number, first and last name, and a valid start date." });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return response.status(400).json({ error: "Enter a valid work email address." });
    const rows = await sql`INSERT INTO public.employees (organisation_id, employee_number, first_name, last_name, work_email, employment_status, start_date) VALUES (${scopeId}, ${number}, ${first}, ${last}, ${email}, ${status}, ${start}) RETURNING id, employee_number, first_name, last_name`;
    return response.status(201).json({ record: rows[0] });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && (error as any).code === "23505") return response.status(409).json({ error: "A record with that code or reference already exists." });
    return response.status(503).json({ error: "The record could not be created. Please check the details and try again." });
  }
}
