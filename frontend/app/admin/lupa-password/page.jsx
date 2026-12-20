"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, LoaderCircle, Mail } from "lucide-react";
import { Brand } from "@/components/Header";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const value = email.trim();
    if (!value) {
      setError("Masukkan email admin yang terdaftar.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Periksa kembali format email.");
      return;
    }
    setBusy(true);
    setError("");
    // Mock UX only. PRD saat ini belum menetapkan endpoint pemulihan password.
    await new Promise((resolve) => setTimeout(resolve, 650));
    setBusy(false);
    setSent(true);
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-visual-top">
          <Brand />
          <span>ASISTEN LATIHAN · PROTOTYPE</span>
        </div>
        <div className="login-visual-bottom">
          <span className="red-rule" />
          <h1>STRONGER<br />STARTS HERE.</h1>
          <p>Alat tertata. Latihan lebih terarah.<br />Satu langkah lebih dekat ke versi terbaikmu.</p>
        </div>
        <small>FORZA GYM&nbsp; / &nbsp;BABARSARI</small>
      </section>

      <section className="login-form-side">
        <div className="login-form-wrap">
          <span className="eyebrow">AREA ADMIN&nbsp; / &nbsp;PEMULIHAN AKUN</span>
          {!sent ? (
            <>
              <h2>Lupa password?</h2>
              <p>Masukkan email admin. Jika terdaftar, instruksi pemulihan akan dikirim.</p>
              <form onSubmit={submit} noValidate>
                <label htmlFor="recovery-email">Email admin</label>
                <input
                  id="recovery-email"
                  type="email"
                  value={email}
                  onChange={(event) => { setEmail(event.target.value); setError(""); }}
                  placeholder="admin@forza.demo"
                  autoComplete="email"
                  aria-invalid={!!error}
                />
                {error && <p className="form-error" role="alert">{error}</p>}
                <button className="button button-primary login-submit" disabled={busy}>
                  {busy ? <><LoaderCircle className="spin" size={16} />Mengirim...</> : <>Kirim <ArrowRight size={16} /></>}
                </button>
              </form>
              <div className="login-hint"><Mail size={15} /><p>Ini simulasi front end. Pengiriman email dan tautan reset baru berfungsi setelah endpoint backend tersedia.</p></div>
            </>
          ) : (
            <div className="recovery-success" role="status">
              <span className="recovery-icon"><CheckCircle2 size={25} /></span>
              <h2>Periksa email Anda.</h2>
              <p>Jika <strong>{email.trim()}</strong> terdaftar sebagai akun admin, instruksi pemulihan akan dikirim.</p>
              <button className="button button-secondary" onClick={() => setSent(false)} type="button">Kirim ulang instruksi</button>
            </div>
          )}
          <Link className="recovery-back" href="/admin/login">Kembali ke login</Link>
        </div>
        <small className="login-foot">Prototype mandiri • Bukan website operasional</small>
      </section>
    </main>
  );
}
