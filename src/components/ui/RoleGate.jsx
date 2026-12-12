"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession, ROLE_HOME, isSigningOut } from "@/lib/auth";
import { PageLoader } from "./Loader";

// Client-side guard: redirects to /login (or the user's own home) when role does not match.
export default function RoleGate({ allow, children }) {
  const { ready, user } = useSession();
  const router = useRouter();
  const path = usePathname();
  const ok = ready && user && allow.includes(user.role);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace(isSigningOut() ? "/login" : `/login?next=${encodeURIComponent(path)}`);
    else if (!allow.includes(user.role)) router.replace(ROLE_HOME[user.role] || "/login");
  }, [ready, user, allow, router, path]);

  if (!ok) return <PageLoader label="Memeriksa akses…" />;
  return children(user);
}
