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
 const id=typeof req.body?.leave_request_id==="string"?req.body.leave_request_id:"",decision=req.body?.decision;
 if(!/^[0-9a-f-]{36}$/i.test(id)||!["approved","rejected"].includes(decision))return res.status(400).json({error:"Choose a valid request and approve or reject it."});
 try{
  const selectedWorkspaceId=typeof request.headers["x-workspace-id"]==="string"?request.headers["x-workspace-id"]:"";if(!selectedWorkspaceId)return res.status(400).json({error:"Select an active workspace."});
  const sql=neon(databaseUrl),m=await sql`SELECT organisation_id,role FROM public.memberships WHERE auth_user_id=${userId} AND organisation_id=${selectedWorkspaceId} LIMIT 2`;
  if(m.length!==1)return res.status(m.length?409:403).json({error:m.length?"Select an organisation before reviewing leave.":"Organisation membership required."});
  if(!["owner","hr_admin"].includes(m[0].role))return res.status(403).json({error:"Only an owner or HR administrator can review leave requests."});
  const rows=await sql`WITH target AS (SELECT lr.id,lr.employee_id,lr.starts_on,lr.ends_on FROM public.leave_requests lr JOIN public.employees e ON e.id=lr.employee_id WHERE lr.id=${id} AND e.organisation_id=${m[0].organisation_id} AND lr.status='pending' FOR UPDATE OF lr,e), changed AS (UPDATE public.leave_requests lr SET status=${decision},reviewed_by=${userId},reviewed_at=now() FROM target t WHERE lr.id=t.id AND (${decision}='rejected' OR NOT EXISTS(SELECT 1 FROM public.leave_requests other WHERE other.employee_id=t.employee_id AND other.id<>t.id AND other.status='approved' AND other.starts_on<=t.ends_on AND other.ends_on>=t.starts_on)) RETURNING lr.id,lr.starts_on,lr.ends_on,lr.status,lr.reviewed_at) SELECT * FROM changed`;
  if(!rows.length){const found=await sql`SELECT lr.status FROM public.leave_requests lr JOIN public.employees e ON e.id=lr.employee_id WHERE lr.id=${id} AND e.organisation_id=${m[0].organisation_id}`;if(!found.length)return res.status(404).json({error:"Leave request not found in this organisation."});return res.status(409).json({error:"This leave request has already been reviewed or cancelled."});}
  return res.status(200).json({leaveRequest:rows[0]});
 }catch{return res.status(503).json({error:"Leave request could not be reviewed. Please try again."});}
}