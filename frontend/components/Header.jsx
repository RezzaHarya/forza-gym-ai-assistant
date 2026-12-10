import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleUserRound, LogOut, UserPlus, LoaderCircle, Check, X } from "lucide-react";
import { checkSession, createAdminAccount, getAdminAccounts } from "@/services/auth";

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
  const [showAdminManager, setShowAdminManager] = useState(false);
  const [currentAdmin, setCurrentAdmin] = useState({ name: "Administrator", email: "admin@forza.demo", username: "admin", role: "ADMIN" });
  const [accounts, setAccounts] = useState([]);
  const [accountForm, setAccountForm] = useState({ name: "", username: "", email: "", password: "" });
  const [accountError, setAccountError] = useState("");
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountNotice, setAccountNotice] = useState("");
  const profileRef = useRef(null);

  useEffect(() => {
    checkSession().then((account) => {
      if (account) setCurrentAdmin(account);
    }).catch(() => {});
    getAdminAccounts().then(setAccounts).catch(() => {});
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

  async function openAdminManager() {
    setProfileOpen(false);
    setAccountError("");
    setAccountNotice("");
    setAccountForm({ name: "", username: "", email: "", password: "" });
    try { setAccounts(await getAdminAccounts()); } catch (error) { setAccountError(error.message); }
    setShowAdminManager(true);
  }

  async function submitAdminAccount(event) {
    event.preventDefault();
    const values = Object.fromEntries(Object.entries(accountForm).map(([key, value]) => [key, value.trim()]));
    if (Object.values(values).some((value) => !value)) {
      setAccountError("Semua kolom wajib diisi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      setAccountError("Masukkan alamat email yang valid.");
      return;
    }
    if (values.password.length < 8) {
      setAccountError("Password minimal 8 karakter.");
      return;
    }
    setAccountBusy(true);
    setAccountError("");
    try {
      await createAdminAccount(values);
      setAccounts(await getAdminAccounts());
      setAccountForm({ name: "", username: "", email: "", password: "" });
      setAccountNotice("Akun admin berhasil ditambahkan dan dapat digunakan untuk login demo.");
    } catch (error) {
      setAccountError(error.message || "Akun belum berhasil ditambahkan.");
    } finally {
      setAccountBusy(false);
    }
  }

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
                  <b>{currentAdmin.name || "Administrator"}</b>
                  <span>{currentAdmin.email || "admin@forza.demo"}</span>
                  <small>Role: {currentAdmin.role || "ADMIN"}</small>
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
                <button type="button" role="menuitem" onClick={openAdminManager}>
                  <UserPlus size={15} /> Tambah akun admin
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
              <div><dt>Nama akun</dt><dd>{currentAdmin.name || "Administrator"}</dd></div>
              <div><dt>Username</dt><dd>{currentAdmin.username || "admin"}</dd></div>
              <div><dt>Email</dt><dd>{currentAdmin.email || "admin@forza.demo"}</dd></div>
              <div><dt>Role</dt><dd>{currentAdmin.role || "ADMIN"}</dd></div>
            </dl>
            <button className="button button-primary account-close" type="button" onClick={() => setShowProfile(false)}>Selesai</button>
          </section>
        </div>
      )}
      {showAdminManager && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAdminManager(false); }}>
          <section className="confirm-modal admin-manager-modal" role="dialog" aria-modal="true" aria-labelledby="admin-manager-title">
            <button className="modal-close" type="button" onClick={() => setShowAdminManager(false)} aria-label="Tutup"><X size={18}/></button>
            <span className="modal-icon"><UserPlus size={20}/></span>
            <h2 id="admin-manager-title">Kelola akun admin</h2>
            <p className="account-intro">Tambah akun administrator untuk demo front end. Password disimpan lokal hanya pada mode mock.</p>
            <div className="admin-account-list">
              <strong>Akun admin ({accounts.length})</strong>
              {accounts.map((account) => <div key={account.id}><span>{account.name}<small>{account.username} · {account.email}</small></span><b>ADMIN</b></div>)}
            </div>
            <form className="admin-account-form" onSubmit={submitAdminAccount} noValidate>
              <label htmlFor="new-admin-name">Nama</label>
              <input id="new-admin-name" value={accountForm.name} onChange={(event) => setAccountForm({...accountForm, name: event.target.value})} placeholder="Nama administrator" />
              <label htmlFor="new-admin-username">Username</label>
              <input id="new-admin-username" value={accountForm.username} onChange={(event) => setAccountForm({...accountForm, username: event.target.value})} placeholder="username" autoComplete="off" />
              <label htmlFor="new-admin-email">Email</label>
              <input id="new-admin-email" type="email" value={accountForm.email} onChange={(event) => setAccountForm({...accountForm, email: event.target.value})} placeholder="nama@forza.demo" autoComplete="off" />
              <label htmlFor="new-admin-password">Password sementara</label>
              <input id="new-admin-password" type="password" value={accountForm.password} onChange={(event) => setAccountForm({...accountForm, password: event.target.value})} placeholder="Minimal 8 karakter" autoComplete="new-password" />
              {accountError && <p className="form-error" role="alert">{accountError}</p>}
              {accountNotice && <p className="account-notice" role="status"><Check size={15}/>{accountNotice}</p>}
              <button className="button button-primary account-close" disabled={accountBusy}>
                {accountBusy ? <><LoaderCircle className="spin" size={16}/>Menyimpan...</> : <><UserPlus size={16}/> Tambah akun admin</>}
              </button>
            </form>
            <small className="mock-account-warning">Akun demo tersimpan di browser ini. Backend belum memiliki endpoint manajemen akun admin.</small>
          </section>
        </div>
      )}
    </header>
  );
}
