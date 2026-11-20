from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import httpx

from app.config import (
    ALLOW_TEMPLATE_FALLBACK,
    EXERCISES_DATA_PATH,
    LLM_API_KEY,
    LLM_MODEL,
    LLM_PROVIDER,
    LLM_TIMEOUT_SECONDS,
    MUSCLE_GROUP_LABELS,
    PT_DISCLAIMER,
)
from app.schemas import EquipmentItem, ExerciseRecommendation

DEFAULT_DATA_PATH = Path(__file__).resolve().parent / "data" / "sample_exercises.json"


class RecommendationError(Exception):
    def __init__(self, status_code: int, code: str, message: str):
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


def _norm(text: str) -> str:
    return " ".join(text.lower().strip().split())


def load_exercise_catalog() -> List[Dict]:
    path = Path(EXERCISES_DATA_PATH) if EXERCISES_DATA_PATH else DEFAULT_DATA_PATH
    if not path.is_file():
        path = DEFAULT_DATA_PATH
    with path.open("r", encoding="utf-8") as f:
        return json.load(f).get("exercises", [])


def filter_exercises_by_equipment(
    muscle_group: str,
    available_equipment: List[EquipmentItem],
    max_exercises: int = 4,
) -> List[ExerciseRecommendation]:
    # Ambil alat yang statusnya available aja
    active_map: Dict[str, str] = {}
    for item in available_equipment:
        if (item.status or "available").strip().lower() == "available":
            active_map[_norm(item.name)] = item.name.strip()

    if not active_map:
        raise RecommendationError(
            status_code=404,
            code="NO_MATCHING_EQUIPMENT",
            message="Belum ada alat yang statusnya available di daftar alat gym.",
        )

    matched: List[ExerciseRecommendation] = []
    seen = set()

    for ex in load_exercise_catalog():
        if muscle_group != "full_body" and muscle_group not in ex.get("muscle_groups", []):
            continue

        matched_eq = None
        for alias in ex.get("equipment_aliases", []):
            norm_alias = _norm(alias)
            for norm_avail, raw_avail in active_map.items():
                if norm_alias == norm_avail or norm_alias in norm_avail or norm_avail in norm_alias:
                    matched_eq = raw_avail
                    break
            if matched_eq:
                break

        if matched_eq and ex["name"] not in seen:
            seen.add(ex["name"])
            matched.append(
                ExerciseRecommendation(
                    name=ex["name"],
                    equipment=matched_eq,
                    sets=int(ex["sets"]),
                    reps=str(ex["reps"]),
                    rest_seconds=int(ex["rest_seconds"]),
                    notes=str(ex["notes"]),
                )
            )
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
        f"Permintaan: {user_query}\n"
        f"Otot: {muscle_group_label}\n"
        f"Daftar gerakan:\n{lines}\n"
        "Jawaban:"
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
                target_model = model or "gemini-2.0-flash"
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{target_model}:generateContent?key={api_key}"
                )
                resp = client.post(url, json={"contents": [{"parts": [{"text": prompt}]}]})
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
        prompt = build_llm_prompt(user_query, label, exercises)
        try:
            summary = _call_proprietary_llm(prompt, provider, api_key, LLM_MODEL, LLM_TIMEOUT_SECONDS)
            return f"llm_{provider}", generated_at, summary, exercises, PT_DISCLAIMER
        except RecommendationError:
            if not allow_fallback:
                raise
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
