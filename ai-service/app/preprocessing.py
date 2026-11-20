from dataclasses import dataclass
import re
import unicodedata
from typing import Dict, List, Set

# Map istilah yang sering ketuker antara Indo & Inggris
PHRASE_MAP: Dict[str, str] = {
    "hari kaki": "leg day",
    "latihan kaki": "leg day",
    "hari dada": "chest day",
    "latihan dada": "chest day",
    "hari punggung": "back day",
    "latihan punggung": "back day",
    "hari bahu": "shoulder day",
    "latihan bahu": "shoulder day",
    "hari lengan": "arm day",
    "latihan lengan": "arm day",
    "seluruh badan": "full body",
    "seluruh tubuh": "full body",
    "badan penuh": "full body",
    "upper body": "full body",
    "lower body": "leg day",
    "bakar lemak": "cardio",
    "turun berat badan": "cardio",
    "saraf kejepit": "cedera saraf",
}

SLANG_MAP: Dict[str, str] = {
    "latian": "latihan",
    "latihannya": "latihan",
    "ngegym": "gym",
    "nggym": "gym",
    "pundak": "bahu",
    "sayap": "punggung",
    "bisep": "bicep",
    "trisep": "tricep",
    "tangan": "lengan",
    "kardio": "cardio",
    "abs": "core",
    "sixpack": "core",
    "nggak": "tidak",
    "gak": "tidak",
    "ga": "tidak",
    "pengen": "ingin",
    "mau": "ingin",
    "yg": "yang",
    "utk": "untuk",
    "buat": "untuk",
    "bgt": "banget",
    "dgn": "dengan",
    "bantu": "tolong",
}

STOPWORDS: Set[str] = {
    "saya", "aku", "gue", "gw", "kamu", "anda",
    "dong", "deh", "nih", "sih", "ya", "yah",
    "halo", "hai", "hi", "hello", "tolong", "bisa",
    "kasih", "berikan", "minta", "rekomendasi", "saran", "menu",
    "yang", "untuk", "di", "ke", "dari", "dan", "atau",
    "ini", "itu", "hari", "ingin", "banget", "dengan",
    "please", "the", "a", "an", "for", "to", "me", "my", "i", "want", "give",
}

_URL_RE = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
_NON_ALNUM_RE = re.compile(r"[^a-z0-9\s]")
_SPACE_RE = re.compile(r"\s+")


@dataclass
class PreprocessResult:
    original_query: str
    normalized_text: str
    cleaned_query: str
    tokens: List[str]


def preprocess_text(text: str) -> PreprocessResult:
    original = text or ""
    cleaned = unicodedata.normalize("NFKC", original).lower()
    cleaned = _URL_RE.sub(" ", cleaned)
    cleaned = cleaned.replace("-", " ").replace("/", " ").replace("_", " ")
    cleaned = _NON_ALNUM_RE.sub(" ", cleaned)
    cleaned = _SPACE_RE.sub(" ", cleaned).strip()

    for phrase, target in PHRASE_MAP.items():
        cleaned = re.sub(rf"\b{re.escape(phrase)}\b", target, cleaned)

    tokens = [SLANG_MAP.get(tok, tok) for tok in cleaned.split()]
    normalized_text = " ".join(tokens)

    # Kalau semua kata kebuang karena stopword, pakai token aslinya aja
    filtered = [tok for tok in tokens if tok not in STOPWORDS] or tokens

    return PreprocessResult(
        original_query=original,
        normalized_text=normalized_text,
        cleaned_query=" ".join(filtered),
        tokens=filtered,
    )
