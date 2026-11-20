from dataclasses import dataclass
from typing import Dict, List, Optional

from app.config import MUSCLE_GROUP_LABELS
from app.guardrails import check_guardrails
from app.preprocessing import PreprocessResult

# Sementara pakai keyword matching dulu sebelum dataset DS v1 masuk buat training model ML
MUSCLE_KEYWORDS: Dict[str, List[str]] = {
    "legs": [
        "leg day", "leg", "legs", "kaki", "paha", "betis",
        "glutes", "bokong", "squat", "leg press", "quads", "hamstring", "calf", "lunges",
    ],
    "chest": [
        "chest day", "chest", "dada", "bench press", "push up",
        "pushup", "pec", "pectoral", "incline", "chest fly",
    ],
    "back": [
        "back day", "back", "punggung", "lat pulldown", "pulldown",
        "pull up", "pullup", "row", "rowing", "lats", "deadlift",
    ],
    "shoulders": [
        "shoulder day", "shoulder", "shoulders", "bahu",
        "deltoid", "delt", "lateral raise", "overhead press", "shoulder press",
    ],
    "arms": [
        "arm day", "arm", "arms", "lengan", "bicep",
        "tricep", "curl", "tricep pushdown", "hammer curl", "forearm",
    ],
    "core": ["core", "perut", "plank", "crunch", "sit up", "situp", "leg raise", "oblique"],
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


@dataclass
class ClassificationResult:
    is_in_scope: bool
    rejection_code: Optional[str]
    rejection_message: Optional[str]
    muscle_group: Optional[str]
    muscle_group_label: Optional[str]
    confidence: float
    classifier_version: str


class RuleBasedMuscleClassifier:
    version = "rule_based_week1_stub"

    def predict(self, preprocessed: PreprocessResult) -> ClassificationResult:
        guardrail = check_guardrails(preprocessed)
        if not guardrail.allowed:
            return ClassificationResult(
                is_in_scope=False,
                rejection_code=guardrail.rejection_code or "OUT_OF_SCOPE",
                rejection_message=guardrail.rejection_message
                or "Maaf, permintaan ini di luar topik latihan gym.",
                muscle_group=None,
                muscle_group_label=None,
                confidence=0.95,
                classifier_version=self.version,
            )

        text = f" {preprocessed.normalized_text} "
        cleaned = f" {preprocessed.cleaned_query} "

        scores: Dict[str, float] = {}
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
            return ClassificationResult(
                is_in_scope=False,
                rejection_code="OUT_OF_SCOPE",
                rejection_message=(
                    "Maaf, asisten ini khusus untuk saran menu latihan di Forza GYM. "
                    "Coba tulis fokus latihannya, misal 'leg day' atau 'latihan punggung'."
                ),
                muscle_group=None,
                muscle_group_label=None,
                confidence=0.0,
                classifier_version=self.version,
            )

        best_group = max(scores, key=scores.get)
        confidence = round(min(0.95, max(0.60, scores[best_group] / sum(scores.values()))), 2)

        return ClassificationResult(
            is_in_scope=True,
            rejection_code=None,
            rejection_message=None,
            muscle_group=best_group,
            muscle_group_label=MUSCLE_GROUP_LABELS[best_group],
            confidence=confidence,
            classifier_version=self.version,
        )
