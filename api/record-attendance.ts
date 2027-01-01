import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";
const jwksUrl=process.env.NEON_AUTH_JWKS_URL,issuer=process.env.NEON_AUTH_ISSUER,databaseUrl=process.env.DATABASE_URL;
const jwks=jwksUrl?createRemoteJWKSet(new URL(jwksUrl)):null;
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Method not allowed."});}
 const h=req.headers.authorization,token=typeof h==="string"&&h.startsWith("Bearer ")?h.slice(7):"";
 if(!token)return res.status(401).json({error:"Authentication required."});
 if(!jwks||!issuer||!databaseUrl)return res.status(503).json({error:"Service is not configured."});
 let userId:string;try{const v=await jwtVerify(token,jwks,{issuer});if(typeof v.payload.sub!=="string"||!v.payload.sub)throw 0;userId=v.payload.sub;}catch{return res.status(401).json({error:"Session is invalid or expired."});}
 const action=req.body?.action;
 if(action!=="clock_in"&&action!=="clock_out")return res.status(400).json({error:"Choose clock in or clock out."});
 try{
  const selectedWorkspaceId=typeof request.headers["x-workspace-id"]==="string"?request.headers["x-workspace-id"]:"";if(!selectedWorkspaceId)return res.status(400).json({error:"Select an active workspace."});
  const sql=neon(databaseUrl),m=await sql`SELECT organisation_id,role FROM public.memberships WHERE auth_user_id=${userId} AND organisation_id=${selectedWorkspaceId} LIMIT 2`;
  if(m.length!==1)return res.status(m.length?409:403).json({error:m.length?"Select an organisation before recording attendance.":"Organisation membership required."});
  const employee=await sql`SELECT id FROM public.employees WHERE organisation_id=${m[0].organisation_id} AND auth_user_id=${userId} AND employment_status IN ('active','probation') LIMIT 2`;
  if(employee.length!==1)return res.status(employee.length?409:403).json({error:employee.length?"More than one employee profile is linked to this account. Contact HR.":"No active employee profile is linked to your account."});
  const rows=action==="clock_in"
   ? await sql`INSERT INTO public.attendance_records(employee_id,work_date,clock_in,source) VALUES (${employee[0].id},(now() AT TIME ZONE 'Africa/Nairobi')::date,now(),'self_service') ON CONFLICT(employee_id,work_date) DO UPDATE SET clock_in=CASE WHEN attendance_records.clock_in IS NULL THEN EXCLUDED.clock_in ELSE attendance_records.clock_in END WHERE attendance_records.clock_in IS NULL AND attendance_records.clock_out IS NULL RETURNING id,work_date,clock_in,clock_out`
   : await sql`UPDATE public.attendance_records SET clock_out=now() WHERE employee_id=${employee[0].id} AND work_date=(now() AT TIME ZONE 'Africa/Nairobi')::date AND clock_in IS NOT NULL AND clock_out IS NULL RETURNING id,work_date,clock_in,clock_out`;
  if(!rows.length)return res.status(409).json({error:action==="clock_in"?"You have already clocked in today or your attendance record is closed.":"You must clock in today before clocking out, and can only clock out once."});
  return res.status(200).json({attendance:rows[0]});
 }catch{return res.status(503).json({error:"Attendance could not be recorded. Please try again."});}
}