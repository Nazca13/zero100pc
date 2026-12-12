"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ChefHat, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, TriangleAlert } from "lucide-react";
import { ROLE_HOME, isDemoAuth, signIn, useSession } from "@/lib/auth";
import BrandMark from "@/components/ui/BrandMark";
import styles from "./LoginView.module.css";

const DEMO = {
  owner: { label: "Owner", hint: "Brand, menu, laporan", email: "owner@zero100.id", password: "owner123", icon: ShieldCheck },
  kasir: { label: "Kasir", hint: "Order & dapur real-time", email: "kasir@zero100.id", password: "kasir123", icon: ChefHat },
};

function allowedNext(next, role) {
  if (!next) return null;
  if (next.startsWith("/admin") && role === "owner") return next;
  if (next.startsWith("/kasir")) return next;
  return null;
}

export default function LoginView() {
  const router = useRouter();
  const params = useSearchParams();
  const { ready, user } = useSession();
  const [email, setEmail] = useState(() => DEMO[params.get("role")]?.email || "");
  const [password, setPassword] = useState(() => DEMO[params.get("role")]?.password || "");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && user) router.replace(allowedNext(params.get("next"), user.role) || ROLE_HOME[user.role]);
  }, [ready, user, router, params]);

  async function submit(e, creds) {
    e?.preventDefault();
    const em = creds?.email ?? email;
    const pw = creds?.password ?? password;
    setBusy(true);
    setError("");
    const res = await signIn(em, pw);
    if (res.error) {
      setError(res.error);
      setBusy(false);
      return;
    }
    router.replace(allowedNext(params.get("next"), res.role) || ROLE_HOME[res.role] || "/");
    // Cache Components keeps this page mounted (hidden) after navigation, so reset the form.
    setBusy(false);
    setPassword("");
  }

  function quick(key) {
    const d = DEMO[key];
    setEmail(d.email);
    setPassword(d.password);
    submit(null, d);
  }

  return (
    <main className={styles.page}>
      <section className={styles.aside} aria-hidden="true">
        <div className={styles.asideInner}>
          <BrandMark size={44} sub />
          <h2>Satu dasbor untuk dapur, kasir, dan pemilik.</h2>
          <ul>
            <li>Notifikasi suara saat order masuk</li>
            <li>Verifikasi QRIS & cetak struk thermal</li>
            <li>Laporan keuangan ke Excel dan CSV</li>
          </ul>
        </div>
      </section>

      <section className={styles.formWrap}>
        <Link href="/" className={styles.back}>
          <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" /> Kembali ke menu
        </Link>

        <motion.form
          className={styles.form}
          onSubmit={submit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
        >
          <div className={styles.formHead}>
            <h1>Masuk Staff</h1>
            <p>Gunakan akun yang diberikan Owner.</p>
          </div>

          {isDemoAuth && (
            <div className={styles.quick} role="group" aria-label="Masuk cepat untuk demo">
              <span className={styles.quickLabel}>Masuk cepat untuk demo</span>
              {Object.entries(DEMO).map(([key, d]) => (
                <button key={key} type="button" className={styles.quickBtn} onClick={() => quick(key)} disabled={busy}>
                  <d.icon size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    <strong>{d.label}</strong>
                    <small>{d.hint}</small>
                  </span>
                </button>
              ))}
            </div>
          )}

          {isDemoAuth && (
            <div className={styles.divider}>
              <span>atau masuk manual</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <div className={styles.inputIcon}>
              <Mail size={16} strokeWidth={2} aria-hidden="true" />
              <input id="email" className="input" type="email" autoComplete="username" placeholder="nama@outlet.id" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
          </div>
          <div className="field">
            <label htmlFor="password">Kata sandi</label>
            <div className={styles.inputIcon}>
              <Lock size={16} strokeWidth={2} aria-hidden="true" />
              <input id="password" className="input" type={show ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" className={styles.eye} onClick={() => setShow((s) => !s)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {error && (
              <motion.p className={styles.error} role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                <TriangleAlert size={16} strokeWidth={2} aria-hidden="true" /> {error}
              </motion.p>
            )}
          </AnimatePresence>

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={18} className={styles.spin} aria-hidden="true" /> Memverifikasi…
              </>
            ) : (
              "Masuk"
            )}
          </button>
          <p className={styles.note}>
            {isDemoAuth ? "Mode demo: sesi tersimpan di browser ini." : "Sesi aman lewat server outlet."}
          </p>
        </motion.form>
      </section>
    </main>
  );
}
