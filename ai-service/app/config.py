import os

APP_NAME = "forza-gym-ai-service"
APP_VERSION = "0.1.0"
APP_ENV = os.getenv("APP_ENV", "development")

AI_SERVICE_API_KEY = os.getenv("AI_SERVICE_API_KEY", "").strip()
EXERCISES_DATA_PATH = os.getenv("EXERCISES_DATA_PATH", "").strip()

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

MUSCLE_GROUP_LABELS = {
    "legs": "Kaki",
    "chest": "Dada",
    "back": "Punggung",
    "shoulders": "Bahu",
    "arms": "Lengan",
    "core": "Perut / Core",
    "full_body": "Full Body",
    "cardio": "Kardio",
}
