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
  Upload,
} from "lucide-react";
import { AdminDashboard } from "@/components/AdminDashboard";
import { checkSession, logout } from "@/services/auth";
import {
  deleteEquipment,
  createExerciseReference,
  getEquipments,
  saveEquipment,
  previewExerciseImport,
  importExerciseReferences,
} from "@/services/equipment";

const groups = {
  LEGS: "Kaki",
  CHEST: "Dada",
  BACK: "Punggung",
  FULL_BODY: "Seluruh tubuh",
  CARDIO: "Kardio",
  QUADRICEPS: "Paha depan",
  LATS: "Lat",
  SHOULDERS: "Bahu",
  BICEPS: "Bisep",
  TRICEPS: "Trisep",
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
  const [exerciseName, setExerciseName] = useState("");
  const [exerciseGroup, setExerciseGroup] = useState("LEGS");
  const [exerciseEquipmentId, setExerciseEquipmentId] = useState("");
  const [exerciseDescription, setExerciseDescription] = useState("");
  const [exerciseBusy, setExerciseBusy] = useState(false);
  const [exerciseError, setExerciseError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showGroupBreakdown, setShowGroupBreakdown] = useState(false);
  const [showInventoryInfo, setShowInventoryInfo] = useState(false);
  const [showAllEquipment, setShowAllEquipment] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [csvName, setCsvName] = useState("");
  const [csvPreview, setCsvPreview] = useState(null);
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvError, setCsvError] = useState("");
  const [csvResult, setCsvResult] = useState(null);
  async function load() {
    setLoading(true);
    setLoadError("");
    try {
      const equipment = await getEquipments();
      if (!Array.isArray(equipment)) throw new Error("Respons daftar alat bukan array.");
      setRows(equipment);
    } catch {
      setLoadError("Daftar alat dari Supabase belum dapat dimuat. Periksa sesi admin dan koneksi backend.");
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
      if (e.status === 409 || e.response?.status === 409) {
        setError(e.response?.data?.error?.message || e.response?.data?.message || "Nama alat sudah terdaftar.");
      }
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
  async function onExerciseSubmit(e) {
    e.preventDefault();
    if (!exerciseEquipmentId) {
      setExerciseError("Pilih alat yang digunakan untuk gerakan ini.");
      return;
    }
    setExerciseBusy(true);
    setExerciseError("");
    try {
      await createExerciseReference(exerciseEquipmentId, {
        exercise_name: exerciseName.trim(),
        muscle_group: exerciseGroup,
        description: exerciseDescription.trim(),
      });
      setToast(`${exerciseName.trim()} berhasil ditambahkan ke referensi gerakan.`);
      setExerciseName("");
      setExerciseGroup("LEGS");
      setExerciseDescription("");
      await load();
    } catch (e) {
      setExerciseError(
        e.response?.data?.error?.message ||
          e.response?.data?.message ||
          "Gerakan belum tersimpan. Periksa koneksi dan coba lagi.",
      );
    } finally {
      setExerciseBusy(false);
    }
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
  async function onCsvFile(event) {
    const file = event.target.files?.[0];
    setCsvError(""); setCsvPreview(null); setCsvResult(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv") || file.size > 1024 * 1024) {
      setCsvError("Pilih file .csv maksimal 1 MB."); event.target.value = ""; return;
    }
    setCsvName(file.name);
    setCsvText(await file.text());
  }
  async function makeCsvPreview() {
    setCsvLoading(true); setCsvError(""); setCsvResult(null);
    try { setCsvPreview(await previewExerciseImport(csvText)); }
    catch (e) { setCsvError(e.response?.data?.error?.message || e.response?.data?.message || "CSV tidak dapat diperiksa. Cek format/header dan koneksi."); }
    finally { setCsvLoading(false); }
  }
  async function confirmCsvImport() {
    if (!csvPreview?.valid_rows) return;
    setCsvLoading(true); setCsvError("");
    try {
      setCsvResult(await importExerciseReferences(csvText));
      setCsvPreview(null); setCsvText(""); setCsvName("");
      await load();
    } catch (e) { setCsvError(e.response?.data?.error?.message || e.response?.data?.message || "Impor belum berhasil. Buat pratinjau baru lalu coba lagi."); }
    finally { setCsvLoading(false); }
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
  const displayedRows = showAllEquipment ? visibleRows : visibleRows.slice(0, 6);
  const groupCounts = Object.keys(groups).map((key) => ({
    key,
    label: groups[key],
    count: rows.filter((row) => row.muscle_group === key).length,
  }));
  return (
    <AdminDashboard active="equipment" onLogout={onLogout}>
      <main className="admin-shell">
        <div className="admin-title-row">
          <div>
            <h1>Inventaris alat</h1>
            <p>Kelola alat yang menjadi dasar rekomendasi latihan member.</p>
          </div>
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
            <small>Kaki, paha, dada, punggung, lengan, bahu & kardio</small>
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
        <section className="csv-import-panel" aria-labelledby="csv-import-title">
          <div className="csv-import-copy">
            <span className="eyebrow">REFERENSI GERAKAN</span>
            <h2 id="csv-import-title">Impor daftar gerakan</h2>
            <p>Daftar ini menghubungkan gerakan dengan otot dan alat yang digunakan. File biasanya disiapkan tim data; Anda cukup memilih file, memeriksa isinya, lalu mengimpor.</p>
          </div>
          <div className="csv-import-controls">
            <label className="button button-secondary csv-file-button" htmlFor="exercise-csv"><Upload size={15}/> {csvName || "Pilih file dari tim data"}</label>
            <input className="visually-hidden" id="exercise-csv" type="file" accept=".csv,text/csv" onChange={onCsvFile}/>
            <button className="button button-secondary" type="button" disabled={!csvText || csvLoading} onClick={makeCsvPreview}>{csvLoading ? "Memeriksa..." : "Periksa isi file"}</button>
            <a className="csv-template-link" href="data:text/csv;charset=utf-8,exercise_name%2Cmuscle_group%2Cequipment_name%2Cdescription%0A" download="template-exercise-references.csv">Unduh format untuk tim data</a>
          </div>
          {csvError && <p className="form-error" role="alert">{csvError}</p>}
          {csvPreview && <div className="csv-preview" aria-live="polite">
            <p>{csvPreview.total_rows} baris · {csvPreview.valid_rows} valid · {csvPreview.rejected_rows} ditolak</p>
            <div className="csv-preview-table">{csvPreview.rows.slice(0, 8).map((row) => <div key={row.row_number}><span>Baris {row.row_number}: {row.exercise_name || "(nama kosong)"}</span><small>{row.errors.length ? row.errors.join(" ") : `Alat: ${row.equipment_name} · ${row.muscle_group}`}</small></div>)}</div>
            {csvPreview.total_rows > 8 && <small>Menampilkan 8 baris pertama; semua baris tetap divalidasi.</small>}
            <button className="button button-primary" type="button" disabled={!csvPreview.valid_rows || csvLoading} onClick={confirmCsvImport}>{csvLoading ? "Mengimpor..." : `Impor ${csvPreview.valid_rows} baris valid`}</button>
          </div>}
          {csvResult && <div className="csv-result" role="status"><p className="form-success">Berhasil mengimpor {csvResult.imported_rows} baris; {csvResult.rejected_rows} baris ditolak.</p>{csvResult.errors?.map((item) => <small key={item.row_number}>Baris {item.row_number}: {item.errors.join(" ")}</small>)}</div>}
        </section>
        <section className="inventory-layout">
          <div className="inventory-form-stack">
          <form className="inventory-form" onSubmit={onSubmit} noValidate>
            <span className="eyebrow">
              {editing ? "EDIT INVENTARIS" : "TAMBAH ALAT"}
            </span>
            <h2>{editing ? "Ubah alat" : "Tambah alat gym"}</h2>
            <p>Form ini mencatat alat yang tersedia, bukan gerakan latihan.</p>
            <label htmlFor="equipment-name">Nama alat</label>
            <input
              id="equipment-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              maxLength={60}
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
              Pilih kelompok otot utama yang dilatih dengan alat ini.
            </small>
          </form>
          <form className="inventory-form exercise-reference-form" onSubmit={onExerciseSubmit}>
            <span className="eyebrow">REFERENSI GERAKAN</span>
            <h2>Tambah gerakan manual</h2>
            <p>Hubungkan satu gerakan dengan alat agar dapat muncul di halaman member.</p>
            <label htmlFor="exercise-name">Nama gerakan</label>
            <input
              id="exercise-name"
              value={exerciseName}
              onChange={(e) => setExerciseName(e.target.value)}
              maxLength={100}
              placeholder="Contoh: Leg Press"
              required
            />
            <label htmlFor="exercise-muscle-group">Kelompok otot yang dilatih</label>
            <select id="exercise-muscle-group" value={exerciseGroup} onChange={(e) => setExerciseGroup(e.target.value)}>
              {Object.entries(groups).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <label htmlFor="exercise-equipment">Alat yang digunakan</label>
            <select id="exercise-equipment" value={exerciseEquipmentId} onChange={(e) => setExerciseEquipmentId(e.target.value)} required>
              <option value="">Pilih alat dari inventaris</option>
              {rows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
            <label htmlFor="exercise-description">Keterangan gerakan</label>
            <textarea
              id="exercise-description"
              value={exerciseDescription}
              onChange={(e) => setExerciseDescription(e.target.value)}
              maxLength={1000}
              placeholder="Contoh: Dorong beban dengan kedua kaki secara terkontrol."
              required
            />
            {exerciseError && <p className="form-error" role="alert">{exerciseError}</p>}
            <button className="button button-primary form-submit" disabled={exerciseBusy || !rows.length}>
              {exerciseBusy ? <><LoaderCircle className="spin" size={16} /> Menyimpan...</> : "+ Tambah gerakan"}
            </button>
            {!rows.length && <small className="form-caption">Tambahkan alat ke inventaris terlebih dahulu.</small>}
          </form>
          </div>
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
            ) : loadError ? (
              <div className="empty-state list-error">
                <strong>Inventaris belum termuat.</strong>
                <span>{loadError}</span>
                <button className="button button-ghost" type="button" onClick={load}>
                  Coba muat ulang
                </button>
              </div>
            ) : visibleRows.length === 0 ? (
              <div className="empty-state">
                <Dumbbell />
                <strong>Belum ada alat.</strong>
                <span>Tambahkan alat pertama melalui formulir.</span>
              </div>
            ) : (
              <>
                <div className="equipment-rows">
                  {displayedRows.map((row) => (
                    <div
                      className={`equipment-row equipment-row-compact ${editing?.id === row.id ? "row-active" : ""}`}
                      key={row.id}
                    >
                      <div className="equipment-main">
                        <strong>{row.name}</strong>
                        <small>
                          {row.quantity ?? 1} unit · {(row.exercise_references || []).length} referensi gerakan · {row.is_available === false ? "Tidak tersedia" : "Tersedia"}
                        </small>
                      </div>
                      <span className="group-pill">
                        {groups[row.muscle_group] || row.muscle_group || "Belum dikategorikan"}
                      </span>
                      {(row.exercise_references || []).length > 0 && (
                        <details className="equipment-usage-details">
                          <summary>Lihat gerakan</summary>
                          <div className="equipment-use">
                            {row.exercise_references.map((reference) => (
                            <span className="exercise-chip" key={reference.id} title={reference.description}>
                              {reference.exercise_name}
                            </span>
                            ))}
                          </div>
                        </details>
                      )}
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
                {visibleRows.length > 6 && (
                  <button className="show-more-button" type="button" onClick={() => setShowAllEquipment((value) => !value)}>
                    {showAllEquipment ? "Tampilkan lebih sedikit" : "Lihat semua alat"}
                  </button>
                )}
                <p className="list-caption">Daftar alat dan referensi gerakannya dimuat dari database Forza GYM.</p>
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
    </AdminDashboard>
  );
}
