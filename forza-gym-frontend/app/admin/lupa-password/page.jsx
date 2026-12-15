"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { Brand } from "@/components/Header";
import { requestAdminPasswordReset } from "@/services/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateHeader = () => setScrolled(window.scrollY > 12);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSent(false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Masukkan alamat email yang valid.");
      return;
    }

    setBusy(true);
    try {
      await requestAdminPasswordReset(email);
      setSent(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          requestError.response?.data?.message ||
          "Permintaan belum dapat diproses. Coba lagi beberapa saat.",
      );
    } finally {
      setBusy(false);
    }
  }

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
            <span className="eyebrow">AREA ADMIN&nbsp; / &nbsp;PEMULIHAN AKUN</span>
            <LockKeyhole size={22} />
            <h2>Lupa password?</h2>
            <p>Masukkan email yang terdaftar pada akun admin. Kami akan mengirim tautan untuk membuat password baru.</p>
            {sent && (
              <p className="form-success" role="status">
                Jika email tersebut terdaftar, tautan pemulihan akan dikirim. Periksa kotak masuk dan folder spam.
              </p>
            )}
            <form onSubmit={submit} noValidate>
              <label htmlFor="reset-email">Email akun admin</label>
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                  setSent(false);
                }}
                placeholder="nama@contoh.com"
                autoComplete="email"
                maxLength={120}
                required
              />
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button button-primary login-submit" disabled={busy}>
                {busy ? "Mengirim tautan..." : <>Kirim tautan pemulihan <ArrowRight size={16} /></>}
              </button>
            </form>
          </div>
          <span className="login-deco"><LockKeyhole size={150} /></span>
        </section>
        <footer className="site-footer login-site-footer">
          <Brand compact />
          <small>FORZA GYM · AKSES ADMIN</small>
        </footer>
      </main>
    </>
  );
}
