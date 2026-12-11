"use client";

import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Brand } from "@/components/Header";

export default function ForgotPasswordPage() {
  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-visual-top">
          <Brand />
          <span>ASISTEN LATIHAN · ADMIN</span>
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
          <LockKeyhole size={22} />
          <h2>Pemulihan belum tersedia.</h2>
          <p>Fitur kirim tautan reset password belum terhubung ke backend. Hubungi pengelola Forza GYM untuk mengatur ulang akun.</p>
          <Link className="recovery-back" href="/admin/login">Kembali ke login</Link>
        </div>
        <small className="login-foot">FORZA GYM · AKSES ADMIN</small>
      </section>
    </main>
  );
}
