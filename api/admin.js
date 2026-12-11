import crypto from "node:crypto";
import { firebaseAdmin, json, safeText, adminSession, issueAdminCookie } from "./_lib.js";
function timingSafeString(a,b){const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
export default async function handler(req,res){
  if(req.method==="POST" && req.body?.action==="login"){
    const ip=req.headers["x-forwarded-for"]||"unknown"; const now=Date.now(); globalThis.__adminAttempts ||= {}; const a=globalThis.__adminAttempts[ip]||{n:0,t:now}; if(now-a.t<60000&&a.n>=5)return json(res,429,{error:"Terlalu banyak percobaan. Coba lagi nanti."});
    if(!process.env.ADMIN_PASSWORD||!process.env.ADMIN_SESSION_SECRET)return json(res,503,{error:"Admin belum dikonfigurasi."});
    if(!timingSafeString(req.body.password,process.env.ADMIN_PASSWORD)){globalThis.__adminAttempts[ip]={n:a.n+1,t:a.t};return json(res,401,{error:"Kredensial tidak valid."});}
    globalThis.__adminAttempts[ip]={n:0,t:now}; issueAdminCookie(res); return json(res,200,{ok:true});
  }
  if(req.method==="POST"&&req.body?.action==="logout"){res.setHeader("Set-Cookie","ga_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0");return json(res,200,{ok:true});}
  if(!adminSession(req))return json(res,401,{error:"Admin session required"});
  if(req.method!=="POST")return json(res,405,{error:"Method not allowed"});
  try{
    const db=firebaseAdmin().database(); const {action,key,value}=req.body||{};
    const allowed={model:"models",announcement:"announcements",album:"albums",settings:"settings"};
    if(action==="set"&&allowed[key]){await db.ref(`${allowed[key]}/${safeText(value?.id,80)}`).set(value?.data||{});return json(res,200,{ok:true});}
    if(action==="delete"&&allowed[key]){await db.ref(`${allowed[key]}/${safeText(value?.id,80)}`).remove();return json(res,200,{ok:true});}
    if(action==="get"&&["announcement","settings"].includes(key)){const snap=await db.ref(allowed[key]).get();return json(res,200,{data:snap.val()||{}});}
    if(action==="stats"){const [users,convos,activity]=await Promise.all([db.ref("users").get(),db.ref("conversations").get(),db.ref("activity").get()]);return json(res,200,{users:users.numChildren(),conversations:convos.numChildren(),activity:activity.numChildren()});}
    return json(res,400,{error:"Unsupported action"});
  }catch(e){return json(res,500,{error:"Admin operation failed"});}
}
