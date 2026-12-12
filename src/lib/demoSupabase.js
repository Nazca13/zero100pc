// Offline stand-in that mimics the slice of the @supabase/supabase-js auth API this app uses.
// Accounts live in the POS demo store (managed by Owner > Akun), sessions in localStorage.
import { SEED_USERS } from "@/data/mockData";

export const SESSION_KEY = "zero100.auth.session.v1";
const POS_KEY = "zero100.pos.demo.v2";
const listeners = new Set();

function readUsers() {
  try {
    const raw = window.localStorage.getItem(POS_KEY);
    const users = raw ? JSON.parse(raw).users : null;
    return users && users.length ? users : SEED_USERS;
  } catch {
    return SEED_USERS;
  }
}

export function writeSession(session) {
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
  listeners.forEach((fn) => fn());
}

export function subscribeSession(fn) {
  listeners.add(fn);
  const onStorage = (e) => {
    if (e.key === SESSION_KEY) fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function readSessionRaw() {
  try {
    return window.localStorage.getItem(SESSION_KEY) || "";
  } catch {
    return "";
  }
}

export const demoSupabase = {
  auth: {
    async signInWithPassword({ email, password }) {
      await new Promise((r) => setTimeout(r, 650));
      const user = readUsers().find((u) => u.email.toLowerCase() === (email || "").trim().toLowerCase());
      if (!user || user.password !== password) {
        return { data: { session: null }, error: { message: "Email atau kata sandi salah" } };
      }
      if (!user.active) {
        return { data: { session: null }, error: { message: "Akun dinonaktifkan oleh Owner" } };
      }
      const session = {
        access_token: `demo.${user.id}.${Date.now()}`,
        user: { id: user.id, email: user.email, name: user.name, role: user.role },
      };
      writeSession(session);
      return { data: { session }, error: null };
    },
    async signOut() {
      writeSession(null);
      return { error: null };
    },
    async getSession() {
      const raw = readSessionRaw();
      return { data: { session: raw ? JSON.parse(raw) : null }, error: null };
    },
  },
};

// Keeps the signed-in user's display data in sync after they edit their own profile.
export function updateSessionUser(patch) {
  const raw = readSessionRaw();
  if (!raw) return;
  const session = JSON.parse(raw);
  writeSession({ ...session, user: { ...session.user, ...patch } });
}
