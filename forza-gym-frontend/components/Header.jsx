"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CircleUserRound, LogOut, Menu, X } from "lucide-react";
import { checkSession } from "@/services/auth";

export function Brand({ compact = false }) {
  return (
    <Link
      href="/"
      className={`brand ${compact ? "brand-compact" : ""}`}
      aria-label="Forza GYM — halaman utama"
    >
      <span className="brand-wordmark">
        <strong>FORZA</strong>
        <small>GYM</small>
      </span>
    </Link>
  );
}

export function PublicHeader({ landing = false }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className={`topbar${landing ? " landing-site-topbar" : ""}`}>
      <div className="topbar-inner">
        <Brand />
        <span className="topbar-divider" aria-hidden="true" />
        <span className="topbar-title">Asisten latihan</span>

        <nav className="topbar-nav" aria-label="Navigasi utama">
          {landing ? (
            <>
              <div className={`landing-nav-links${menuOpen ? " is-open" : ""}`}>
                <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
                <a href="#about-us" onClick={() => setMenuOpen(false)}>About Us</a>
                <a href="#location" onClick={() => setMenuOpen(false)}>Location</a>
                <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
                <a
                  className="landing-nav-membership"
                  href="https://forzagymyk.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                >
                  Join Us / Membership
                </a>
              </div>
              <button
                className="landing-nav-toggle"
                type="button"
                aria-label={menuOpen ? "Tutup navigasi" : "Buka navigasi"}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </>
          ) : (
            <span className="new-member">MEMBER</span>
          )}
        </nav>
      </div>
    </header>
  );
}

export function AdminHeader({ onLogout, menuOpen = false, onMenuToggle }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [profileDisplay, setProfileDisplay] = useState({});
  const [profileDraft, setProfileDraft] = useState({ displayName: "", displayUsername: "", displayEmail: "" });
  const [profileSaved, setProfileSaved] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    checkSession().then((admin) => {
      setCurrentAdmin(admin);
      try {
        const saved = JSON.parse(localStorage.getItem(`forza-admin-profile-${admin.id}`) || "{}");
        setProfileDisplay(saved);
      } catch {
        setProfileDisplay({});
      }
    }).catch(() => {});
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

        <nav className="topbar-nav" aria-label="Navigasi admin">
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
              </span>
            </button>
            {profileOpen && (
              <div className="profile-dropdown" role="menu">
                <div className="profile-summary">
                  <b>{profileDisplay.displayName || currentAdmin?.username || "Admin"}</b>
                  <span>{profileDisplay.displayEmail || currentAdmin?.email || "Akun admin"}</span>
                  <small>Username: {profileDisplay.displayUsername || currentAdmin?.username || "—"}</small>
                  <small>Role: {currentAdmin?.role || "ADMIN"}</small>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    setProfileDraft({
                      displayName: profileDisplay.displayName || currentAdmin?.username || "",
                      displayUsername: profileDisplay.displayUsername || currentAdmin?.username || "",
                      displayEmail: profileDisplay.displayEmail || currentAdmin?.email || "",
                    });
                    setProfileSaved(false);
                    setShowProfile(true);
                  }}
                >
                  Edit profil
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
          <button
            className="admin-menu-toggle"
            type="button"
            aria-label={menuOpen ? "Tutup menu admin" : "Buka menu admin"}
            aria-expanded={menuOpen}
            aria-controls="admin-sidebar"
            onClick={onMenuToggle}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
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
            <h2 id="account-title">Edit profil</h2>
            <p className="account-intro">Ubah nama, username, dan email yang tampil di profil pada browser ini. Data login dan database tidak berubah.</p>
            <form className="profile-display-form" onSubmit={(event) => {
              event.preventDefault();
              const nextProfile = {
                displayName: profileDraft.displayName.trim(),
                displayUsername: profileDraft.displayUsername.trim(),
                displayEmail: profileDraft.displayEmail.trim(),
              };
              localStorage.setItem(`forza-admin-profile-${currentAdmin?.id || "current"}`, JSON.stringify(nextProfile));
              setProfileDisplay(nextProfile);
              setProfileSaved(true);
            }}>
              <label>Nama tampilan<input required maxLength={60} value={profileDraft.displayName} onChange={(event) => setProfileDraft({ ...profileDraft, displayName: event.target.value })} /></label>
              <label>Username tampilan<input required maxLength={40} value={profileDraft.displayUsername} onChange={(event) => setProfileDraft({ ...profileDraft, displayUsername: event.target.value })} /></label>
              <label>Email tampilan<input type="email" required maxLength={120} value={profileDraft.displayEmail} onChange={(event) => setProfileDraft({ ...profileDraft, displayEmail: event.target.value })} /></label>
              <dl className="account-details">
                <div><dt>Role akun</dt><dd>{currentAdmin?.role || "ADMIN"}</dd></div>
              </dl>
              {profileSaved && <p className="profile-form-success" role="status">Profil tampilan tersimpan di browser ini.</p>}
              <button className="button button-primary account-close" type="submit">Simpan profil</button>
            </form>
          </section>
        </div>
      )}
    </header>
  );
}
