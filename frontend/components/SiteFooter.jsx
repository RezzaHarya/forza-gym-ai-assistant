import Link from "next/link";
import { Brand } from "@/components/Header";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <Brand compact />
      <Link className="footer-admin-button" href="/admin/login">
        Area admin
      </Link>
    </footer>
  );
}
