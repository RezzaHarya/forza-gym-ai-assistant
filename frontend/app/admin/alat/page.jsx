"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Dumbbell,
  Grid2X2,
  Pencil,
  LoaderCircle,
  X,
  Check,
  AlertCircle,
  Trash2,
  ChevronDown,
} from "lucide-react";
import { AdminHeader } from "@/components/Header";
import { checkSession, logout } from "@/services/auth";
import {
  deleteEquipment,
  getEquipments,
  saveEquipment,
} from "@/services/equipment";

const groups = {
  LEGS: "Kaki",
  CHEST: "Dada",
  BACK: "Punggung",
  FULL_BODY: "Seluruh tubuh",
};
export default function InventoryPage() {
  const router = useRouter();
  const [auth, setAuth] = useState("checking");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [group, setGroup] = useState("LEGS");
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showGroupBreakdown, setShowGroupBreakdown] = useState(false);
  const [showInventoryInfo, setShowInventoryInfo] = useState(false);
  async function load() {
    setLoading(true);
    try {
      setRows(await getEquipments());
    } catch {
      setError(
        "Daftar alat belum dapat dimuat. Periksa koneksi lalu coba lagi.",
      );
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
        setAuth("ready");
        load();
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!confirm) return;
    const previous = document.activeElement;
    const dialog = document.querySelector("[role='dialog']");
    const controls = dialog?.querySelectorAll("button");
    controls?.[1]?.focus();
    function keydown(e) {
      if (e.key === "Escape") {
        setConfirm(false);
        return;
      }
      if (e.key === "Tab" && controls?.length) {
        const first = controls[0],
          last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [confirm]);
  function startEdit(row) {
    setEditing(row);
    setName(row.name);
    setGroup(row.muscle_group);
    setError("");
    document.getElementById("equipment-name")?.focus();
  }
  function cancelEdit() {
    setEditing(null);
    setName("");
    setGroup("LEGS");
    setError("");
  }
  async function persist() {
    setConfirm(false);
    setBusy(true);
    setError("");
    try {
      await saveEquipment(
        { name: name.trim(), muscle_group: group },
        editing?.id,
      );
      await load();
      setToast(
        editing
          ? `${name.trim()} berhasil diperbarui.`
          : `${name.trim()} berhasil ditambahkan.`,
      );
      cancelEdit();
    } catch (e) {
      if (e.status === 409) setError("Nama alat sudah terdaftar.");
      else
        setError(
          "Alat belum tersimpan. Koneksi terputus. Data isian tetap aman; silakan coba lagi.",
        );
    } finally {
      setBusy(false);
    }
  }
  async function onSubmit(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setError("Nama alat wajib diisi.");
      return;
    }
    if (clean.length > 60) {
      setError("Nama alat maksimal 60 karakter.");
      return;
    }
    if (editing && (clean !== editing.name || group !== editing.muscle_group)) {
      setConfirm(true);
      return;
    }
    await persist();
  }
  async function onLogout() {
    try {
      await logout();
      router.replace("/admin/login");
    } catch {
      setToast("Keluar belum berhasil. Coba lagi.");
    }
  }
  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteEquipment(deleteTarget.id);
      setToast(`${deleteTarget.name} berhasil dihapus.`);
      setDeleteTarget(null);
      await load();
    } catch (e) {
      setDeleteTarget(null);
      setToast(
        e.response?.status === 409
          ? `${deleteTarget.name} masih dipakai referensi gerakan dan tidak dapat dihapus.`
          : "Alat belum dapat dihapus. Coba lagi.",
      );
    }
  }
  if (auth !== "ready")
    return (
      <div className="center-state">
        <LoaderCircle className="spin" />
        Memeriksa akses admin...
      </div>
    );
  const countGroups = new Set(rows.map((r) => r.muscle_group)).size;
  const visibleRows = selectedGroup
    ? rows.filter((row) => row.muscle_group === selectedGroup)
    : rows;
  const groupCounts = Object.keys(groups).map((key) => ({
    key,
    label: groups[key],
    count: rows.filter((row) => row.muscle_group === key).length,
  }));
  return (
    <>
      <AdminHeader onLogout={onLogout} />
      <main className="admin-shell">
        <div className="admin-breadcrumb">
          WORKSPACE ADMIN&nbsp; / &nbsp;/admin/alat
        </div>
        <div className="admin-title-row">
          <div>
            <h1>Inventaris alat</h1>
            <p>Kelola alat yang menjadi dasar rekomendasi latihan member.</p>
          </div>
          <span className="dummy-tag">DATA CONTOH / DUMMY</span>
        </div>
        <section className="metrics">
          <button
            className="metric-card metric-action"
            type="button"
            onClick={() => {
              setSelectedGroup(null);
              document
                .getElementById("equipment-list")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <Dumbbell />
            <div>
              <span>Total alat</span>
              <b>{loading ? "—" : rows.length}</b>
            </div>
            <small>Alat tercatat dalam inventaris</small>
          </button>
          <button
            className={`metric-card metric-action ${showGroupBreakdown ? "metric-selected" : ""}`}
            type="button"
            onClick={() => setShowGroupBreakdown((value) => !value)}
            aria-expanded={showGroupBreakdown}
          >
            <Grid2X2 />
            <div>
              <span>Kelompok otot</span>
              <b>{loading ? "—" : countGroups}</b>
            </div>
            <small>Kaki, dada, punggung & seluruh tubuh</small>
          </button>
          <button
            className={`metric-card metric-note metric-action ${showInventoryInfo ? "metric-selected" : ""}`}
            type="button"
            onClick={() => setShowInventoryInfo((value) => !value)}
            aria-expanded={showInventoryInfo}
          >
            <strong>Data alat → menu yang relevan</strong>
            <p>
              Menu member hanya menggunakan alat yang tercatat di inventaris
              ini.
            </p>
          </button>
        </section>
        {showGroupBreakdown && (
          <section className="metric-detail" aria-label="Filter kelompok otot">
            <strong>Alat per kelompok otot</strong>
            <div>
              {groupCounts.map((item) => (
                <button
                  key={item.key}
                  className={
                    selectedGroup === item.key
                      ? "detail-chip detail-chip-active"
                      : "detail-chip"
                  }
                  onClick={() =>
                    setSelectedGroup(
                      selectedGroup === item.key ? null : item.key,
                    )
                  }
                >
                  {item.label}
                  <b>{item.count}</b>
                </button>
              ))}
            </div>
          </section>
        )}
        {showInventoryInfo && (
          <section className="metric-detail inventory-explainer">
            Inventaris menentukan alat yang boleh dipakai dalam rekomendasi menu
            latihan. Alat yang dihapus tidak akan tersedia untuk menu baru.
          </section>
        )}
        <section className="inventory-layout">
          <form className="inventory-form" onSubmit={onSubmit} noValidate>
            <span className="eyebrow">
              {editing ? "EDIT INVENTARIS" : "TAMBAH INVENTARIS"}
            </span>
            <h2>{editing ? "Ubah alat" : "Tambah alat"}</h2>
            <p>Catat nama alat dan kelompok ototnya.</p>
            <label htmlFor="equipment-name">Nama alat</label>
            <input
              id="equipment-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              maxLength={80}
              placeholder="Contoh: Leg Press"
              aria-invalid={!!error}
            />
            <label htmlFor="muscle-group">Kelompok otot</label>
            <select
              id="muscle-group"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            >
              {Object.entries(groups).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <small className="helper">
              Nama harus unik, maksimal 60 karakter.
            </small>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button button-primary form-submit"
              disabled={busy}
            >
              {busy ? (
                <>
                  <LoaderCircle className="spin" size={16} />
                  Menyimpan...
                </>
              ) : editing ? (
                "Simpan perubahan"
              ) : (
                "+ Tambah alat"
              )}
            </button>
            {editing && (
              <button
                className="button button-ghost cancel-edit"
                type="button"
                onClick={cancelEdit}
              >
                Batal mengubah
              </button>
            )}
            <small className="form-caption">
              MVP: tambah, lihat, dan ubah alat.
            </small>
          </form>
          <div className="inventory-list" id="equipment-list">
            <div className="list-heading">
              <h2>Daftar alat</h2>
              <span>
                {loading
                  ? "Memuat..."
                  : selectedGroup
                    ? `${visibleRows.length} dari ${rows.length} alat`
                    : `${rows.length} alat`}
              </span>
            </div>
            {loading ? (
              <div className="list-loading">
                <LoaderCircle className="spin" /> Memuat inventaris...
              </div>
            ) : visibleRows.length === 0 ? (
              <div className="empty-state">
                <Dumbbell />
                <strong>Belum ada alat.</strong>
                <span>Tambahkan alat pertama melalui formulir.</span>
              </div>
            ) : (
              <>
                <div className="table-head">
                  <span>NAMA ALAT</span>
                  <span>KELOMPOK OTOT</span>
                  <span>AKSI</span>
                </div>
                <div className="equipment-rows">
                  {visibleRows.map((row) => (
                    <div
                      className={`equipment-row ${editing?.id === row.id ? "row-active" : ""}`}
                      key={row.id}
                    >
                      <strong>{row.name}</strong>
                      <span className="group-pill">
                        {groups[row.muscle_group]}
                      </span>
                      <div className="equipment-actions">
                        <button
                          className="edit-button"
                          onClick={() => startEdit(row)}
                          aria-label={`Ubah ${row.name}`}
                        >
                          <Pencil size={16} /> Ubah
                        </button>
                        <button
                          className="delete-button"
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          aria-label={`Hapus ${row.name}`}
                        >
                          <Trash2 size={15} /> Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="list-caption">
                  Data contoh untuk demonstrasi, bukan inventaris resmi Forza
                  GYM.
                </p>
              </>
            )}
          </div>
        </section>
      </main>
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button onClick={() => setToast("")} aria-label="Tutup notifikasi">
            <X size={16} />
          </button>
        </div>
      )}
      {confirm && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setConfirm(false);
          }}
        >
          <section
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
          >
            <button
              className="modal-close"
              onClick={() => setConfirm(false)}
              aria-label="Tutup"
            >
              <X />
            </button>
            <span className="modal-icon">
              <AlertCircle />
            </span>
            <h2 id="confirm-title">Simpan perubahan?</h2>
            <p>
              Perbarui data <strong>{editing?.name}</strong> dengan nilai baru?
            </p>
            <div className="modal-actions">
              <button
                className="button button-ghost"
                onClick={() => setConfirm(false)}
              >
                Kembali
              </button>
              <button className="button button-primary" onClick={persist}>
                Simpan perubahan
              </button>
            </div>
          </section>
        </div>
      )}
      {deleteTarget && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDeleteTarget(null);
          }}
        >
          <section
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
          >
            <button
              className="modal-close"
              onClick={() => setDeleteTarget(null)}
              aria-label="Tutup"
            >
              <X />
            </button>
            <span className="modal-icon">
              <AlertCircle />
            </span>
            <h2 id="delete-title">Hapus alat?</h2>
            <p>
              Alat <strong>{deleteTarget.name}</strong> akan dihapus dari
              inventaris. Jika masih dipakai referensi gerakan, server akan
              menolak penghapusan.
            </p>
            <div className="modal-actions">
              <button
                className="button button-ghost"
                onClick={() => setDeleteTarget(null)}
              >
                Batal
              </button>
              <button className="button button-danger" onClick={confirmDelete}>
                <Trash2 size={15} /> Hapus alat
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
