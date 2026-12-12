"use client";

import { useState } from "react";
import { KeyRound, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { usePosDemo } from "@/context/PosDemoContext";
import styles from "./admin.module.css";

const ROLES = {
  owner: { label: "Owner / Super Admin", tag: "tag-brand", icon: ShieldCheck, can: "Brand, menu, meja, laporan, akun, kasir" },
  kasir: { label: "Kasir / Operator", tag: "tag-info", icon: UserCog, can: "Order masuk, verifikasi bayar, stok, struk" },
};

export default function Accounts({ currentUser }) {
  const { users, upsertUser, deleteUser } = usePosDemo();
  const toast = useToast();
  const [form, setForm] = useState(null);

  const owners = users.filter((u) => u.role === "owner" && u.active).length;

  function save() {
    const email = form.email.trim().toLowerCase();
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(email) || form.password.length < 6) {
      toast("Isi nama, email valid, dan kata sandi minimal 6 karakter", "error");
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === email && u.id !== form.id)) {
      toast("Email sudah terdaftar", "error");
      return;
    }
    upsertUser({ id: form.id || `u-${Date.now().toString(36)}`, name: form.name.trim(), email, password: form.password, role: form.role, active: form.active });
    toast(form.id ? "Akun diperbarui" : "Akun ditambahkan", "success");
    setForm(null);
  }

  return (
    <div className={styles.stack}>
      <section className={styles.roleCards}>
        {Object.entries(ROLES).map(([k, r]) => (
          <div key={k} className={`${styles.roleCard} card`}>
            <r.icon size={20} strokeWidth={1.75} aria-hidden="true" />
            <strong>{r.label}</strong>
            <small>{r.can}</small>
          </div>
        ))}
      </section>

      <section className={`${styles.panel} card`}>
        <header>
          <h2>Akun staff</h2>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ id: "", name: "", email: "", password: "", role: "kasir", active: true })}>
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" /> Tambah akun
          </button>
        </header>
        <ul className={styles.userList}>
          {users.map((u) => {
            const me = u.id === currentUser.id;
            const lastOwner = u.role === "owner" && u.active && owners <= 1;
            return (
              <li key={u.id}>
                <span className={styles.avatar}>{u.name.slice(0, 1)}</span>
                <span className={styles.menuInfo}>
                  <strong>
                    {u.name} {me && <span className="tag tag-muted">Kamu</span>}
                  </strong>
                  <small>{u.email}</small>
                </span>
                <span className={`tag ${ROLES[u.role].tag}`}>{ROLES[u.role].label.split(" /")[0]}</span>
                <span className={styles.stockCell}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={u.active}
                    className="switch"
                    aria-label={`Akun ${u.name} aktif`}
                    disabled={lastOwner}
                    onClick={() => upsertUser({ id: u.id, active: !u.active })}
                  />
                  <small className={u.active ? styles.okTxt : styles.badTxt}>{u.active ? "Aktif" : "Nonaktif"}</small>
                </span>
                <span className={styles.rowBtns}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...u })} aria-label={`Ubah ${u.name}`}>
                    <KeyRound size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={me || lastOwner}
                    aria-label={`Hapus ${u.name}`}
                    onClick={() => {
                      deleteUser(u.id);
                      toast(`Akun ${u.name} dihapus`, "info");
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? "Ubah akun" : "Tambah akun"}
        width={460}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>
              Batal
            </button>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={save}>
              Simpan akun
            </button>
          </>
        }
      >
        {form && (
          <div className={styles.form}>
            <div className="field">
              <label htmlFor="an">Nama</label>
              <input id="an" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ae">Email login</label>
              <input id="ae" className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ap">Kata sandi</label>
              <input id="ap" className="input mono" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimal 6 karakter" />
            </div>
            <div className="field">
              <label htmlFor="ar">Peran</label>
              <select id="ar" className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} disabled={form.id === currentUser.id}>
                <option value="kasir">Kasir / Operator</option>
                <option value="owner">Owner / Super Admin</option>
              </select>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
