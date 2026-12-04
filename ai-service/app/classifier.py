from dataclasses import dataclass
import logging
import math
from pathlib import Path
from typing import Optional

from app.config import CLASSIFIER_MIN_CONFIDENCE, MODEL_PATH, MUSCLE_GROUP_LABELS
from app.guardrails import check_guardrails
from app.preprocessing import PreprocessResult

logger = logging.getLogger(__name__)

# Fallback kalau file model .joblib belum di-generate
MUSCLE_KEYWORDS: dict[str, list[str]] = {
    "quadriceps": [
        "leg day", "leg", "legs", "kaki", "paha", "betis",
        "glutes", "bokong", "squat", "leg press", "quads", "hamstring", "calf", "lunges",
    ],
    "chest": [
        "chest day", "chest", "dada", "bench press", "push up",
        "pushup", "pec", "pectoral", "incline", "chest fly",
    ],
    "lats": [
        "back day", "back", "punggung", "lat pulldown", "pulldown",
        "pull up", "pullup", "row", "rowing", "lats", "deadlift",
    ],
    "shoulders": [
        "shoulder day", "shoulder", "shoulders", "bahu",
        "deltoid", "delt", "lateral raise", "overhead press", "shoulder press",
    ],
    "biceps": ["arm day", "bicep", "biceps", "curl", "hammer curl", "lengan"],
    "triceps": ["tricep", "triceps", "tricep pushdown", "dip", "lengan belakang"],
    "abdominals": ["core", "perut", "plank", "crunch", "sit up", "situp", "leg raise", "oblique"],
    "cardio": [
        "cardio", "treadmill", "sepeda statis", "lari",
        "jogging", "stamina", "endurance", "hiit", "elliptical",
    ],
    "full_body": [
        "full body", "pemula", "beginner", "awal", "pertama kali",
        "semua otot", "general", "latihan gym", "workout", "olahraga gym", "fitness", "latihan",
    ],
}

GENERIC_FULL_BODY_WORDS = {"pemula", "latihan", "workout", "fitness"}
OUT_OF_SCOPE_MESSAGE = (
    "Maaf, asisten ini khusus membantu saran latihan gym di Forza GYM. "
    "Coba tuliskan target otot atau latihan yang diinginkan, misalnya 'leg day' atau 'latihan dada pemula'."
)


@dataclass
class ClassificationResult:
    is_in_scope: bool
    rejection_code: Optional[str]
    rejection_message: Optional[str]
    muscle_group: Optional[str]
    muscle_group_label: Optional[str]
    confidence: float
    classifier_version: str


# Ubah raw score LinearSVC ke kisaran 0-1 biar bisa dipakai sebagai confidence
def _softmax_confidence(scores: list[float]) -> float:
    if not scores:
        return 0.5
    max_s = max(scores)
    exps = [math.exp(s - max_s) for s in scores]
    total = sum(exps)
    return round(max(exps) / total, 4) if total > 0 else 0.5


def _reject(code: str, message: str, confidence: float, version: str) -> ClassificationResult:
    return ClassificationResult(
        is_in_scope=False,
        rejection_code=code,
        rejection_message=message,
        muscle_group=None,
        muscle_group_label=None,
        confidence=confidence,
        classifier_version=version,
    )


class RuleBasedMuscleClassifier:
    version = "rule_based_fallback"
    is_ml_model = False

    def predict(self, preprocessed: PreprocessResult) -> ClassificationResult:
        guardrail = check_guardrails(preprocessed)
        if not guardrail.allowed:
            return _reject(
                guardrail.rejection_code or "OUT_OF_SCOPE",
                guardrail.rejection_message or OUT_OF_SCOPE_MESSAGE,
                0.95,
                self.version,
            )

        text = f" {preprocessed.normalized_text} "
        cleaned = f" {preprocessed.cleaned_query} "

        scores: dict[str, float] = {}
        for group, keywords in MUSCLE_KEYWORDS.items():
            score = 0.0
            for kw in keywords:
                if f" {kw} " in text or f" {kw} " in cleaned:
                    weight = 2.0 if " " in kw else 1.0
                    if group == "full_body" and kw in GENERIC_FULL_BODY_WORDS:
                        weight = 0.5
                    score += weight
            if score > 0:
                scores[group] = score

        if not scores:
            return _reject("OUT_OF_SCOPE", OUT_OF_SCOPE_MESSAGE, 0.2, self.version)

        best_group, best_score = max(scores.items(), key=lambda kv: kv[1])
        total = sum(scores.values())
        confidence = round(min(0.95, max(0.55, best_score / total)), 2)

        return ClassificationResult(
            is_in_scope=True,
            rejection_code=None,
            rejection_message=None,
            muscle_group=best_group,
            muscle_group_label=MUSCLE_GROUP_LABELS.get(best_group, best_group),
            confidence=confidence,
            classifier_version=self.version,
        )


# Wrapper model ML hasil training (.joblib) buat klasifikasi kelompok otot
class MLMuscleClassifier:
    is_ml_model = True

    def __init__(self, artifact_path: Path):
        import joblib

        bundle = joblib.load(artifact_path)
        if isinstance(bundle, dict) and "pipeline" in bundle:
            self.pipeline = bundle["pipeline"]
            self.version = str(bundle.get("model_version", "ml_tfidf_v1"))
        else:
            self.pipeline = bundle
            self.version = "ml_tfidf_v1"

    def _predict_with_confidence(self, cleaned_query: str) -> tuple[str, float]:
        label = str(self.pipeline.predict([cleaned_query])[0]).strip().lower()
        if hasattr(self.pipeline, "predict_proba"):
            probs = self.pipeline.predict_proba([cleaned_query])[0]
            confidence = round(float(max(probs)), 4)
        elif hasattr(self.pipeline, "decision_function"):
            raw = self.pipeline.decision_function([cleaned_query])[0]
            scores = [float(x) for x in raw] if hasattr(raw, "__iter__") else [float(raw), -float(raw)]
            confidence = _softmax_confidence(scores)
        else:
            confidence = 0.75
        return label, confidence

    def predict(self, preprocessed: PreprocessResult) -> ClassificationResult:
        guardrail = check_guardrails(preprocessed)
        if not guardrail.allowed:
            return _reject(
                guardrail.rejection_code or "OUT_OF_SCOPE",
                guardrail.rejection_message or OUT_OF_SCOPE_MESSAGE,
                0.95,
                self.version,
            )

        query_text = preprocessed.cleaned_query or preprocessed.normalized_text
        if not query_text:
            return _reject("OUT_OF_SCOPE", OUT_OF_SCOPE_MESSAGE, 0.0, self.version)

        label, confidence = self._predict_with_confidence(query_text)
        if label in ("none", "out_of_scope") or confidence < CLASSIFIER_MIN_CONFIDENCE:
            return _reject("OUT_OF_SCOPE", OUT_OF_SCOPE_MESSAGE, confidence, self.version)

        return ClassificationResult(
            is_in_scope=True,
            rejection_code=None,
            rejection_message=None,
            muscle_group=label,
            muscle_group_label=MUSCLE_GROUP_LABELS.get(label, label),
            confidence=confidence,
            classifier_version=self.version,
        )


# Load model ML saat startup, kalau file belum ada otomatis fallback ke rule-based
def create_classifier(model_path: Optional[str] = None):
    target = Path(model_path or MODEL_PATH)
    if target.is_file():
        try:
            return MLMuscleClassifier(target)
        except (OSError, ValueError, ImportError, ModuleNotFoundError) as exc:
            logger.warning("Model ML gagal di-load dari %s (%s), pakai fallback rule-based dulu", target, exc)
    return RuleBasedMuscleClassifier()
