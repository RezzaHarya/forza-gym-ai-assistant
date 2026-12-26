"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, LoaderCircle, Pencil, Plus, ShieldCheck, Trash2, Users, X } from "lucide-react";
import { AdminDashboard } from "@/components/AdminDashboard";
import { checkSession, logout } from "@/services/auth";
import { createAdmin, deleteAdmin, getAdmins, updateAdmin } from "@/services/admins";

const emptyForm = { username: "", email: "", password: "" };

export default function AdminManagementPage() {
  const router = useRouter();
  const [auth, setAuth] = useState("checking");
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState("");

  async function loadAdmins() {
    setLoading(true);
    setLoadError("");
    try {
      const result = await getAdmins();
      setAdmins(Array.isArray(result) ? result : []);
    } catch {
      setLoadError("Daftar admin belum dapat dimuat. Coba muat ulang halaman.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    checkSession()
      .then((session) => {
        if (!session) {
          router.replace("/403");
          return;
        }
        setCurrentAdmin(session);
        setAuth("ready");
        loadAdmins();
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  function openCreate() {
    setEditingAdmin(null);
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(admin) {
    setEditingAdmin(admin);
    setForm({ username: admin.username || "", email: admin.email || "", password: "" });
    setFormError("");
    setFormOpen(true);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setFormError("");
    const payload = {
      username: form.username.trim(),
      email: form.email.trim(),
    };
    if (!editingAdmin || form.password) payload.password = form.password;
    setSaving(true);
    try {
      if (editingAdmin) {
        await updateAdmin(editingAdmin.id, payload);
        setToast("Data admin berhasil diperbarui.");
      } else {
        await createAdmin(payload);
        setToast("Admin baru berhasil ditambahkan.");
      }
      setFormOpen(false);
      setForm(emptyForm);
      await loadAdmins();
    } catch (error) {
      setFormError(error.response?.data?.message || "Perubahan belum berhasil. Periksa data lalu coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdmin(deleteTarget.id);
      setDeleteTarget(null);
      setToast("Akun admin berhasil dihapus.");
      await loadAdmins();
    } catch (error) {
      setDeleteTarget(null);
      setToast(error.response?.data?.message || "Akun admin belum dapat dihapus.");
    } finally {
      setDeleting(false);
    }
  }

  async function onLogout() {
    try {
      await logout();
    } finally {
      router.replace("/admin/login");
    }
  }

  if (auth !== "ready") {
    return <div className="center-state"><LoaderCircle className="spin" /> Memeriksa akses admin...</div>;
  }

  return (
    <AdminDashboard active="admins" onLogout={onLogout}>
      <main className="admin-shell admin-management-shell">
        <div className="admin-title-row">
          <div>
            <h1>Manajemen admin</h1>
            <p>Kelola akun yang dapat mengakses dashboard Forza GYM.</p>
          </div>
          <button className="button button-primary admin-create-button" type="button" onClick={openCreate}>
            <Plus size={17} /> Tambah admin
          </button>
        </div>

        <section className="metrics admin-management-metrics" aria-label="Ringkasan akun admin">
          <article className="metric-card">
            <Users />
            <div><span>Total admin</span><b>{loading ? "—" : admins.length}</b></div>
            <small>Akun dengan akses dashboard</small>
          </article>
          <article className="metric-card metric-note">
            <ShieldCheck />
            <div><span>Akses terlindungi</span><b>Admin</b></div>
            <small>Password disimpan sebagai hash oleh server.</small>
          </article>
        </section>

        <section className="admin-panel admin-list-panel">
          <div className="admin-panel-heading">
            <div><h2>Daftar admin</h2><p>Username, email, dan role akun.</p></div>
            <span className="admin-count-pill">{loading ? "Memuat…" : `${admins.length} akun`}</span>
          </div>
          {loadError && <div className="admin-inline-error" role="alert"><AlertCircle size={17} /> {loadError}</div>}
          {loading ? (
            <div className="admin-empty-state"><LoaderCircle className="spin" /> Memuat daftar admin…</div>
          ) : admins.length === 0 ? (
            <div className="admin-empty-state">Belum ada akun admin untuk ditampilkan.</div>
          ) : (
            <div className="admin-account-list">
              {admins.map((admin) => (
                <article className="admin-account-row" key={admin.id}>
                  <div className="admin-avatar"><ShieldCheck size={19} /></div>
                  <div className="admin-account-info">
                    <div className="admin-account-name">
                      <strong>{admin.username}</strong>
                      {admin.id === currentAdmin?.id && <span className="admin-self-pill">Akun saya</span>}
                    </div>
                    <span>{admin.email || "Email belum diisi"}</span>
                    <small>Role {admin.role || "ADMIN"}</small>
                  </div>
                  <div className="admin-account-actions">
                    <button className="button button-ghost admin-row-action" type="button" onClick={() => openEdit(admin)}>
                      <Pencil size={15} /> Ubah
                    </button>
                    <button
                      className="button button-ghost admin-row-action admin-delete-action"
                      type="button"
                      disabled={admin.id === currentAdmin?.id}
                      title={admin.id === currentAdmin?.id ? "Akun yang sedang dipakai tidak bisa dihapus" : "Hapus admin"}
                      onClick={() => setDeleteTarget(admin)}
                    >
                      <Trash2 size={15} /> Hapus
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {formOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setFormOpen(false)}>
          <section className="confirm-modal admin-form-modal" role="dialog" aria-modal="true" aria-labelledby="admin-form-title">
            <button className="modal-close" type="button" aria-label="Tutup" onClick={() => setFormOpen(false)}><X size={18} /></button>
            <span className="modal-icon"><ShieldCheck size={20} /></span>
            <h2 id="admin-form-title">{editingAdmin ? "Ubah akun admin" : "Tambah admin"}</h2>
            <p>{editingAdmin ? "Kosongkan password jika tidak ingin menggantinya." : "Buat akun admin baru untuk dashboard."}</p>
            <form className="admin-account-form" onSubmit={onSubmit}>
              <label>Username
                <input required minLength={3} maxLength={40} pattern="[A-Za-z0-9_.-]+" autoComplete="off" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
              </label>
              <label>Email
                <input type="email" maxLength={120} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </label>
              <label>Password{editingAdmin ? " baru (opsional)" : ""}
                <input
                  type="password"
                  required={!editingAdmin}
                  minLength={editingAdmin && !form.password ? undefined : 10}
                  maxLength={72}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                />
              </label>
              <small className="admin-password-hint">Minimal 10 karakter, berisi huruf besar, huruf kecil, angka, dan simbol.</small>
              {formError && <p className="admin-inline-error" role="alert"><AlertCircle size={16} /> {formError}</p>}
              <div className="modal-actions">
                <button className="button button-ghost" type="button" disabled={saving} onClick={() => setFormOpen(false)}>Batal</button>
                <button className="button button-primary" type="submit" disabled={saving}>
                  {saving ? <LoaderCircle size={16} className="spin" /> : null}
                  {saving ? "Menyimpan…" : "Simpan admin"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDeleteTarget(null)}>
          <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-admin-title">
            <button className="modal-close" type="button" aria-label="Tutup" onClick={() => setDeleteTarget(null)}><X size={18} /></button>
            <span className="modal-icon"><AlertCircle size={20} /></span>
            <h2 id="delete-admin-title">Hapus akun admin?</h2>
            <p>Akun <strong>{deleteTarget.username}</strong> tidak akan dapat masuk setelah dihapus.</p>
            <div className="modal-actions">
              <button className="button button-ghost" type="button" disabled={deleting} onClick={() => setDeleteTarget(null)}>Batal</button>
              <button className="button button-danger" type="button" disabled={deleting} onClick={confirmDelete}>
                {deleting ? <LoaderCircle size={15} className="spin" /> : <Trash2 size={15} />}
                {deleting ? "Menghapus…" : "Hapus admin"}
              </button>
            </div>
          </section>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </AdminDashboard>
  );
}
