import Link from "next/link";
import { ArrowRight, Dumbbell, ShieldCheck } from "lucide-react";
import { PublicHeader } from "@/components/Header";
import InteractiveLandingHero from "@/components/InteractiveLandingHero";
import SiteFooter from "@/components/SiteFooter";

const areas = [
  {
    href: "/latihan",
    label: "UNTUK MEMBER",
    title: "Area member",
    description:
      "Lihat alat yang tersedia dan susun rekomendasi menu latihan sesuai fokusmu.",
    action: "Mulai latihan",
    Icon: Dumbbell,
    className: "member-choice",
  },
  {
    href: "/admin/login",
    label: "UNTUK PENGELOLA",
    title: "Area admin",
    description:
      "Kelola inventaris alat gym dan pastikan data yang dipakai tetap sesuai.",
    action: "Masuk sebagai admin",
    Icon: ShieldCheck,
    className: "admin-choice",
  },
];

export default function Home() {
  return (
    <>
      <PublicHeader landing />
      <main className="landing-shell">
        <div id="home" className="landing-anchor">
          <InteractiveLandingHero />
        </div>

        <section className="landing-area-section" aria-labelledby="area-title">
          <div className="landing-section-heading">
            <div>
              <span className="landing-eyebrow">PILIH AREA</span>
              <h2 id="area-title">Kamu ingin melanjutkan sebagai siapa?</h2>
            </div>
            <p>Pilih salah satu untuk melanjutkan.</p>
          </div>

          <div className="landing-area-grid">
            {areas.map(({ href, label, title, description, action, Icon, className }) => (
              <Link className={`landing-area-card ${className}`} href={href} key={href}>
                <span className="landing-area-icon">
                  <Icon size={23} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="landing-area-label">{label}</span>
                <strong className="landing-area-title">{title}</strong>
                <span className="landing-area-description">{description}</span>
                <span className="landing-area-action">
                  {action} <ArrowRight size={16} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section id="about-us" className="landing-about-section" aria-labelledby="about-title">
          <div className="landing-about-copy">
            <span className="landing-eyebrow">ABOUT US</span>
            <h2 id="about-title">Asisten latihan yang mengenal alat di Forza GYM.</h2>
            <p>
              Forza GYM menyediakan asisten latihan berbasis AI untuk membantu member menyusun ide menu sesuai fokus otot dan alat yang tersedia. Pilih fokus latihan, tulis kebutuhanmu, lalu gunakan rekomendasi sebagai panduan awal saat berlatih.
            </p>
            <p className="landing-about-note">Rekomendasi bersifat umum dan tidak menggantikan arahan personal trainer.</p>
          </div>
          <div className="landing-about-points" aria-label="Fitur asisten latihan">
            <article><span>01</span><div><strong>Pilih fokus latihan</strong><small>Tentukan kelompok otot atau kebutuhan latihanmu.</small></div></article>
            <article><span>02</span><div><strong>Sesuaikan dengan alat</strong><small>Gerakan merujuk pada inventaris Forza GYM.</small></div></article>
            <article><span>03</span><div><strong>Mulai dengan terarah</strong><small>Gunakan menu sebagai panduan, lalu utamakan teknik yang aman.</small></div></article>
          </div>
        </section>

        <section id="location" className="landing-location-section" aria-labelledby="location-title">
          <div className="landing-section-heading">
            <div>
              <span className="landing-eyebrow">LOCATION</span>
              <h2 id="location-title">Temukan Forza GYM</h2>
            </div>
            <p>Kunjungi gym kami di area Babarsari, Yogyakarta.</p>
          </div>
          <div className="landing-location-card">
            <div className="landing-map-frame">
              <iframe
                title="Peta lokasi FORZA GYM Babarsari"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3953.1579353395327!2d110.41153279999999!3d-7.7730719!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e7a5900271da937%3A0x42a9a6d67628e7f8!2sFORZA%20GYM!5e0!3m2!1sen!2sid!4v1798331161606!5m2!1sen!2sid"
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            <div className="landing-location-copy">
              <span className="landing-location-pin" aria-hidden="true">⌖</span>
              <span className="landing-eyebrow">FORZA GYM · BABARSARI</span>
              <h3>Latihan lebih dekat.</h3>
              <p>Komplek Ruko Babarsari, Jl. Babarsari, Kledokan, Caturtunggal, Kec. Depok, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55281</p>
              <a href="https://www.google.com/maps/search/?api=1&query=FORZA+GYM+Babarsari" target="_blank" rel="noreferrer">
                Buka di Google Maps <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        <SiteFooter />
      </main>
    </>
  );
}
