"use client";

import { useMemo, useSyncExternalStore } from "react";
import { createClient } from "@supabase/supabase-js";
import { demoSupabase, readSessionRaw, subscribeSession, writeSession } from "@/lib/demoSupabase";
import { api, isApiMode } from "@/lib/api";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Auth source, in priority order: your REST backend (NEXT_PUBLIC_API_URL) → Supabase (env keys) → offline demo.
export const isDemoAuth = !isApiMode && !(url && anon);
export const supabase = url && anon && !isApiMode ? createClient(url, anon) : demoSupabase;

export const ROLE_HOME = { owner: "/admin", kasir: "/kasir" };

export async function signIn(email, password) {
  if (isApiMode) {
    try {
      const { accessToken, user } = await api.login(email, password);
      const session = { access_token: accessToken, user };
      writeSession(session);
      return { session, role: user.role };
    } catch (err) {
      return { error: err.message };
    }
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  const u = data.session.user;
  const role = u.role || u.app_metadata?.role || u.user_metadata?.role || "kasir";
  return { session: data.session, role };
}

let signingOut = false;
export const isSigningOut = () => signingOut;

export async function signOut() {
  signingOut = true;
  await supabase.auth.signOut();
  setTimeout(() => {
    signingOut = false;
  }, 1500);
}

const SSR = "__ssr__";

// Demo sessions are shared via localStorage; with real Supabase the client manages its own session.
export function useSession() {
  const raw = useSyncExternalStore(subscribeSession, readSessionRaw, () => SSR);
  return useMemo(() => {
    if (raw === SSR) return { ready: false, user: null };
    try {
      return { ready: true, user: raw ? JSON.parse(raw).user : null };
    } catch {
      return { ready: true, user: null };
    }
  }, [raw]);
}
