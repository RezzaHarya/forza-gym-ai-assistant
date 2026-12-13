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
  const [profileSettings, setProfileSettings] = useState({ displayName: "Forza GYM", displayEmail: "" });
  const [profileDraft, setProfileDraft] = useState({ displayName: "Forza GYM", displayEmail: "" });
  const profileRef = useRef(null);

  useEffect(() => {
    try {
      const savedProfile = window.localStorage.getItem("forza-admin-profile-display");
      if (savedProfile) {
        const parsedProfile = JSON.parse(savedProfile);
        const nextProfile = {
          displayName: typeof parsedProfile.displayName === "string" ? parsedProfile.displayName : "Forza GYM",
          displayEmail: typeof parsedProfile.displayEmail === "string" ? parsedProfile.displayEmail : "",
        };
        setProfileSettings(nextProfile);
        setProfileDraft(nextProfile);
      }
    } catch {
      // Ignore invalid or unavailable local browser storage.
    }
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
                  <small>{profileSettings.displayName || "Forza GYM"}</small>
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
                  <span>{profileSettings.displayEmail || currentAdmin?.email || "Akun admin"}</span>
                  <small>Role: {currentAdmin?.role || "ADMIN"}</small>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    setProfileDraft({
                      displayName: profileSettings.displayName || "Forza GYM",
                      displayEmail: profileSettings.displayEmail || currentAdmin?.email || "",
                    });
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
            <h2 id="account-title">Edit profil</h2>
            <p className="account-intro">Atur tampilan profil di browser ini. Perubahan tidak mengubah akun login atau database.</p>
            <form
              className="profile-display-form"
              onSubmit={(event) => {
                event.preventDefault();
                const nextProfile = {
                  displayName: profileDraft.displayName.trim() || "Forza GYM",
                  displayEmail: profileDraft.displayEmail.trim(),
                };
                setProfileSettings(nextProfile);
                try {
                  window.localStorage.setItem("forza-admin-profile-display", JSON.stringify(nextProfile));
                } catch {
                  // The profile remains usable for this session if storage is unavailable.
                }
                setShowProfile(false);
              }}
            >
              <label>
                Nama tampilan
                <input
                  type="text"
                  maxLength={60}
                  value={profileDraft.displayName}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, displayName: event.target.value }))}
                  placeholder="Contoh: Forza GYM"
                />
              </label>
              <label>
                Email tampilan <span>(tidak mengubah email login)</span>
                <input
                  type="email"
                  maxLength={254}
                  value={profileDraft.displayEmail}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, displayEmail: event.target.value }))}
                  placeholder={currentAdmin?.email || "Email yang ditampilkan"}
                />
              </label>
              <dl className="account-details">
                <div><dt>Username</dt><dd>{currentAdmin?.username || "—"}</dd></div>
                <div><dt>Role</dt><dd>{currentAdmin?.role || "ADMIN"}</dd></div>
              </dl>
              <button className="button button-primary account-close" type="submit">Simpan tampilan profil</button>
            </form>
          </section>
        </div>
      )}
    </header>
  );
}
