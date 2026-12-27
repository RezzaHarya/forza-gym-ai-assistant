"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Dumbbell, X, PanelLeftClose, PanelLeftOpen, LayoutDashboard, ArrowRight } from "lucide-react";
import { AdminHeader } from "@/components/Header";

const items = [
  { href: "/admin/admins", label: "Manajemen admin", icon: ShieldCheck, key: "admins" },
  { href: "/admin/alat", label: "Inventaris alat", icon: Dumbbell, key: "equipment" },
];

export function AdminDashboard({ active, onLogout, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setCollapsed(localStorage.getItem("forza-admin-sidebar-collapsed") === "true");
  }, []);

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      localStorage.setItem("forza-admin-sidebar-collapsed", String(next));
      return next;
    });
  }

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
      <div className={`admin-dashboard-layout${collapsed ? " is-collapsed" : ""}`}>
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
              className="admin-sidebar-collapse"
              aria-label={collapsed ? "Perlihatkan sidebar penuh" : "Ciutkan sidebar"}
              title={collapsed ? "Perlihatkan sidebar penuh" : "Ciutkan sidebar"}
              onClick={toggleCollapsed}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
            <button
              type="button"
              className="admin-sidebar-close"
              aria-label="Tutup menu admin"
              onClick={() => setMenuOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          <Link
            href="/admin"
            className={`admin-sidebar-dashboard-link${active === "dashboard" ? " is-active" : ""}`}
            aria-label="Dashboard admin"
            title={collapsed ? "Dashboard admin" : undefined}
            aria-current={active === "dashboard" ? "page" : undefined}
          >
            <LayoutDashboard size={18} strokeWidth={1.9} />
            <span>Dashboard admin</span>
          </Link>
          <p className="admin-sidebar-label">PENGELOLAAN</p>
          <nav className="admin-sidebar-nav">
            {items.map(({ href, label, icon: Icon, key }) => (
              <Link
                key={key}
                href={href}
                className={`admin-sidebar-link${active === key ? " is-active" : ""}`}
                aria-current={active === key ? "page" : undefined}
                title={collapsed ? label : undefined}
              >
                <Icon size={18} strokeWidth={1.9} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <p className="admin-sidebar-label admin-sidebar-member-label">AREA MEMBER</p>
          <Link
            href="/latihan"
            className="admin-sidebar-member-link"
            title={collapsed ? "Halaman member" : undefined}
          >
            <ArrowRight size={18} strokeWidth={1.9} />
            <span>Halaman member</span>
          </Link>
        </aside>
        <div className="admin-dashboard-main">{children}</div>
      </div>
    </>
  );
}
