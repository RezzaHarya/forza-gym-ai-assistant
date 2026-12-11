import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleUserRound, LogOut, X } from "lucide-react";
import { checkSession } from "@/services/auth";

export function Brand({ compact = false }) {
  return (
    <Link
      href="/latihan"
      className={`brand ${compact ? "brand-compact" : ""}`}
      aria-label="Forza GYM — halaman latihan"
    >
      <span className="brand-wordmark">
        <strong>FORZA</strong>
        <small>GYM</small>
      </span>
    </Link>
  );
}

export function PublicHeader() {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand />
        <span className="topbar-divider" aria-hidden="true" />
        <span className="topbar-title">Asisten latihan</span>

        <nav className="topbar-nav" aria-label="Navigasi utama">
          <span className="new-member">MEMBER </span>
        </nav>
      </div>
    </header>
  );
}

export function AdminHeader({ onLogout }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const profileRef = useRef(null);

  useEffect(() => {
    checkSession().then(setCurrentAdmin).catch(() => {});
    function closeOnOutsideClick(event) {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-inner admin-topbar">
        <Brand />
        <span className="topbar-divider" aria-hidden="true" />
        <span className="admin-nav-active">Inventaris alat</span>

        <nav className="topbar-nav" aria-label="Navigasi admin">
          <Link className="button button-area small" href="/latihan">
            Lihat halaman member
          </Link>
          <div className="profile-menu" ref={profileRef}>
            <button
              className="profile-trigger"
              type="button"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              onClick={() => setProfileOpen((open) => !open)}
            >
              <CircleUserRound size={19} />
              <span>
                <b>ADMIN</b>
                <small>Forza GYM</small>
              </span>
              <ChevronDown
                size={15}
                className={profileOpen ? "chevron-open" : ""}
              />
            </button>
            {profileOpen && (
              <div className="profile-dropdown" role="menu">
                <div className="profile-summary">
                  <b>{currentAdmin?.username || "Admin"}</b>
                  <span>{currentAdmin?.email || "Akun admin"}</span>
                  <small>Role: {currentAdmin?.role || "ADMIN"}</small>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    setShowProfile(true);
                  }}
                >
                  Lihat data diri
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="profile-logout"
                  onClick={onLogout}
                >
                  <LogOut size={15} /> Keluar
                </button>
              </div>
            )}
          </div>
        </nav>
      </div>
      {showProfile && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowProfile(false);
          }}
        >
          <section
            className="confirm-modal account-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-title"
          >
            <button
              className="modal-close"
              type="button"
              onClick={() => setShowProfile(false)}
              aria-label="Tutup data diri"
            >
              <X size={18} />
            </button>
            <span className="modal-icon"><CircleUserRound size={20} /></span>
            <h2 id="account-title">Data akun</h2>
            <p className="account-intro">Informasi akun administrator yang sedang digunakan.</p>
            <dl className="account-details">
              <div><dt>Username</dt><dd>{currentAdmin?.username || "—"}</dd></div>
              <div><dt>Email</dt><dd>{currentAdmin?.email || "—"}</dd></div>
              <div><dt>Role</dt><dd>{currentAdmin?.role || "ADMIN"}</dd></div>
            </dl>
            <button className="button button-primary account-close" type="button" onClick={() => setShowProfile(false)}>Selesai</button>
          </section>
        </div>
      )}
    </header>
  );
}
