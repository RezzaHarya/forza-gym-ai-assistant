import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

APP_NAME = "forza-gym-ai-service"
APP_VERSION = "0.2.0"
APP_ENV = os.getenv("APP_ENV", "development")

AI_SERVICE_API_KEY = os.getenv("AI_SERVICE_API_KEY", "").strip()
EXERCISES_DATA_PATH = os.getenv("EXERCISES_DATA_PATH", "").strip()
MODEL_PATH = os.getenv("MODEL_PATH", "").strip() or str(BASE_DIR / "models" / "muscle_classifier.joblib")
EQUIPMENT_CATALOG_PATH = os.getenv(
    "EQUIPMENT_CATALOG_PATH", str(BASE_DIR / "data" / "data_alat_forza_gym.csv")
).strip()
CLASSIFIER_MIN_CONFIDENCE = float(os.getenv("CLASSIFIER_MIN_CONFIDENCE", "0.18"))

LLM_PROVIDER = os.getenv("LLM_PROVIDER", "none").strip().lower()
LLM_API_KEY = os.getenv("LLM_API_KEY", "").strip()
LLM_MODEL = os.getenv("LLM_MODEL", "").strip()
LLM_TIMEOUT_SECONDS = int(os.getenv("LLM_TIMEOUT_SECONDS", "15"))
ALLOW_TEMPLATE_FALLBACK = os.getenv("ALLOW_TEMPLATE_FALLBACK", "true").strip().lower() in (
    "1",
    "true",
    "yes",
)

PT_DISCLAIMER = (
    "Catatan: Saran menu latihan ini cuma referensi umum buat awal latihan, "
    "bukan pengganti arahan Personal Trainer (PT). Kalau punya riwayat cedera "
    "atau kondisi kesehatan tertentu, sebaiknya tanya langsung ke PT Forza GYM atau dokter."
)

# Label dari dataset DS v2 + alias lama dari draft Minggu 1
MUSCLE_GROUP_LABELS = {
    "chest": "Dada",
    "quadriceps": "Kaki (Paha & Leg Day)",
    "legs": "Kaki",
    "lats": "Punggung (Lats)",
    "back": "Punggung",
    "shoulders": "Bahu",
    "biceps": "Lengan (Bisep)",
    "triceps": "Lengan (Trisep)",
    "arms": "Lengan",
    "abdominals": "Perut / Core",
    "core": "Perut / Core",
    "cardio": "Kardio",
    "full_body": "Full Body",
}
