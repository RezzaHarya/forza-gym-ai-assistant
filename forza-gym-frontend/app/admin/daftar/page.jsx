"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Dumbbell, LoaderCircle } from "lucide-react";
import { Brand } from "@/components/Header";
import { registerAdmin } from "@/services/auth";

export default function RegisterAdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Masukkan alamat email yang valid.");
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{10,72}$/.test(password)) {
      setError("Password harus 10–72 karakter dan memuat huruf besar, huruf kecil, angka, serta simbol.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi password belum sama.");
      return;
    }
    setBusy(true);
    try {
      await registerAdmin(email, password);
      window.location.href = "/admin/login?registered=1";
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          requestError.response?.data?.message ||
          "Pendaftaran belum berhasil. Periksa koneksi atau data yang kamu isi.",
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
            <span className="eyebrow">AREA ADMIN&nbsp; / &nbsp;DAFTAR</span>
            <h2>Buat akun<br />admin.</h2>
            <p>Gunakan email yang akan dipakai untuk masuk.</p>
            <form onSubmit={submit} noValidate>
              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@contoh.com"
                autoComplete="email"
                maxLength={120}
                required
              />
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Buat password"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                required
              />
              <p className="helper register-helper">Minimal 10 karakter, dengan huruf besar, huruf kecil, angka, dan simbol.</p>
              <label htmlFor="register-confirm-password">Ulangi password</label>
              <input
                id="register-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Ulangi password"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                required
              />
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button button-primary login-submit" disabled={busy}>
                {busy ? <><LoaderCircle className="spin" size={16} /> Membuat akun...</> : <>Daftar akun <ArrowRight size={16} /></>}
              </button>
            </form>
            <div className="login-hint">
              <Dumbbell size={15} />
              <p>Setelah pendaftaran berhasil, masuk menggunakan email dan password yang kamu buat.</p>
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
