"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Dumbbell, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { Brand } from "@/components/Header";
import { login } from "@/services/auth";

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000").replace(/\/+$/, "");

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [ssoNotice, setSsoNotice] = useState("");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRegistered(params.get("registered") === "1");
    const ssoStatus = params.get("sso");
    if (ssoStatus === "not_allowlisted") {
      setSsoNotice("Email Google ini belum masuk daftar SSO admin di server.");
    } else if (ssoStatus === "admin_not_found") {
      setSsoNotice("Email ini diizinkan untuk SSO, tetapi tidak ditemukan sebagai ADMIN di database backend. Periksa koneksi database backend.");
    } else if (ssoStatus === "unavailable") {
      setSsoNotice("Login Google belum dikonfigurasi. Hubungi pengelola aplikasi.");
    } else if (ssoStatus === "failed") {
      setSsoNotice("Login Google gagal. Silakan coba lagi.");
    }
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
    } catch (e) {
      const status = e.response?.status;
      const code = e.response?.data?.code;
      if (status === 403 && (code === "CSRF_INVALID" || code === "ORIGIN_NOT_ALLOWED")) {
        setError("Sesi keamanan browser tidak terbaca. Muat ulang halaman lalu coba lagi.");
      } else {
        setError("Email/username atau kata sandi tidak sesuai.");
      }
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
            {ssoNotice && (
              <p className="form-error" role="alert">
                {ssoNotice}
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
              <div className="login-password-field">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setInvalid(false);
                  }}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  aria-invalid={invalid && !password}
                />
                <button
                  className="login-password-toggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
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
              <div className="login-sso-divider" aria-hidden="true">
                <span />
                <small>atau</small>
                <span />
              </div>
              <a
                className="login-google-button"
                href={`${apiBaseUrl}/api/v1/auth/google`}
              >
                <svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.73 7.18l7.66 5.94c4.47-4.13 7.11-10.22 7.11-17.59Z" />
                  <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.66-5.94c-2.13 1.44-4.85 2.3-8.24 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
                </svg>
                Masuk dengan Google
              </a>
              <p className="register-prompt">
                Perlu akses admin? Hubungi administrator untuk dibuatkan akun.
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
