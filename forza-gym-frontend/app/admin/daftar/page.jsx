"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { Brand } from "@/components/Header";

export default function RegisterAdminPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateHeader = () => setScrolled(window.scrollY > 12);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  return (
    <>
      <header className={`login-header${scrolled ? " is-scrolled" : ""}`}>
        <div className="login-header-inner">
          <Brand />
          <Link className="login-header-back button-area" href="/admin/login">
            Kembali ke login
          </Link>
        </div>
      </header>
      <main className="login-page">
        <section className="login-visual">
          <div className="login-visual-bottom">
            <span className="login-visual-kicker">ASISTEN LATIHAN · ADMIN</span>
            <span className="red-rule" />
            <h1>STRONGER<br />STARTS HERE.</h1>
            <p>Alat tertata. Latihan lebih terarah.<br />Satu langkah lebih dekat ke versi terbaikmu.</p>
          </div>
          <small>FORZA GYM&nbsp; / &nbsp;BABARSARI</small>
          <div className="visual-bars" aria-hidden="true"><span /><span /><span /></div>
        </section>
        <section className="login-form-side">
          <div className="login-form-wrap">
            <span className="eyebrow">AREA ADMIN&nbsp; / &nbsp;DAFTAR</span>
            <h2>Pendaftaran<br />ditutup.</h2>
            <p>Akun admin hanya dapat dibuat oleh administrator yang sudah masuk.</p>
            <Link className="button button-primary login-submit" href="/admin/login">
              Kembali ke login
            </Link>
            <div className="login-hint">
              <Dumbbell size={15} />
              <p>Hubungi pengelola Forza GYM untuk meminta akses admin.</p>
            </div>
          </div>
          <span className="login-deco"><Dumbbell size={150} /></span>
        </section>
        <footer className="site-footer login-site-footer">
          <Brand compact />
          <small>FORZA GYM · AKSES ADMIN</small>
        </footer>
      </main>
    </>
  );
}
