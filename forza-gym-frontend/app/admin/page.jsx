"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, Boxes, CheckCircle2, Clock3, Dumbbell, LoaderCircle, ShieldCheck, Users } from "lucide-react";
import { AdminDashboard } from "@/components/AdminDashboard";
import { checkSession, logout } from "@/services/auth";
import { getAdmins } from "@/services/admins";
import { getEquipments } from "@/services/equipment";

const muscleLabels = {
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

const dateFormatter = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });

function formatDate(value) {
  if (!value) return "Belum ada tanggal";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Belum ada tanggal" : dateFormatter.format(date);
}

export default function AdminHomePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [equipments, setEquipments] = useState([]);
  const [inventoryLoaded, setInventoryLoaded] = useState(false);
  const [adminCount, setAdminCount] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  useEffect(() => {
    checkSession()
      .then((session) => {
        if (!session) {
          router.replace("/403");
          return;
        }
        setReady(true);
        Promise.allSettled([getEquipments(), getAdmins()]).then(([equipmentResult, adminResult]) => {
          if (equipmentResult.status === "fulfilled" && Array.isArray(equipmentResult.value)) {
            setEquipments(equipmentResult.value);
            setInventoryLoaded(true);
          } else {
            setSummaryError("Ringkasan inventaris belum dapat dimuat. Coba muat ulang halaman.");
          }
          if (adminResult.status === "fulfilled" && Array.isArray(adminResult.value)) {
            setAdminCount(adminResult.value.length);
          }
          setLoadingSummary(false);
        });
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  const totalUnits = equipments.reduce((total, item) => total + (Number(item.quantity) || 0), 0);
  const availableEquipments = equipments.filter((item) => item.is_available !== false && (Number(item.quantity) || 0) > 0);
  const unavailableEquipments = equipments.length - availableEquipments.length;
  const referenceCount = equipments.reduce((total, item) => total + (item.exercise_references?.length || 0), 0);
  const referencedEquipments = equipments.filter((item) => (item.exercise_references?.length || 0) > 0).length;
  const muscleGroups = new Map();
  equipments.forEach((item) => {
    const group = item.muscle_group || "UNASSIGNED";
    muscleGroups.set(group, (muscleGroups.get(group) || 0) + 1);
  });
  const distribution = Array.from(muscleGroups, ([key, count]) => ({
    key,
    label: muscleLabels[key] || (key === "UNASSIGNED" ? "Belum dikategorikan" : key.replaceAll("_", " ")),
    count,
  })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "id"));
  const topReferenceEquipment = [...equipments]
    .map((item) => ({ ...item, referenceTotal: item.exercise_references?.length || 0 }))
    .filter((item) => item.referenceTotal > 0)
    .sort((a, b) => b.referenceTotal - a.referenceTotal || a.name.localeCompare(b.name, "id"))
    .slice(0, 4);
  const recentEquipment = [...equipments]
    .filter((item) => item.updatedAt || item.createdAt)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
    .slice(0, 4);
  const maxGroupCount = Math.max(1, ...distribution.map((item) => item.count));

  async function onLogout() {
    try {
      await logout();
    } finally {
      router.replace("/admin/login");
    }
  }

  if (!ready) {
    return <div className="center-state"><LoaderCircle className="spin" /> Memeriksa akses admin...</div>;
  }

  return (
    <AdminDashboard active="dashboard" onLogout={onLogout}>
      <main className="admin-shell admin-home-shell">
        <div className="admin-title-row admin-overview-title">
          <div>
            <span className="admin-overview-eyebrow">RINGKASAN OPERASIONAL</span>
            <h1>Dashboard admin</h1>
            <p>Pantau kondisi inventaris dan akses pengelola Forza GYM.</p>
          </div>
          <span className="admin-live-indicator"><span /> Data terbaru</span>
        </div>
        {summaryError && <div className="admin-inline-error" role="alert">{summaryError}</div>}
        <section className="admin-overview-metrics" aria-label="Ringkasan inventaris">
          <article className="admin-overview-metric">
            <span className="admin-overview-metric-icon"><Dumbbell size={19} /></span>
            <span className="admin-overview-metric-label">Jenis alat</span>
            <strong>{loadingSummary || !inventoryLoaded ? "—" : equipments.length}</strong>
            <small>{loadingSummary ? "Memuat inventaris" : inventoryLoaded ? `${totalUnits} unit tercatat` : "Data tidak tersedia"}</small>
          </article>
          <article className="admin-overview-metric">
            <span className="admin-overview-metric-icon"><CheckCircle2 size={19} /></span>
            <span className="admin-overview-metric-label">Alat tersedia</span>
            <strong>{loadingSummary || !inventoryLoaded ? "—" : availableEquipments.length}</strong>
            <small>{loadingSummary ? "Memuat status" : inventoryLoaded ? `${unavailableEquipments} jenis tidak tersedia` : "Data tidak tersedia"}</small>
          </article>
          <article className="admin-overview-metric">
            <span className="admin-overview-metric-icon"><Activity size={19} /></span>
            <span className="admin-overview-metric-label">Referensi gerakan</span>
            <strong>{loadingSummary || !inventoryLoaded ? "—" : referenceCount}</strong>
            <small>{loadingSummary ? "Memuat referensi" : inventoryLoaded ? `Terhubung ke ${referencedEquipments} alat` : "Data tidak tersedia"}</small>
          </article>
          <article className="admin-overview-metric">
            <span className="admin-overview-metric-icon"><Users size={19} /></span>
            <span className="admin-overview-metric-label">Akun admin</span>
            <strong>{loadingSummary ? "—" : adminCount ?? "—"}</strong>
            <small>Akses pengelolaan sistem</small>
          </article>
        </section>

        <div className="admin-overview-panels">
          <section className="admin-overview-panel admin-distribution-panel">
            <div className="admin-overview-panel-heading">
              <div>
                <span className="admin-overview-panel-kicker">KOMPOSISI INVENTARIS</span>
                <h2>Alat per kelompok otot</h2>
              </div>
              <span className="admin-overview-panel-total"><Boxes size={15} /> {loadingSummary ? "—" : `${distribution.length} kelompok`}</span>
            </div>
            {loadingSummary ? (
              <div className="admin-overview-loading"><LoaderCircle className="spin" size={18} /> Memuat data inventaris…</div>
            ) : inventoryLoaded && distribution.length ? (
              <div className="admin-distribution-list">
                {distribution.map((item) => (
                  <div className="admin-distribution-row" key={item.key}>
                    <div className="admin-distribution-label"><span>{item.label}</span><b>{item.count}</b></div>
                    <div className="admin-distribution-track"><span style={{ width: `${(item.count / maxGroupCount) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="admin-overview-empty">{inventoryLoaded ? "Belum ada data inventaris." : "Data inventaris tidak tersedia."}</div>
            )}
            <p className="admin-chart-caption">Jumlah jenis alat pada setiap kelompok, berdasarkan inventaris saat ini.</p>
          </section>

          <section className="admin-overview-panel admin-reference-panel">
            <div className="admin-overview-panel-heading">
              <div>
                <span className="admin-overview-panel-kicker">KATALOG LATIHAN</span>
                <h2>Alat dengan referensi terbanyak</h2>
              </div>
              <Activity size={17} className="admin-overview-heading-icon" />
            </div>
            {loadingSummary ? (
              <div className="admin-overview-loading"><LoaderCircle className="spin" size={18} /> Memuat referensi…</div>
            ) : inventoryLoaded && topReferenceEquipment.length ? (
              <div className="admin-reference-list">
                {topReferenceEquipment.map((item, index) => (
                  <div className="admin-reference-row" key={item.id}>
                    <span className="admin-reference-rank">{String(index + 1).padStart(2, "0")}</span>
                    <span className="admin-reference-name"><strong>{item.name}</strong><small>{muscleLabels[item.muscle_group] || item.muscle_group || "Belum dikategorikan"}</small></span>
                    <span className="admin-reference-count"><b>{item.referenceTotal}</b><small>gerakan</small></span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="admin-overview-empty">{inventoryLoaded ? "Belum ada referensi gerakan yang terhubung ke alat." : "Data referensi tidak tersedia."}</div>
            )}
            <p className="admin-chart-caption">Jumlah referensi gerakan yang terhubung pada masing-masing alat.</p>
          </section>
        </div>

        <div className="admin-overview-bottom-grid">
          <section className="admin-overview-panel admin-recent-panel">
            <div className="admin-overview-panel-heading">
              <div>
                <span className="admin-overview-panel-kicker">PEMBARUAN DATA</span>
                <h2>Perubahan inventaris terbaru</h2>
              </div>
              <Clock3 size={17} className="admin-overview-heading-icon" />
            </div>
            {loadingSummary ? (
              <div className="admin-overview-loading"><LoaderCircle className="spin" size={18} /> Memuat pembaruan…</div>
            ) : inventoryLoaded && recentEquipment.length ? (
              <div className="admin-recent-list">
                {recentEquipment.map((item) => (
                  <div className="admin-recent-row" key={item.id}>
                    <span className="admin-recent-dot" />
                    <span className="admin-recent-name"><strong>{item.name}</strong><small>{muscleLabels[item.muscle_group] || item.muscle_group || "Belum dikategorikan"}</small></span>
                    <time>{formatDate(item.updatedAt || item.createdAt)}</time>
                  </div>
                ))}
              </div>
            ) : (
              <div className="admin-overview-empty">{inventoryLoaded ? "Belum ada pembaruan inventaris." : "Data pembaruan tidak tersedia."}</div>
            )}
          </section>

          <section className="admin-overview-note">
            <div className="admin-overview-note-icon"><Activity size={19} /></div>
            <span className="admin-overview-panel-kicker">CATATAN DATA</span>
            <h2>Ringkasan inventaris terkini</h2>
            <p>Grafik ini menunjukkan komposisi alat dan referensi gerakan yang tersimpan. Sistem belum mencatat riwayat penggunaan alat oleh member, jadi tren pemakaian belum tersedia.</p>
            <Link href="/admin/alat" className="admin-overview-note-link">Buka inventaris alat <ArrowRight size={15} /></Link>
          </section>
        </div>
      </main>
    </AdminDashboard>
  );
}
