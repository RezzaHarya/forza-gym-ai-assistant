"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Sparkle,
  LoaderCircle,
  Check,
  RotateCcw,
} from "lucide-react";
import SiteFooter from "@/components/SiteFooter";
import { PublicHeader } from "@/components/Header";
import Safety from "@/components/Safety";
import { recommendWorkout } from "@/services/workout";
import { getEquipmentCatalog } from "@/services/equipment";

const chips = ["leg day untuk pemula", "upper body", "full body pemula"];
const steps = [
  "Tentukan fokusmu|Misalnya kaki, punggung, atau seluruh tubuh.",
  "Dapatkan menu yang sesuai|Gerakan dipilih berdasarkan alat tersedia.",
  "Mulai perlahan, utamakan teknik|Minta PT membantu saat mencoba alat baru.",
];
const muscleGroups = {
  LEGS: "Kaki",
  CHEST: "Dada",
  BACK: "Punggung",
  FULL_BODY: "Seluruh tubuh",
  CARDIO: "Kardio",
  QUADRICEPS: "Paha depan",
  LATS: "Latissimus (punggung samping)",
  SHOULDERS: "Bahu",
  BICEPS: "Bisep",
  TRICEPS: "Trisep",
};

function groupCatalog(equipments) {
  const grouped = new Map();
  for (const equipment of equipments) {
    const references = equipment.exercise_references || [];
    const entries = references.length
      ? references.map((exercise) => ({ equipment, exercise, key: exercise.muscle_group || equipment.muscle_group }))
      : [{ equipment, exercise: null, key: equipment.muscle_group }];
    for (const entry of entries) {
      if (!entry.key) continue;
      if (!grouped.has(entry.key)) grouped.set(entry.key, []);
      grouped.get(entry.key).push(entry);
    }
  }
  return [...grouped.entries()].sort(([a], [b]) => (muscleGroups[a] || a).localeCompare(muscleGroups[b] || b, "id"));
}

function WorkoutResult({ result, error, errorMessage, retryAfter, onRetry, onUseExample }) {
  if (error)
    return (
      <div className="result-card state-panel">
        <span className="eyebrow">
          {error === "429" ? "BATAS PERMINTAAN" : "LAYANAN BELUM TERSEDIA"}
        </span>
        <h2>
          {error === "429"
            ? "Tunggu sebentar dulu."
            : "Menu belum berhasil dibuat."}
        </h2>
        <p>
          {error === "429"
            ? "Batas permintaan tercapai. Coba lagi beberapa saat."
            : errorMessage || "AI sedang sibuk atau koneksi terganggu. Permintaanmu tetap tersimpan."}
        </p>
        <button
          className="button button-secondary"
          disabled={error === "429" && retryAfter > 0}
          onClick={onRetry}
        >
          <RotateCcw size={16} />{" "}
          {error === "429" && retryAfter > 0
            ? `Coba lagi dalam ${retryAfter} dtk`
            : "Coba lagi"}
        </button>
      </div>
    );
  if (result?.in_scope === false)
    return (
      <div className="result-card state-panel">
        <span className="eyebrow">DI LUAR TOPIK LATIHAN</span>
        <h2>Yuk, kembali fokus ke latihan.</h2>
        <p>{result.message}</p>
        <button className="button button-secondary" onClick={onUseExample}>
          Gunakan contoh leg day <ArrowRight size={16} />
        </button>
      </div>
    );
  if (!result)
    return (
      <div className="guide-card">
        <h2>Dari bingung jadi siap latihan.</h2>
        <div className="steps">
          {steps.map((s, i) => {
            const [title, copy] = s.split("|");
            return (
              <div className="step" key={title}>
                <b>0{i + 1}</b>
                <div>
                  <strong>{title}</strong>
                  <p>{copy}</p>
                </div>
              </div>
            );
          })}
        </div>
        <div className="guide-note">
          <Check size={14} />
          Tanpa login · Tanpa data pribadi
        </div>
      </div>
    );
  return (
    <article className="result-card">
      <div className="success-pill">
        <Check size={14} />
        Menu berhasil dibuat
      </div>
      <h2>{result.title}</h2>
      {result.summary && <p className="muted">{result.summary}</p>}
      <div className="result-meta">
        <span>{result.level || result.muscle_group_label || "Rekomendasi umum"}</span>
        {result.estimated_duration_minutes ? (
          <><i /> <span>±{result.estimated_duration_minutes} MENIT</span></>
        ) : null}
        <i /> <span>{result.exercise_count ?? result.exercises?.length ?? 0} GERAKAN</span>
      </div>
      {result.warm_up && (
        <section className="warmup">
          <small>01 / PEMANASAN</small>
          <p>
            {result.warm_up.duration_minutes ? `${result.warm_up.duration_minutes} menit · ` : ""}
            {Array.isArray(result.warm_up)
              ? result.warm_up.join(" ")
              : result.warm_up.instructions || result.warm_up}
          </p>
        </section>
      )}
      <div className="exercise-list">
        {result.exercises.map((e, i) => (
          <div className="exercise" key={e.name}>
            <b className="exercise-number">{String(i + 1).padStart(2, "0")}</b>
            <div className="exercise-copy">
              <strong>{e.name}</strong>
              <span>Alat: {e.equipment}</span>
              <small>
                Istirahat {e.rest_seconds} dtk · {e.notes}
              </small>
            </div>
            <span className="rep-pill">
              {e.sets} × {e.reps} repetisi
            </span>
          </div>
        ))}
      </div>
      {result.cool_down && (
        <p className="cooldown">
          PENDINGINAN{result.cool_down.duration_minutes ? ` / ${result.cool_down.duration_minutes} menit` : ""} ·{" "}
          {Array.isArray(result.cool_down)
            ? result.cool_down.join(" ")
            : result.cool_down.instructions || result.cool_down}
        </p>
      )}
    </article>
  );
}

export default function WorkoutPage() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [retryAfter, setRetryAfter] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const [equipment, setEquipment] = useState([]);
  const [catalogState, setCatalogState] = useState("loading");
  const [showAllGroups, setShowAllGroups] = useState(false);
  async function loadCatalog() {
    setCatalogState("loading");
    try {
      const rows = await getEquipmentCatalog();
      setEquipment(Array.isArray(rows) ? rows : []);
      setCatalogState("ready");
    } catch {
      setCatalogState("error");
    }
  }
  useEffect(() => { loadCatalog(); }, []);
  const catalogGroups = groupCatalog(equipment);
  const visibleCatalogGroups = showAllGroups ? catalogGroups : catalogGroups.slice(0, 3);
  useEffect(() => {
    if (retryAfter <= 0) return;
    const timer = setTimeout(
      () => setRetryAfter((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [retryAfter]);
  async function submit(value = prompt) {
    if (retryAfter > 0) return;
    const clean = value.trim();
    if (!clean) {
      setInvalid(true);
      document.getElementById("prompt")?.focus();
      return;
    }
    setInvalid(false);
    setPrompt(clean);
    setBusy(true);
    setError("");
    setErrorMessage("");
    setRetryAfter(0);
    setResult(null);
    try {
      setResult(await recommendWorkout(clean));
    } catch (e) {
      const limited = e.response?.status === 429;
      setError(
        limited
          ? "429"
          : e.code === "AI_UNAVAILABLE" || e.response?.status === 503
            ? "503"
            : "network",
      );
      const serverMessage =
        e.response?.data?.error?.message ||
        e.response?.data?.message ||
        (e.code === "ECONNABORTED"
          ? "Request melewati batas waktu. Coba lagi."
          : e.message);
      setErrorMessage(
        e.response?.status
          ? `HTTP ${e.response.status}: ${serverMessage}`
          : serverMessage,
      );
      if (limited)
        setRetryAfter(
          Math.max(1, Number(e.response?.headers?.["retry-after"]) || 5),
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PublicHeader />
      <main className="public-shell">
        <section className="hero">
          <div>
            <span className="eyebrow">YOUR FIRST REP STARTS HERE</span>
            <h1>
              Langkah pertama,
              <br />
              lebih percaya diri.
            </h1>
            <p>
              Ceritakan fokus latihanmu. Kami bantu susun menu menggunakan alat
              yang tersedia di Forza GYM.
            </p>
            <span className="red-rule" />
          </div>
        </section>
        <section className="member-catalog" aria-labelledby="catalog-title">
          <div className="member-catalog-heading">
            <div>
              <span className="eyebrow">ALAT YANG TERSEDIA</span>
              <h2 id="catalog-title">Kenali alat dan fokus latihannya.</h2>
              <p>Daftar ini mengikuti inventaris Forza GYM dan gerakan yang sudah dicatat.</p>
            </div>
            {catalogState === "ready" && <span className="catalog-count">{equipment.length} alat</span>}
          </div>
          {catalogState === "loading" ? (
            <div className="catalog-state"><LoaderCircle className="spin" size={18} /> Memuat inventaris...</div>
          ) : catalogState === "error" ? (
            <div className="catalog-state catalog-error">
              <span>Daftar alat belum dapat dimuat dari server.</span>
              <button className="button button-secondary" type="button" onClick={loadCatalog}>Coba lagi</button>
            </div>
          ) : equipment.length === 0 ? (
            <div className="catalog-state">Belum ada alat yang tersedia saat ini.</div>
          ) : (
            <div className="muscle-catalog-groups">
              {visibleCatalogGroups.map(([group, entries]) => (
                <article className="muscle-catalog-card" key={group}>
                  <div className="muscle-catalog-title">
                    <h3>{muscleGroups[group] || group}</h3>
                    <span>{entries.length} pilihan</span>
                  </div>
                  <p className="muscle-catalog-focus">Fokus kelompok: {muscleGroups[group] || group}</p>
                  <ul>
                    {entries.map(({ equipment: item, exercise }, index) => (
                      <li key={`${item.id}-${exercise?.id || "equipment"}-${index}`}>
                        <div>
                          <strong>{exercise?.exercise_name || item.name}</strong>
                          {exercise && <small>Alat: {item.name}</small>}
                        </div>
                        <span>{item.quantity} tersedia</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
              {catalogGroups.length > 3 && (
                <button className="show-more-button member-show-more" type="button" onClick={() => setShowAllGroups((value) => !value)}>
                  {showAllGroups ? "Tampilkan lebih sedikit" : "Lihat semua kelompok otot"}
                </button>
              )}
            </div>
          )}
        </section>
        <section className="workout-grid">
          <div className="prompt-card">
            <h2>
              <Sparkle size={17} />
              Mau latihan apa hari ini?
            </h2>
            <p className="muted">Sebutkan fokus atau kelompok ototmu.</p>
            <label htmlFor="prompt">Permintaan latihan</label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setInvalid(false);
              }}
              placeholder="Contoh: leg day untuk pemula"
              aria-invalid={invalid}
            />
            <small className="helper">
              {invalid ? (
                <span className="error-text">
                  Isi permintaan latihan, misalnya “leg day”.
                </span>
              ) : (
                "Tidak perlu memasukkan data pribadi."
              )}
            </small>
            <div className="chips">
              {chips.map((c) => (
                <button
                  className="chip"
                  type="button"
                  key={c}
                  onClick={() => {
                    setPrompt(c);
                    setInvalid(false);
                    document.getElementById("prompt")?.focus();
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
            <button
              className="button button-primary submit-workout"
              disabled={busy || retryAfter > 0}
              onClick={() => submit()}
            >
              {busy ? (
                <>
                  <LoaderCircle className="spin" size={16} />
                  Menyusun menu...
                </>
              ) : retryAfter > 0 ? (
                <>Tunggu {retryAfter} dtk</>
              ) : (
                <>
                  {result ? "Buat menu baru" : "Buat menu"}
                  
                </>
              )}
            </button>
          </div>
          <div>
            {busy ? (
              <div className="result-card loading-card">
                <div className="skeleton skeleton-pill" />
                <div className="skeleton skeleton-title" />
                <div className="skeleton skeleton-line" />
                <div className="skeleton skeleton-block" />
                <div className="skeleton skeleton-line" />
              </div>
            ) : (
              <WorkoutResult
                result={result}
                error={error}
                errorMessage={errorMessage}
                retryAfter={retryAfter}
                onRetry={() => submit(prompt)}
                onUseExample={() => {
                  setPrompt("leg day untuk pemula");
                  setResult(null);
                  setError("");
                  setErrorMessage("");
                }}
              />
            )}
          </div>
        </section>
        <Safety />
        <SiteFooter />
      </main>
    </>
  );
}
