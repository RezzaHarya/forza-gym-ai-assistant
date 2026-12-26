"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Dumbbell, X } from "lucide-react";
import { AdminHeader } from "@/components/Header";

const items = [
  { href: "/admin/admins", label: "Manajemen admin", icon: ShieldCheck, key: "admins" },
  { href: "/admin/alat", label: "Inventaris alat", icon: Dumbbell, key: "equipment" },
];

export function AdminDashboard({ active, onLogout, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  return (
    <>
      <AdminHeader
        onLogout={onLogout}
        menuOpen={menuOpen}
        onMenuToggle={() => setMenuOpen((open) => !open)}
      />
      <div className="admin-dashboard-layout">
        <button
          type="button"
          className={`admin-sidebar-backdrop${menuOpen ? " is-visible" : ""}`}
          aria-label="Tutup menu admin"
          tabIndex={menuOpen ? 0 : -1}
          onClick={() => setMenuOpen(false)}
        />
        <aside
          className={`admin-sidebar${menuOpen ? " is-open" : ""}`}
          id="admin-sidebar"
          aria-label="Menu dashboard admin"
        >
          <div className="admin-sidebar-heading">
            <div>
              <span>WORKSPACE</span>
              <strong>Forza GYM</strong>
            </div>
            <button
              type="button"
              className="admin-sidebar-close"
              aria-label="Tutup menu admin"
              onClick={() => setMenuOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          <p className="admin-sidebar-label">PENGELOLAAN</p>
          <nav className="admin-sidebar-nav">
            {items.map(({ href, label, icon: Icon, key }) => (
              <Link
                key={key}
                href={href}
                className={`admin-sidebar-link${active === key ? " is-active" : ""}`}
                aria-current={active === key ? "page" : undefined}
              >
                <Icon size={18} strokeWidth={1.9} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
        </aside>
        <div className="admin-dashboard-main">{children}</div>
      </div>
    </>
  );
}
