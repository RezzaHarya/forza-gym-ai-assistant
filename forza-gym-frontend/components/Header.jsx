import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleUserRound, LogOut, X } from "lucide-react";
import { checkSession, updateAdminUsername } from "@/services/auth";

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
  const [usernameDraft, setUsernameDraft] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    checkSession().then((admin) => {
      setCurrentAdmin(admin);
      setUsernameDraft(admin?.username || "");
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
                <small>{currentAdmin?.username || "Forza GYM"}</small>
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
                    setUsernameDraft(currentAdmin?.username || "");
                    setProfileError("");
                    setProfileMessage("");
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
              aria-label="Tutup edit profil"
            >
              <X size={18} />
            </button>
            <span className="modal-icon"><CircleUserRound size={20} /></span>
            <h2 id="account-title">Edit profil</h2>
            <p className="account-intro">Ubah username admin. Perubahan disimpan ke akun dan database, dan username baru dapat digunakan untuk login.</p>
            <form
              className="profile-display-form"
              onSubmit={async (event) => {
                event.preventDefault();
                setSavingProfile(true);
                setProfileError("");
                setProfileMessage("");
                try {
                  const updatedAdmin = await updateAdminUsername(usernameDraft.trim());
                  setCurrentAdmin(updatedAdmin);
                  setUsernameDraft(updatedAdmin.username);
                  setProfileMessage("Username berhasil disimpan ke database.");
                } catch (error) {
                  setProfileError(error.response?.data?.error?.message || error.response?.data?.message || "Username gagal disimpan. Periksa koneksi, lalu coba lagi.");
                } finally {
                  setSavingProfile(false);
                }
              }}
            >
              <label>
                Username untuk login
                <input
                  type="text"
                  minLength={3}
                  maxLength={40}
                  pattern="[A-Za-z0-9][A-Za-z0-9_.-]*"
                  required
                  autoComplete="username"
                  value={usernameDraft}
                  onChange={(event) => setUsernameDraft(event.target.value)}
                  placeholder="Masukkan username baru"
                />
              </label>
              <p className="profile-username-hint">Gunakan 3–40 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.</p>
              {profileError && <p className="profile-form-error" role="alert">{profileError}</p>}
              {profileMessage && <p className="profile-form-success" role="status">{profileMessage}</p>}
              <dl className="account-details">
                <div><dt>Email</dt><dd>{currentAdmin?.email || "—"}</dd></div>
                <div><dt>Role</dt><dd>{currentAdmin?.role || "ADMIN"}</dd></div>
              </dl>
              <button className="button button-primary account-close" type="submit" disabled={savingProfile}>
                {savingProfile ? "Menyimpan..." : "Simpan perubahan"}
              </button>
            </form>
          </section>
        </div>
      )}
    </header>
  );
}