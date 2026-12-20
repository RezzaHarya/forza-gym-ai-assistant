"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ShieldX } from "lucide-react";
import { Brand } from "@/components/Header";
export default function ForbiddenPage() {
  useEffect(() => {
    const t = setTimeout(() => {
      if (sessionStorage.getItem("forza_demo_admin"))
        window.location.replace("/admin/alat");
    }, 250);
    return () => clearTimeout(t);
  }, []);
  return (
    <main className="forbidden-page">
      <Brand />
      <div className="forbidden-content">
        <span className="forbidden-icon">
          <ShieldX size={30} />
        </span>
        <span className="eyebrow">403 / AKSES DITOLAK</span>
        <h1>
          Halaman ini
          <br />
          khusus admin.
        </h1>
        <p>Gunakan halaman member untuk membuat menu latihan tanpa login.</p>
        <Link className="button button-primary" href="/latihan">
          Kembali ke halaman member <ArrowRightInline />
        </Link>
        <Link className="quiet-link" href="/admin/login">
          Masuk sebagai admin
        </Link>
      </div>
      <small>FORZA GYM · PROTOTYPE</small>
    </main>
  );
}
function ArrowRightInline() {
  return <span aria-hidden="true">→</span>;
}
