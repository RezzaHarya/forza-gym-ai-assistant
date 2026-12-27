import { Brand } from "@/components/Header";
import { ArrowUpRight, Instagram, MapPin, MessageCircle } from "lucide-react";

export default function SiteFooter() {
  return (
    <footer id="contact" className="site-footer landing-site-footer">
      <div className="landing-footer-main">
        <div className="landing-footer-brand-column">
          <Brand compact />
          <p>Latihan lebih terarah, mulai dari sini.</p>
          <span>Forza GYM · Asisten latihan</span>
        </div>
        <div className="landing-footer-contact">
          <span className="landing-footer-eyebrow">HUBUNGI KAMI</span>
          <h2>Siap mulai latihan?</h2>
          <p className="landing-footer-address">
            <MapPin size={18} aria-hidden="true" />
            <span>Komplek Ruko Babarsari, Jl. Babarsari, Kledokan, Caturtunggal, Kec. Depok, Kabupaten Sleman, Daerah Istimewa Yogyakarta 55281</span>
          </p>
          <div className="landing-footer-socials">
            <a href="https://wa.me/6282134972797" target="_blank" rel="noreferrer">
              <MessageCircle size={18} aria-hidden="true" />
              <span><small>WHATSAPP</small><strong>+62 821-3497-2797</strong></span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            <a href="https://www.instagram.com/forzagym.yk/" target="_blank" rel="noreferrer">
              <Instagram size={18} aria-hidden="true" />
              <span><small>INSTAGRAM</small><strong>@forzagym.yk</strong></span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
      <div className="landing-footer-bottom">
        <span>© {new Date().getFullYear()} Forza GYM. Semua hak dilindungi.</span>
        <a href="#home">Kembali ke atas <ArrowUpRight size={14} aria-hidden="true" /></a>
      </div>
    </footer>
  );
}
