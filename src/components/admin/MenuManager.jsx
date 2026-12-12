"use client";

import { useState } from "react";
import { GripVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import Dropzone from "@/components/ui/Dropzone";
import Modal from "@/components/ui/Modal";
import FoodArt from "@/components/ui/FoodArt";
import { useToast } from "@/components/ui/Toast";
import { usePosDemo } from "@/context/PosDemoContext";
import { fileToDataUrl } from "@/lib/image";
import { formatRupiah } from "@/lib/format";
import styles from "./admin.module.css";

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "x";

// "Level 1, Level 5+2000" <-> [{id,label,price}]
function parseOptions(text) {
  return text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, i) => {
      const [label, extra] = p.split("+");
      return { id: `${slug(label)}-${i}`, label: label.trim(), price: Number(extra) || 0 };
    });
}
const optionsText = (opts) => opts.map((o) => (o.price ? `${o.label}+${o.price}` : o.label)).join(", ");

const blank = () => ({ id: "", name: "", category: "", price: "", image: "", desc: "", available: true, groups: [] });

export default function MenuManager() {
  const { menu, categories, upsertMenuItem, deleteMenuItem, toggleStock, addCategory, removeCategory, moveCategory } = usePosDemo();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [newCat, setNewCat] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [drag, setDrag] = useState({ from: -1, over: -1 });

  function edit(m) {
    setForm({
      ...m,
      price: String(m.price),
      image: m.image || "",
      groups: (m.variants || []).map((g) => ({ id: g.id, label: g.label, required: g.required, text: optionsText(g.options) })),
    });
  }

  function save() {
    const price = Number(form.price);
    if (!form.name.trim() || !price || price < 0 || !form.category) {
      toast("Lengkapi nama, kategori, dan harga", "error");
      return;
    }
    const variants = form.groups
      .filter((g) => g.label.trim() && g.text.trim())
      .map((g) => ({ id: slug(g.label), label: g.label.trim(), required: g.required, options: parseOptions(g.text) }));
    upsertMenuItem({
      id: form.id || `m-${Date.now().toString(36)}`,
      name: form.name.trim(),
      category: form.category,
      price,
      image: form.image || "",
      desc: form.desc.trim(),
      available: form.available,
      variants,
    });
    toast(form.id ? "Menu diperbarui" : "Menu ditambahkan", "success");
    setForm(null);
  }

  async function onImage(f) {
    try {
      const url = await fileToDataUrl(f, 640, 0.8);
      setForm((s) => ({ ...s, image: url }));
    } catch (err) {
      toast(err.message, "error");
    }
  }

  const list = menu.filter((m) => filter === "Semua" || m.category === filter);

  return (
    <div className={styles.stack}>
      <section className={`${styles.panel} card`}>
        <header>
          <h2>Kategori</h2>
          <span className={styles.saved}>Tarik untuk mengurutkan</span>
        </header>
        <div className={styles.catRow}>
          {categories.map((c, i) => (
            <span
              key={c}
              className={styles.catChip}
              draggable
              title="Tarik untuk mengubah urutan di menu pelanggan"
              data-dragging={drag.from === i || undefined}
              data-target={drag.over === i && drag.from !== i ? true : undefined}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                setDrag({ from: i, over: i });
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (drag.over !== i) setDrag((d) => ({ ...d, over: i }));
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (drag.from > -1 && drag.from !== i) moveCategory(drag.from, i);
                setDrag({ from: -1, over: -1 });
              }}
              onDragEnd={() => setDrag({ from: -1, over: -1 })}
            >
              <GripVertical size={13} className={styles.grip} aria-hidden="true" />
              {c}
              <button
                type="button"
                aria-label={`Hapus kategori ${c}`}
                onClick={() => (removeCategory(c) ? toast(`Kategori ${c} dihapus`, "info") : toast("Kategori masih dipakai menu", "error"))}
              >
                <X size={13} strokeWidth={2.5} />
              </button>
            </span>
          ))}
          <form
            className={styles.catAdd}
            onSubmit={(e) => {
              e.preventDefault();
              if (addCategory(newCat)) setNewCat("");
              else toast("Nama kosong atau sudah ada", "error");
            }}
          >
            <input
              className="input"
              placeholder="Kategori baru"
              aria-label="Nama kategori baru"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
            />
            <button type="submit" className="btn btn-ghost btn-sm">
              <Plus size={14} aria-hidden="true" /> Tambah
            </button>
          </form>
        </div>
      </section>

      <section className={`${styles.panel} card`}>
        <header className={styles.tableHead}>
          <h2>Daftar menu</h2>
          <div className={styles.filters}>
            <select className="select" aria-label="Filter kategori" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option>Semua</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ ...blank(), category: categories[0] || "" })}>
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" /> Tambah menu
            </button>
          </div>
        </header>
        <ul className={styles.menuList}>
          {list.map((m) => (
            <li key={m.id}>
              {m.image ? (
                <span className={styles.menuArt}>
                  <FoodArt item={m} />
                </span>
              ) : (
                <span className={styles.menuArt} data-mono>
                  {m.name
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")}
                </span>
              )}
              <span className={styles.menuInfo}>
                <strong>{m.name}</strong>
                <small>
                  {m.category} • {m.variants?.length ? `${m.variants.length} varian` : "tanpa varian"}
                </small>
              </span>
              <span className="mono">{formatRupiah(m.price)}</span>
              <span className={styles.stockCell}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={m.available}
                  aria-label={`Ketersediaan ${m.name}`}
                  className="switch"
                  onClick={() => toggleStock(m.id)}
                />
                <small className={m.available ? styles.okTxt : styles.badTxt}>{m.available ? "Tersedia" : "Habis"}</small>
              </span>
              <span className={styles.rowBtns}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => edit(m)} aria-label={`Ubah ${m.name}`}>
                  <Pencil size={14} aria-hidden="true" />
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setDel(m)} aria-label={`Hapus ${m.name}`}>
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
        {!list.length && <div className="empty">Belum ada menu di kategori ini.</div>}
      </section>

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? "Ubah menu" : "Tambah menu"}
        width={620}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>
              Batal
            </button>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={save}>
              Simpan menu
            </button>
          </>
        }
      >
        {form && (
          <div className={styles.form}>
            <div className={styles.formGrid}>
              <div className="field">
                <label htmlFor="mn">Nama menu</label>
                <input id="mn" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="mc">Kategori</label>
                <select id="mc" className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="mp">Harga (Rp)</label>
                <input
                  id="mp"
                  className="input mono"
                  inputMode="numeric"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, "") })}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="md">Deskripsi</label>
              <textarea id="md" className="textarea" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} />
            </div>
            <div className="field">
              <span className="label">Foto produk (opsional)</span>
              {form.image ? (
                <div className={styles.logoRow}>
                  <span className={styles.menuArt} style={{ width: 72, height: 72 }}>
                    <FoodArt item={{ image: form.image }} />
                  </span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, image: "" })}>
                    <Trash2 size={14} aria-hidden="true" /> Hapus foto
                  </button>
                </div>
              ) : (
                <Dropzone compact title="Tarik foto menu ke sini" hint="Foto tampil di halaman pelanggan" onFile={onImage} />
              )}
            </div>

            <div className="field">
              <span className="label">Varian</span>
              {form.groups.map((g, i) => (
                <div key={i} className={styles.variantRow}>
                  <input
                    className="input"
                    placeholder="Nama grup (Level Pedas)"
                    aria-label="Nama grup varian"
                    value={g.label}
                    onChange={(e) =>
                      setForm({ ...form, groups: form.groups.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })
                    }
                  />
                  <input
                    className="input"
                    placeholder="Opsi dipisah koma. Tambahan harga: Level 5+2000"
                    aria-label="Opsi varian"
                    value={g.text}
                    onChange={(e) =>
                      setForm({ ...form, groups: form.groups.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })
                    }
                  />
                  <label className={styles.req}>
                    <input
                      type="checkbox"
                      checked={g.required}
                      onChange={(e) =>
                        setForm({ ...form, groups: form.groups.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)) })
                      }
                    />{" "}
                    Wajib
                  </label>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    aria-label="Hapus grup"
                    onClick={() => setForm({ ...form, groups: form.groups.filter((_, j) => j !== i) })}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ alignSelf: "flex-start" }}
                onClick={() => setForm({ ...form, groups: [...form.groups, { id: "", label: "", required: true, text: "" }] })}
              >
                <Plus size={14} aria-hidden="true" /> Tambah grup varian
              </button>
            </div>
            <label className={styles.req}>
              <input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} />{" "}
              Tersedia untuk dipesan
            </label>
          </div>
        )}
      </Modal>

      <Modal
        open={!!del}
        onClose={() => setDel(null)}
        title="Hapus menu?"
        width={420}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDel(null)}>
              Batal
            </button>
            <button
              type="button"
              className="btn btn-danger"
              style={{ flex: 1 }}
              onClick={() => {
                deleteMenuItem(del.id);
                toast(`${del.name} dihapus`, "info");
                setDel(null);
              }}
            >
              Ya, hapus
            </button>
          </>
        }
      >
        <p style={{ color: "var(--text-secondary)" }}>
          <strong style={{ color: "var(--text-primary)" }}>{del?.name}</strong> akan hilang dari menu pelanggan. Riwayat transaksi tidak
          berubah.
        </p>
      </Modal>
    </div>
  );
}
