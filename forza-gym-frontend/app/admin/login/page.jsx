"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Dumbbell, LoaderCircle, LockKeyhole } from "lucide-react";
import { Brand } from "@/components/Header";
import { login } from "@/services/auth";

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    setRegistered(new URLSearchParams(window.location.search).get("registered") === "1");
  }, []);
  useEffect(() => {
    const updateHeader = () => setScrolled(window.scrollY > 12);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setInvalid(true);
      setError("Email/username dan kata sandi wajib diisi.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await login(identifier, password);
      window.location.href = "/admin/alat";
    } catch {
      setError("Email/username atau kata sandi tidak sesuai.");
      setPassword("");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header className={`login-header${scrolled ? " is-scrolled" : ""}`}>
        <div className="login-header-inner">
          <Brand />
          <Link className="login-header-back button-area" href="/latihan">
            Kembali ke halaman member
          </Link>
        </div>
      </header>
      <main className="login-page">
        <section className="login-visual">
          <div className="login-visual-bottom">
            <span className="login-visual-kicker">ASISTEN LATIHAN · ADMIN</span>
            <span className="red-rule" />
            <h1>
              STRONGER
              <br />
              STARTS HERE.
            </h1>
            <p>
              Alat tertata. Latihan lebih terarah.
              <br />
              Satu langkah lebih dekat ke versi terbaikmu.
            </p>
          </div>
          <small>FORZA GYM&nbsp; / &nbsp;BABARSARI</small>
          <div className="visual-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </section>
        <section className="login-form-side">
          <div className="login-form-wrap">
            <h2>
              Selamat datang
              <br />
              kembali.
            </h2>
            <p>Masuk untuk mengelola data alat Forza GYM.</p>
            {registered && (
              <p className="form-success" role="status">
                Pendaftaran berhasil. Silakan masuk dengan email dan password yang baru dibuat.
              </p>
            )}
            <form onSubmit={submit} noValidate>
              <label htmlFor="identifier">Email atau username</label>
              <input
                id="identifier"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setInvalid(false);
                }}
                placeholder="Masukkan email atau username"
                autoComplete="username"
                aria-invalid={invalid && !identifier.trim()}
              />
              <label htmlFor="password">Kata sandi</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setInvalid(false);
                }}
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
                aria-invalid={invalid && !password}
              />
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <div className="forgot-link-row">
                <Link href="/admin/lupa-password">Lupa password?</Link>
              </div>
              <button
                className="button button-primary login-submit"
                disabled={busy}
              >
                {busy ? (
                  <>
                    <LoaderCircle className="spin" size={16} />
                    Memeriksa...
                  </>
                ) : (
                  <>
                    Masuk <ArrowRight size={16} />
                  </>
                )}
              </button>
              <p className="register-prompt">
                Belum punya akun? <Link href="/admin/daftar">Daftar akun</Link>
              </p>
            </form>
            <div className="login-hint">
              <LockKeyhole size={15} />
              <p>
                Khusus admin Forza GYM.
                <br />
                Member dapat langsung membuat menu latihan tanpa login.
              </p>
            </div>
          </div>
          <span className="login-deco">
            <Dumbbell size={150} />
          </span>
        </section>
        <footer className="site-footer login-site-footer">
          <Brand compact />
          <small>FORZA GYM · AKSES ADMIN</small>
        </footer>
      </main>
    </>
  );
}
