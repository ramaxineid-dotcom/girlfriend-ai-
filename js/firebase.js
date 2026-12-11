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

export const avatarsReady = get(ref(db, "settings/avatars")).then(snap => {
  const a = snap.val() || {};
  for (const [id, url] of Object.entries(a)) {
    if (typeof url === "string" && /^https:\/\//.test(url) && window.APP_CONFIG.models[id]) window.APP_CONFIG.models[id].avatar = url;
  }
  document.querySelectorAll("img[data-avatar]").forEach(img => { const m = window.APP_CONFIG.models[img.dataset.avatar]; if (m) img.src = m.avatar; });
}).catch(() => {});
