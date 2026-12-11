import crypto from "node:crypto";
import admin from "firebase-admin";

export function firebaseAdmin() {
  if (!admin.apps.length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error("Server Firebase credentials are not configured.");
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)), databaseURL: "https://girlfriend-ai-chat-default-rtdb.asia-southeast1.firebasedatabase.app" });
  }
  return admin;
}
export async function verifyUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw Object.assign(new Error("Authentication required"), { status: 401 });
  return firebaseAdmin().auth().verifyIdToken(token);
}
export function json(res, status, data) { res.status(status).setHeader("Content-Type", "application/json; charset=utf-8").json(data); }
export function safeText(v, max=4000) { return typeof v === "string" ? v.trim().slice(0,max) : ""; }
export function adminSession(req) {
  const cookie = req.headers.cookie || "";
  const token = cookie.split(";").map(x=>x.trim()).find(x=>x.startsWith("ga_admin="))?.slice(9);
  if (!token || !process.env.ADMIN_SESSION_SECRET) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET).update(exp).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}
export function issueAdminCookie(res) {
  const exp = String(Date.now() + 1000*60*60*8);
  const sig = crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET).update(exp).digest("hex");
  res.setHeader("Set-Cookie", `ga_admin=${exp}.${sig}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`);
}
