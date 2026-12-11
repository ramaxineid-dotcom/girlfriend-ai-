import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, get, set, update, remove, push, query, orderByChild, limitToLast } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const app = initializeApp(window.APP_CONFIG.firebase);
export const auth = getAuth(app);
export const db = getDatabase(app);
export const fb = { onAuthStateChanged, ref, get, set, update, remove, push, query, orderByChild, limitToLast };
export function requireUser(callback, {redirect=true}={}) {
  return onAuthStateChanged(auth, user => {
    if (!user && redirect && !location.pathname.startsWith("/profile")) {
      location.href = "/profile?next=" + encodeURIComponent(location.pathname + location.search);
      return;
    }
    callback(user);
  });
}

for (const m of Object.values(window.APP_CONFIG.models)) m.online = true;
export const modelsReady = Promise.all([get(ref(db, "settings/avatars")), get(ref(db, "settings/models"))]).then(([a, m]) => {
  const M = window.APP_CONFIG.models;
  for (const [id, u] of Object.entries(a.val() || {})) if (M[id] && /^https:\/\//.test(u)) M[id].avatar = u;
  for (const [id, d] of Object.entries(m.val() || {})) {
    if (!d) continue;
    if (d.deleted) { delete M[id]; continue; }
    M[id] = { ...(M[id] || {}), ...d, id, online: d.online !== false };
  }
  document.querySelectorAll("img[data-avatar]").forEach(img => { const x = M[img.dataset.avatar]; if (x) img.src = x.avatar; });
  return M;
}).catch(() => window.APP_CONFIG.models);
export const avatarsReady = modelsReady;
export const modelList = () => Object.values(window.APP_CONFIG.models).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
export function fillModelSelect(sel) {
  const cur = sel.value; sel.innerHTML = "";
  modelList().forEach(m => { const o = document.createElement("option"); o.value = m.id; o.textContent = m.name; sel.append(o); });
  if ([...sel.options].some(o => o.value === cur)) sel.value = cur;
  sel.dispatchEvent(new Event("change"));
}
