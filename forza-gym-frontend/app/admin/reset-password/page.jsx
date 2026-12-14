"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Dumbbell, LockKeyhole, LoaderCircle } from "lucide-react";
import { Brand } from "@/components/Header";
import { resetAdminPassword } from "@/services/auth";

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{10,72}$/;

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const resetToken = params.get("token") || "";
    setToken(resetToken);
    if (resetToken) window.history.replaceState(null, "", window.location.pathname);

    const updateHeader = () => setScrolled(window.scrollY > 12);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("Tautan pemulihan tidak tersedia. Minta tautan baru melalui halaman lupa password.");
      return;
    }
    if (!passwordPattern.test(password)) {
      setError("Password harus 10–72 karakter dan memuat huruf besar, huruf kecil, angka, serta simbol.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi password belum sama.");
      return;
    }

    setBusy(true);
    try {
      await resetAdminPassword(token, password);
      setComplete(true);
      setToken("");
      setPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          requestError.response?.data?.message ||
          "Password belum dapat diperbarui. Tautan mungkin kedaluwarsa; minta tautan baru.",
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
            <h2>{complete ? "Password diperbarui." : "Buat password baru."}</h2>
            {complete ? (
              <>
                <p className="form-success" role="status">Password akun admin sudah diperbarui. Kamu bisa masuk menggunakan password baru.</p>
                <Link className="button button-primary login-submit reset-login-link" href="/admin/login">
                  Masuk ke akun <ArrowRight size={16} />
                </Link>
              </>
            ) : (
              <>
                <p>Gunakan password baru untuk masuk kembali ke akun admin.</p>
                {!token && (
                  <p className="form-error" role="status">
                    Tautan pemulihan tidak ditemukan. Minta tautan baru melalui halaman lupa password.
                  </p>
                )}
                <form onSubmit={submit} noValidate>
                  <label htmlFor="reset-password">Password baru</label>
                  <input
                    id="reset-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Buat password baru"
                    autoComplete="new-password"
                    minLength={10}
                    maxLength={72}
                    required
                  />
                  <p className="helper register-helper">Minimal 10 karakter, dengan huruf besar, huruf kecil, angka, dan simbol.</p>
                  <label htmlFor="reset-confirm-password">Ulangi password baru</label>
                  <input
                    id="reset-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Ulangi password baru"
                    autoComplete="new-password"
                    minLength={10}
                    maxLength={72}
                    required
                  />
                  {error && <p className="form-error" role="alert">{error}</p>}
                  <button className="button button-primary login-submit" disabled={busy || !token}>
                    {busy ? <><LoaderCircle className="spin" size={16} /> Memperbarui...</> : <>Simpan password <ArrowRight size={16} /></>}
                  </button>
                </form>
                {!token && <p className="reset-request-link"><Link href="/admin/lupa-password">Minta tautan pemulihan baru</Link></p>}
              </>
            )}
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
