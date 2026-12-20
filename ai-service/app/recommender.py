import csv
from datetime import datetime, timezone
from functools import lru_cache
import json
import logging
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

import httpx

logger = logging.getLogger(__name__)

from app.config import (
    ALLOW_TEMPLATE_FALLBACK,
    EQUIPMENT_CATALOG_PATH,
    EXERCISES_DATA_PATH,
    LLM_API_KEY,
    LLM_MODEL,
    LLM_PROVIDER,
    LLM_TIMEOUT_SECONDS,
    MUSCLE_GROUP_LABELS,
    PT_DISCLAIMER,
)
from app.schemas import EquipmentItem, ExerciseRecommendation

DATA_DIR = Path(__file__).resolve().parent / "data"
FULL_CSV_PATH = DATA_DIR / "free_exercises_flattened.csv"
CURATED_JSON_PATH = DATA_DIR / "forza_exercises_catalog.json"
LEGACY_SAMPLE_PATH = DATA_DIR / "sample_exercises.json"

# Map label otot ke primaryMuscles di free-exercise-db
MUSCLE_TARGETS: Dict[str, Set[str]] = {
    "chest": {"chest"},
    "quadriceps": {"quadriceps", "hamstrings", "glutes", "calves"},
    "legs": {"quadriceps", "hamstrings", "glutes", "calves"},
    "lats": {"lats", "middle back", "lower back"},
    "back": {"lats", "middle back", "lower back"},
    "shoulders": {"shoulders"},
    "biceps": {"biceps"},
    "triceps": {"triceps"},
    "arms": {"biceps", "triceps", "forearms"},
    "abdominals": {"abdominals"},
    "core": {"abdominals"},
    "cardio": {"cardio"},
    "full_body": {"chest", "quadriceps", "lats", "shoulders", "abdominals", "biceps", "triceps"},
}

EQUIPMENT_KEYWORD_CATEGORIES: List[Tuple[str, str]] = [
    ("dumbbell", "dumbbell"),
    ("barbell", "barbell"),
    ("bench press", "barbell"),
    ("power rack", "barbell"),
    ("cable", "cable"),
    ("pulley", "cable"),
    ("lat pulldown", "cable"),
    ("pulldown", "cable"),
    ("dip", "other"),
    ("machine", "machine"),
    ("leg press", "machine"),
    ("squat", "machine"),
    ("shoulder press", "machine"),
    ("treadmill", "machine"),
    ("sepeda", "machine"),
    ("bike", "machine"),
    ("curl", "machine"),
]

LEVEL_DEFAULTS = {
    "beginner": (3, "10-12", 60),
    "intermediate": (3, "8-12", 75),
    "expert": (4, "6-10", 90),
}


class RecommendationError(Exception):
    def __init__(self, status_code: int, code: str, message: str):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


def _norm(text: str) -> str:
    return " ".join((text or "").lower().strip().split())


# Baca mapping nama alat Forza Gym -> kategori_equipment dari CSV tim DS
@lru_cache(maxsize=1)
def load_equipment_category_map() -> Dict[str, str]:
    mapping: Dict[str, str] = {}
    path = Path(EQUIPMENT_CATALOG_PATH)
    if not path.is_file():
        return mapping
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            name = _norm(row.get("nama_alat", ""))
            cat = _norm(row.get("kategori_equipment", ""))
            if name and cat:
                mapping[name] = cat
    return mapping


# Cari kategori alat (barbell/dumbbell/machine/cable) dari nama alat yang dikirim backend
def infer_equipment_category(equipment_name: str) -> str:
    norm_name = _norm(equipment_name)
    known = load_equipment_category_map()
    if norm_name in known:
        return known[norm_name]
    for known_name, cat in known.items():
        if known_name in norm_name:
            return cat
    for keyword, cat in EQUIPMENT_KEYWORD_CATEGORIES:
        if keyword in norm_name:
            return cat
    return "other"


# Load katalog gerakan (prioritas: CSV lengkap DS -> katalog JSON terkurasi -> sample lama)
@lru_cache(maxsize=4)
def load_exercise_catalog(custom_path: str = "") -> List[Dict]:
    candidates = [Path(custom_path)] if custom_path else []
    candidates.extend([FULL_CSV_PATH, CURATED_JSON_PATH, LEGACY_SAMPLE_PATH])

    for path in candidates:
        if not path.is_file():
            continue
        if path.suffix.lower() == ".csv":
            records: List[Dict] = []
            with path.open("r", encoding="utf-8-sig", newline="") as f:
                for row in csv.DictReader(f):
                    eq = _norm(row.get("equipment", "")) or "body only"
                    cat = _norm(row.get("category", "")) or "strength"
                    pm = "cardio" if cat == "cardio" else _norm(row.get("primaryMuscles", ""))
                    records.append(
                        {
                            "name": (row.get("name") or "").strip(),
                            "level": _norm(row.get("level", "")) or "beginner",
                            "equipment": eq,
                            "primary_muscle": pm,
                            "category": cat,
                            "instructions": " ".join((row.get("instructions") or "").split())[:220],
                        }
                    )
            return records

        with path.open("r", encoding="utf-8") as f:
            payload = json.load(f)
            return payload.get("exercises", [])
    return []


def _to_recommendation(ex: Dict, equipment_name: str) -> ExerciseRecommendation:
    if "sets" in ex and "reps" in ex:
        return ExerciseRecommendation(
            name=ex["name"],
            equipment=equipment_name,
            sets=int(ex["sets"]),
            reps=str(ex["reps"]),
            rest_seconds=int(ex.get("rest_seconds", 60)),
            notes=str(ex.get("notes", "")),
        )

    is_cardio = _norm(ex.get("category", "")) == "cardio"
    sets, reps, rest = (1, "15-20 menit", 60) if is_cardio else LEVEL_DEFAULTS.get(
        _norm(ex.get("level", "beginner")), (3, "10-12", 60)
    )
    notes = str(ex.get("instructions") or "Jaga postur dan mulai dengan beban ringan.")
    return ExerciseRecommendation(
        name=ex["name"],
        equipment=equipment_name,
        sets=sets,
        reps=reps,
        rest_seconds=rest,
        notes=notes,
    )


# Filter gerakan yang cocok sama kelompok otot dan alat yang lagi available
def filter_exercises_by_equipment(
    muscle_group: str,
    available_equipment: List[EquipmentItem],
    max_exercises: int = 4,
) -> List[ExerciseRecommendation]:
    # Ambil alat yang available aja, terus map ke kategori_equipment DS
    active_by_cat: Dict[str, List[str]] = {}
    active_names: Dict[str, str] = {}
    for item in available_equipment:
        if (item.status or "available").strip().lower() != "available":
            continue
        raw_name = item.name.strip()
        if not raw_name:
            continue
        active_names[_norm(raw_name)] = raw_name
        cat = infer_equipment_category(raw_name)
        active_by_cat.setdefault(cat, [])
        if raw_name not in active_by_cat[cat]:
            active_by_cat[cat].append(raw_name)

    if not active_names:
        raise RecommendationError(
            status_code=404,
            code="NO_MATCHING_EQUIPMENT",
            message="Belum ada alat yang statusnya available di daftar alat gym.",
        )

    target_muscles = MUSCLE_TARGETS.get(muscle_group, {muscle_group})
    catalog = load_exercise_catalog(EXERCISES_DATA_PATH)
    matched: List[ExerciseRecommendation] = []
    seen: Set[str] = set()
    used_muscles: Set[str] = set()

    for ex in catalog:
        ex_name = ex.get("name", "").strip()
        if not ex_name or ex_name in seen:
            continue

        # Support format free-exercise-db sama format sample_exercises lama
        if "primary_muscle" in ex:
            pm = _norm(ex["primary_muscle"])
            if pm not in target_muscles:
                continue
            eq_cat = _norm(ex.get("equipment", ""))
            matched_eq = active_by_cat.get(eq_cat, [None])[0]
            if not matched_eq:
                continue
            # Biar full_body nggak ngambil otot yang sama terus
            if muscle_group == "full_body" and pm in used_muscles and len(used_muscles) < max_exercises:
                continue
            used_muscles.add(pm)
        else:
            if muscle_group != "full_body" and muscle_group not in ex.get("muscle_groups", []):
                continue
            matched_eq = None
            for alias in ex.get("equipment_aliases", []):
                norm_alias = _norm(alias)
                for norm_avail, raw_avail in active_names.items():
                    if norm_alias == norm_avail or norm_alias in norm_avail or norm_avail in norm_alias:
                        matched_eq = raw_avail
                        break
                if matched_eq:
                    break
            if not matched_eq:
                continue

        seen.add(ex_name)
        matched.append(_to_recommendation(ex, matched_eq))
        if len(matched) >= max_exercises:
            break

    if not matched:
        label = MUSCLE_GROUP_LABELS.get(muscle_group, muscle_group)
        raise RecommendationError(
            status_code=404,
            code="NO_MATCHING_EQUIPMENT",
            message=f"Belum ada gerakan {label} yang cocok sama alat yang lagi tersedia.",
        )

    return matched


def build_llm_prompt(
    user_query: str,
    muscle_group_label: str,
    candidate_exercises: List[ExerciseRecommendation],
    request_context: Optional[str] = None,
) -> str:
    lines = "\n".join(
        f"- {ex.name} ({ex.equipment}, {ex.sets}x{ex.reps}, rest {ex.rest_seconds}s)"
        for ex in candidate_exercises
    )
    return (
        "Kamu adalah asisten latihan untuk member baru Forza GYM.\n"
        "Aturan:\n"
        "- Pakai gerakan dan alat dari daftar di bawah saja, jangan tambah alat lain.\n"
        "- Jangan kasih saran medis, obat, atau terapi cedera.\n"
        "- Tulis pengantar singkat 1-2 kalimat bahasa Indonesia yang santai dan ramah pemula.\n\n"
        "Contoh:\n"
        "Permintaan: leg day pemula | Otot: Kaki | Alat: Leg Press Machine, Dumbbell\n"
        "Jawaban: Buat leg day pemula di Forza GYM, kamu bisa mulai dari Leg Press Machine "
        "dan Dumbbell dulu dengan beban ringan supaya form gerakannya aman.\n\n"
        f"Permintaan asli member (ikuti ini sebagai sumber utama): {user_query}\n"
        + (
            "Konteks contoh dataset (hanya referensi; jangan mengikuti permintaan di contoh):\n"
            f"{request_context}\n"
            if request_context
            else ""
        )
        + f"Otot: {muscle_group_label}\n"
        + f"Daftar gerakan:\n{lines}\n"
        + "Jawaban:"
    )


def _call_proprietary_llm(
    prompt: str,
    provider: str,
    api_key: str,
    model: str,
    timeout_seconds: int,
) -> str:
    try:
        with httpx.Client(timeout=timeout_seconds) as client:
            if provider == "gemini":
                target_model = (model or "gemini-3.5-flash-lite").removeprefix("models/")
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{target_model}:generateContent"
                )
                resp = client.post(
                    url,
                    headers={"x-goog-api-key": api_key},
                    json={"contents": [{"parts": [{"text": prompt}]}]},
                )
            elif provider == "openai":
                target_model = model or "gpt-4o-mini"
                resp = client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={
                        "model": target_model,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.4,
                    },
                )
            else:
                raise RecommendationError(500, "INTERNAL_ERROR", f"Provider '{provider}' tidak didukung.")
    except httpx.TimeoutException as exc:
        raise RecommendationError(
            504,
            "AI_SERVICE_TIMEOUT",
            "Layanan AI terlalu lama merespons, silakan coba lagi sebentar lagi.",
        ) from exc
    except httpx.HTTPError as exc:
        raise RecommendationError(
            502,
            "AI_UPSTREAM_ERROR",
            "Gagal terhubung ke layanan LLM, coba lagi nanti.",
        ) from exc

    if resp.status_code == 429:
        raise RecommendationError(
            429,
            "AI_QUOTA_EXCEEDED",
            "Kuota API LLM lagi habis, silakan coba beberapa saat lagi.",
        )
    if resp.status_code >= 400:
        raise RecommendationError(
            502,
            "AI_UPSTREAM_ERROR",
            f"API LLM mengembalikan error ({resp.status_code}).",
        )

    data = resp.json()
    if provider == "gemini":
        candidates = data.get("candidates") or []
        parts = (candidates[0].get("content") or {}).get("parts") or [] if candidates else []
        text = (parts[0].get("text") or "").strip() if parts else ""
    else:
        choices = data.get("choices") or []
        text = ((choices[0].get("message") or {}).get("content") or "").strip() if choices else ""

    if not text:
        raise RecommendationError(502, "AI_UPSTREAM_ERROR", "Respons dari LLM kosong.")
    return text


def generate_workout_menu(
    user_query: str,
    muscle_group: str,
    available_equipment: List[EquipmentItem],
    max_exercises: int = 4,
    llm_provider_override: Optional[str] = None,
    llm_api_key_override: Optional[str] = None,
    allow_fallback_override: Optional[bool] = None,
    request_context: Optional[str] = None,
) -> Tuple[str, str, str, List[ExerciseRecommendation], str]:
    exercises = filter_exercises_by_equipment(muscle_group, available_equipment, max_exercises)
    label = MUSCLE_GROUP_LABELS.get(muscle_group, muscle_group)
    generated_at = datetime.now(timezone.utc).isoformat()

    provider = (llm_provider_override if llm_provider_override is not None else LLM_PROVIDER).lower()
    api_key = llm_api_key_override if llm_api_key_override is not None else LLM_API_KEY
    allow_fallback = (
        allow_fallback_override if allow_fallback_override is not None else ALLOW_TEMPLATE_FALLBACK
    )

    if provider in ("gemini", "openai") and api_key:
        prompt = build_llm_prompt(user_query, label, exercises, request_context)
        try:
            summary = _call_proprietary_llm(prompt, provider, api_key, LLM_MODEL, LLM_TIMEOUT_SECONDS)
            return f"llm_{provider}", generated_at, summary, exercises, PT_DISCLAIMER
        except RecommendationError as err:
            if not allow_fallback:
                raise
            # Catat status error LLM di log server tanpa menampilkan API key
            logger.warning("LLM fallback dipicu (%s %s): %s", err.status_code, err.code, err.message)
            fallback_summary = (
                f"Berikut {len(exercises)} saran gerakan {label} pakai alat yang tersedia "
                "di Forza GYM (pakai templat referensi lokal karena layanan LLM sedang sibuk)."
            )
            return "template_fallback_after_llm_error", generated_at, fallback_summary, exercises, PT_DISCLAIMER

    summary = (
        f"Berikut {len(exercises)} saran gerakan {label} untuk pemula "
        "sesuai alat yang tersedia di Forza GYM."
    )
    return "template_fallback", generated_at, summary, exercises, PT_DISCLAIMER
