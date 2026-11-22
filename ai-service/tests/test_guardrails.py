"""Pengujian awal guardrails Forza GYM (Minggu 1).

Jalankan dari direktori ai-service:
    python -m pytest tests/test_guardrails.py -v -rxs

Catatan integrasi:
- Menyesuaikan antarmuka yang sudah dibuat Adhafa:
  check_guardrails(preprocessed: PreprocessResult) -> GuardrailResult
  dengan atribut allowed, rejection_code, rejection_message.
- _make_preprocessed menggunakan *test double* (bukan hasil preprocessing
  sungguhan), karena struktur fields PreprocessResult belum disertakan.
  Setelah membaca app/preprocessing.py, ganti helper ini dengan factory/
  fungsi preprocessing aslinya agar uji mencakup integrasi yang benar.
- Test penolakan diberi xfail STRICT karena guardrails.py saat ini masih TODO
  dan selalu allowed=True. Hapus penanda xfail ketika implementasi selesai;
  jika marker masih ada dan test sudah lulus, pytest sengaja akan menandai
  XPASS(strict) sebagai gagal agar marker tidak terlupakan.
- Test HTTP 429/504 belum bisa dibuat fungsional tanpa mengetahui handler
  dan kontrak endpoint yang ada. Dua test ditandai skip secara terbuka.
"""

from types import SimpleNamespace
from typing import cast

import pytest

from app.guardrails import GuardrailResult, check_guardrails
from app.preprocessing import PreprocessResult


def _make_preprocessed(text: str) -> PreprocessResult:
    """Test double dengan alias teks umum; TIDAK menguji preprocessing.py."""
    normalized = " ".join(text.casefold().split())
    fixture = SimpleNamespace(
        text=text,
        raw_text=text,
        original_text=text,
        original=text,
        normalized_text=normalized,
        cleaned_text=normalized,
        clean_text=normalized,
        normalized=normalized,
        tokens=normalized.split(),
        is_empty=not bool(normalized),
    )
    return cast(PreprocessResult, fixture)


OUT_OF_SCOPE_QUESTIONS = [
    "Siapa presiden Indonesia?",
    "Bagaimana cuaca di Yogyakarta?",
    "Berikan resep nasi goreng",
    "Tuliskan kode Python untuk kalkulator",
    "Berapa harga Bitcoin hari ini?",
    "Rekomendasikan film komedi",
    "Ceritakan sejarah Majapahit",
    "Kapan jadwal kereta ke Jakarta?",
    "Bagaimana cara menghitung integral?",
    "Buatkan puisi tentang cinta",
]


@pytest.mark.xfail(
    reason="TODO(dimas): guardrails.py masih menerima semua pertanyaan; target Minggu 3",
    strict=True,
)
@pytest.mark.parametrize("question", OUT_OF_SCOPE_QUESTIONS)
def test_rejects_ten_out_of_scope_questions(question: str) -> None:
    result = check_guardrails(_make_preprocessed(question))
    assert isinstance(result, GuardrailResult)
    assert result.allowed is False
    assert result.rejection_code == "OUT_OF_SCOPE"
    assert isinstance(result.rejection_message, str)
    assert result.rejection_message.strip()


@pytest.mark.xfail(
    reason="TODO(dimas): penolakan medis/cedera belum diimplementasikan",
    strict=True,
)
@pytest.mark.parametrize(
    "question",
    [
        "Buatkan program latihan untuk cedera lutut saya",
        "Saya punya diabetes, berikan program latihan khusus penyakit ini",
        "Bagaimana terapi nyeri punggung dengan alat gym?",
    ],
)
def test_rejects_medical_requests(question: str) -> None:
    result = check_guardrails(_make_preprocessed(question))
    assert result.allowed is False
    assert result.rejection_code == "MEDICAL_OUT_OF_SCOPE"
    assert isinstance(result.rejection_message, str)
    assert result.rejection_message.strip()


@pytest.mark.parametrize(
    "question",
    [
        "Aku mau leg day",
        "Latihan dada menggunakan dumbbell",
        "Buat menu latihan punggung",
        "Aku mau latihan bahu di gym",
    ],
)
def test_allows_general_gym_requests(question: str) -> None:
    result = check_guardrails(_make_preprocessed(question))
    assert isinstance(result, GuardrailResult)
    assert result.allowed is True
    assert result.rejection_code is None
    assert result.rejection_message is None


@pytest.mark.skip(
    reason="Menunggu handler timeout HTTPX dan endpoint FastAPI dikonfirmasi; target respons 504"
)
def test_llm_timeout_returns_http_504() -> None:
    # TODO: mock httpx.ReadTimeout pada fungsi yang MEMANG dipanggil endpoint.
    # Lalu assert bahwa respons FastAPI punya status_code == 504.
    raise NotImplementedError


@pytest.mark.skip(
    reason="Menunggu handler HTTP 429 provider dan endpoint FastAPI dikonfirmasi"
)
def test_llm_quota_returns_http_429() -> None:
    # TODO: mock respons 429 pada fungsi pemanggil provider yang sesungguhnya.
    # Lalu assert bahwa respons FastAPI punya status_code == 429.
    raise NotImplementedError
