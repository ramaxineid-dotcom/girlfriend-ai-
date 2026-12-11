import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, get, set, update, remove, push, query, orderByChild, limitToLast } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const app = initializeApp(window.APP_CONFIG.firebase);
export const auth = getAuth(app);
export const db = getDatabase(app);
export const fb = { onAuthStateChanged, ref, get, set, update, remove, push, query, orderByChild, limitToLast };
export function requireUser(callback) {
  return onAuthStateChanged(auth, user => {
    if (!user && !["profile"].includes(location.pathname.split("/").pop().replace(".html", ""))) location.href = "/profile";
    callback(user);
  });
}
