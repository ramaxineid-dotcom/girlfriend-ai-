import { firebaseAdmin, verifyUser, json, safeText } from "./_lib.js";
export const config = { api: { bodyParser: { sizeLimit: "2mb" } } };
export default async function handler(req,res) {
  if (req.method !== "POST") return json(res,405,{error:"Method not allowed"});
  try {
    const user = await verifyUser(req);
    const { model, messages, conversationId } = req.body || {};
    if (typeof model!=="string" || !/^[a-z0-9_-]{2,40}$/.test(model) || !Array.isArray(messages) || messages.length < 1 || messages.length > 30) return json(res,400,{error:"Invalid request"});
    const clean = messages.slice(-20).map(m=>({role:["user","assistant"].includes(m.role)?m.role:"user",content:safeText(m.content,6000)}));
    if (!clean.every(m=>m.content)) return json(res,400,{error:"Empty message"});
    const db = firebaseAdmin().database();
    const pub = (await db.ref(`settings/models/${model}`).get()).val();
    if ((!pub && !["hinata","makima"].includes(model)) || pub?.deleted) return json(res,404,{error:"Model tidak ditemukan."});
    if (pub && pub.online === false) return json(res,503,{error:"Model sedang offline."});
    const modelSnap = await db.ref(`models/${model}`).get();
    const cfg = modelSnap.val() || {};
    const providerModel = process.env["MODEL_" + model.toUpperCase().replace(/-/g,"_")] || process.env.MODEL_DEFAULT || process.env.MODEL_HINATA;
    if (!process.env.AI_API_KEY || !process.env.AI_BASE_URL || !providerModel) return json(res,503,{error:"AI provider belum dikonfigurasi oleh administrator."});
    const system = ["You are a friendly, supportive AI companion. Keep interactions age-appropriate, respectful, non-sexual, and non-romantic. Never encourage emotional dependency. Do not claim to be human.", pub?.name ? `Your character name is ${safeText(pub.name,80)}.` : "", safeText(cfg.backgroundPrompt,3000), safeText(cfg.personalityPrompt,3000)].filter(Boolean).join("\n\n");
    const upstream = await fetch(`${process.env.AI_BASE_URL.replace(/\/$/,"")}/chat/completions`, { method:"POST", headers:{"Authorization":`Bearer ${process.env.AI_API_KEY}`,"Content-Type":"application/json"}, body:JSON.stringify({model:providerModel,stream:true,messages:[{role:"system",content:system},...clean]}) });
    if (!upstream.ok) return json(res,502,{error:"AI provider tidak dapat memproses permintaan."});
    res.status(200); res.setHeader("Content-Type","text/event-stream; charset=utf-8"); res.setHeader("Cache-Control","no-cache, no-transform"); res.setHeader("Connection","keep-alive");
    const reader=upstream.body.getReader();
    try { while(true) { const {done,value}=await reader.read(); if(done) break; res.write(Buffer.from(value)); } } finally { res.end(); }
    if (conversationId) await db.ref(`activity/${user.uid}`).push({model,conversationId,at:Date.now()});
  } catch(e) { if (!res.headersSent) json(res,e.status||500,{error:e.status?e.message:"Server error"}); else res.end(); }
}
