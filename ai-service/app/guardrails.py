from dataclasses import dataclass
from typing import Optional

from app.preprocessing import PreprocessResult


@dataclass
class GuardrailResult:
    allowed: bool
    rejection_code: Optional[str] = None
    rejection_message: Optional[str] = None


def check_guardrails(preprocessed: PreprocessResult) -> GuardrailResult:
    # TODO(dimas): tambah filter topik di luar gym & medis di sini
    _ = preprocessed
    return GuardrailResult(allowed=True)
