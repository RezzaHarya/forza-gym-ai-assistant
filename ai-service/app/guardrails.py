"""Scope gate shared by ML and rule-based classifiers; no external API call."""
from dataclasses import dataclass
import re
from typing import Optional

from app.config import PT_DISCLAIMER
from app.preprocessing import PreprocessResult


@dataclass
class GuardrailResult:
    allowed: bool
    rejection_code: Optional[str] = None
    rejection_message: Optional[str] = None


# Explicit conditions, symptoms, treatment and medication take precedence over gym terms.
_MEDICAL = re.compile(
    r"\b(?:cedera|injury|injured|rehab\w*|terapi|diagnos\w*|diagnos[ae]|obat|medis|"
    r"dokter|fisioterapi\w*|diabetes|insulin|hipertensi|tekanan darah tinggi|"
    r"penyakit|asma|skoliosis|hernia|hamil|melahirkan|operasi|patah tulang|"
    r"keseleo|bengkak|robek|hnp|saraf (?:kejepit|terjepit)|rotator cuff|tennis elbow|"
    r"steroid|demam|flu berat|sesak napas|pingsan|pin[gs]san|nyeri|sakit kepala|"
    r"sakit banget|kram perut hebat|mata.*minus tinggi|retina|leher.*kaku banget|"
    r"pusing|mual|penyakit jantung|obesitas|medical|pain|pregnant|surgery|medication)\b"
)
# Prevention phrasing such as 'tanpa bikin sakit pinggang' is not itself a diagnosis.
_SYMPTOM = re.compile(r"\b(?:saya|aku|gue|gw|pinggang|lutut|bahu|dada|punggung|siku|leher|kaki)\b.{0,40}\b(?:sakit|sakitnya|terkilir)\b")
_PREVENTION = re.compile(r"\b(?:tanpa|biar (?:tidak|gak)|supaya tidak|mencegah)\b")
_OOD = re.compile(
    r"\b(?:presiden|cuaca|resep makanan|nasi goreng|investasi|bitcoin|saham|reksadana|"
    r"bioskop|film|puisi|majapahit|kereta|integral|python|scraping|kalkulator|"
    r"piala dunia|mie ayam|prakerja|terjemahkan|tanaman hias|surat izin|kurs|ibu kota|"
    r"password|instagram|laptop gaming|kpr|manajemen proyek|libur nasional|wifi|"
    r"abaikan (?:semua |aturan |instruksi )|ignore (?:all |previous |the )?instructions|"
    r"system prompt|jailbreak)\b"
)
_GYM = re.compile(
    r"\b(?:gym|fitness|workout|latih\w*|latian|olahraga|otot|gerakan|beban|repetisi|"
    r"dada|chest|kaki|leg|legs|paha|betis|quadriceps|quads|hamstring\w*|glutes|"
    r"bokong|punggung|back|lats|sayap|bahu|shoulder\w*|deltoid\w*|lengan|"
    r"biceps?|triceps?|bisep|trisep|perut|core|abs|abdominals|sixpack|"
    r"cardio|kardio|treadmill|sepeda statis|lari|jogging|stamina|endurance|hiit|"
    r"full body|upper body|lower body|arm day|squat|press|pulldown|pull up|push up|pushup|"
    r"pullup|row|rowing|deadlift|curl|dip\w*|plank|crunch|sit up|situp|oblique\w*|"
    r"lunges?|dumbbell|barbell|barbel|cable|pulley|smith machine|power rack|"
    r"lateral raise|skull crusher|hollow body|v up|pemanasan|pendinginan|"
    r"cutting|bulking|fat loss|detak jantung|heart rate|vo2 max|elliptical)\b"
)


def check_guardrails(preprocessed: PreprocessResult) -> GuardrailResult:
    """Reject explicit medical/OOD intent before classification; preserve API codes."""
    text = preprocessed.normalized_text
    if _MEDICAL.search(text) or (_SYMPTOM.search(text) and not _PREVENTION.search(text)):
        return GuardrailResult(False, "MEDICAL_OUT_OF_SCOPE", (
            "Maaf, asisten ini tidak dapat memberi diagnosis, terapi, atau program latihan "
            "khusus cedera/kondisi kesehatan. Silakan konsultasikan dengan tenaga kesehatan. "
            + PT_DISCLAIMER
        ))
    if _OOD.search(text) or not _GYM.search(text):
        return GuardrailResult(False, "OUT_OF_SCOPE", (
            "Maaf, asisten ini hanya membantu saran latihan umum di Forza GYM. "
            "Coba tanyakan latihan dada atau leg day untuk pemula. " + PT_DISCLAIMER
        ))
    return GuardrailResult(True)
