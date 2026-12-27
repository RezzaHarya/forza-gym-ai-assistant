"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Dumbbell, LoaderCircle, ShieldCheck } from "lucide-react";
import { AdminDashboard } from "@/components/AdminDashboard";
import { checkSession, logout } from "@/services/auth";

export default function AdminHomePage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    checkSession()
      .then((session) => {
        if (!session) {
          router.replace("/403");
          return;
        }
        setReady(true);
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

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
        <div className="admin-title-row">
          <div>
            <h1>Dashboard admin</h1>
            <p>Pilih area pengelolaan Forza GYM.</p>
          </div>
        </div>
        <div className="admin-overview-grid">
          <Link className="admin-overview-card" href="/admin/admins">
            <span className="admin-overview-icon"><ShieldCheck size={21} /></span>
            <span className="admin-overview-copy">
              <strong>Manajemen admin</strong>
              <small>Kelola akun dan akses dashboard admin.</small>
            </span>
            <ArrowRight className="admin-overview-arrow" size={18} />
          </Link>
          <Link className="admin-overview-card" href="/admin/alat">
            <span className="admin-overview-icon"><Dumbbell size={21} /></span>
            <span className="admin-overview-copy">
              <strong>Inventaris alat</strong>
              <small>Kelola alat gym dan referensi gerakan.</small>
            </span>
            <ArrowRight className="admin-overview-arrow" size={18} />
          </Link>
        </div>
      </main>
    </AdminDashboard>
  );
}
