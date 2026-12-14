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
        <InteractiveLandingHero />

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

        <SiteFooter />
      </main>
    </>
  );
}
