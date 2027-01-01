import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";
const jwksUrl=process.env.NEON_AUTH_JWKS_URL, issuer=process.env.NEON_AUTH_ISSUER, databaseUrl=process.env.DATABASE_URL;
const jwks=jwksUrl?createRemoteJWKSet(new URL(jwksUrl)):null;
const clean=(v:unknown,min=1,max=200)=>typeof v==="string"&&v.trim().length>=min&&v.trim().length<=max?v.trim():null;
export default async function handler(req:any,res:any){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Method not allowed."});}
 const h=req.headers.authorization, token=typeof h==="string"&&h.startsWith("Bearer ")?h.slice(7):"";
 if(!token)return res.status(401).json({error:"Authentication required."});
 if(!jwks||!issuer||!databaseUrl)return res.status(503).json({error:"Service is not configured."});
 let userId:string;
 try{const v=await jwtVerify(token,jwks,{issuer});if(typeof v.payload.sub!=="string"||!v.payload.sub)throw new Error();userId=v.payload.sub;}catch{return res.status(401).json({error:"Session is invalid or expired."});}
 const body=req.body&&typeof req.body==="object"?req.body:{};
 try{
  const sql=neon(databaseUrl);
  const memberships=await sql`SELECT organisation_id AS scope_id, role FROM public.memberships WHERE auth_user_id=${userId} ORDER BY id LIMIT 1`;
  if(!memberships.length)return res.status(403).json({error:"Workspace membership required."});
  if(!["owner","hr_admin","manager","employee"].includes(memberships[0].role))return res.status(403).json({error:"Your workspace role cannot perform this operation."});
  const scopeId=memberships[0].scope_id;
  
  const employeeId=clean(body.employee_id,36,36),leaveTypeId=clean(body.leave_type_id,36,36),start=clean(body.starts_on,10,10),end=clean(body.ends_on,10,10),reason=body.reason?clean(body.reason,1,500):null;
  if(!employeeId||!leaveTypeId||!start||!end||!/^\\d{4}-\\d{2}-\\d{2}$/.test(start)||!/^\\d{4}-\\d{2}-\\d{2}$/.test(end)||end<start)return res.status(400).json({error:"Choose an employee and leave type and enter a valid date range."});
  const refs=await sql`SELECT (SELECT COUNT(*) FROM public.employees WHERE id=${employeeId} AND organisation_id=${scopeId} AND employment_status IN ('active','probation')) AS employee_ok,(SELECT COUNT(*) FROM public.leave_types WHERE id=${leaveTypeId} AND organisation_id=${scopeId}) AS type_ok`;
  if(!Number(refs[0].employee_ok)||!Number(refs[0].type_ok))return res.status(400).json({error:"Choose an active employee and leave type in this workspace."});
  if(!["owner","hr_admin"].includes(memberships[0].role)){const self=await sql`SELECT id FROM public.employees WHERE id=${employeeId} AND auth_user_id=${userId} AND organisation_id=${scopeId}`;if(!self.length)return res.status(403).json({error:"Employees may only request leave for their own employee record."});}
  const rows=await sql`INSERT INTO public.leave_requests(employee_id,leave_type_id,starts_on,ends_on,reason,status) VALUES(${employeeId},${leaveTypeId},${start},${end},${reason},'pending') RETURNING id,starts_on,ends_on,status`;
  return res.status(201).json({leaveRequest:rows[0]});
 }catch(error){
  if(error&&typeof error==="object"&&"code" in error&&(error as any).code==="23505")return res.status(409).json({error:"A duplicate or conflicting record already exists."});
  return res.status(503).json({error:"The operation could not be completed. Please check the details and try again."});
 }
}
