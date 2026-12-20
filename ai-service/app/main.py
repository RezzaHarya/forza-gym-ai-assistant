from typing import Optional

from fastapi import FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

from app.classifier import create_classifier
from app.config import (
    AI_SERVICE_API_KEY,
    APP_NAME,
    APP_VERSION,
    LLM_API_KEY,
    LLM_PROVIDER,
    PT_DISCLAIMER,
)
from app.preprocessing import preprocess_text
from app.recommender import RecommendationError, generate_workout_menu
from app.schemas import (
    PredictMuscleData,
    PredictMuscleRequest,
    PredictMuscleResponse,
    RecommendWorkoutData,
    RecommendWorkoutRequest,
    RecommendWorkoutResponse,
)

app = FastAPI(
    title="Forza GYM AI Service",
    description="API klasifikasi kelompok otot dan rekomendasi menu latihan Forza GYM (Tim A26-CS179).",
    version=APP_VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

classifier = create_classifier()


def _error(status_code: int, code: str, message: str, details=None) -> JSONResponse:
    if PT_DISCLAIMER not in message:
        message = f"{message} {PT_DISCLAIMER}"
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "error",
            "error": {"code": code, "message": message, "details": details},
        },
    )


def _check_api_key(x_api_key: Optional[str]) -> Optional[JSONResponse]:
    if AI_SERVICE_API_KEY and x_api_key != AI_SERVICE_API_KEY:
        return _error(401, "UNAUTHORIZED", "API key tidak valid.")
    return None


@app.exception_handler(RequestValidationError)
async def handle_validation_error(_request: Request, exc: RequestValidationError):
    return _error(422, "VALIDATION_ERROR", "Format payload tidak sesuai kontrak API.", exc.errors())


@app.exception_handler(Exception)
async def handle_unexpected_error(_request: Request, _exc: Exception):
    return _error(500, "INTERNAL_ERROR", "Ada kendala di server AI, coba beberapa saat lagi.")


# Arahkan root path ke dokumentasi Swagger biar URL utama tidak 404
@app.get("/", include_in_schema=False)
def root_redirect():
    return RedirectResponse(url="/docs")


@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "ok",
        "service": APP_NAME,
        "version": APP_VERSION,
        "classifier_mode": classifier.version,
        "model_loaded": bool(getattr(classifier, "is_ml_model", False)),
        "llm_configured": bool(LLM_PROVIDER in ("gemini", "openai") and LLM_API_KEY),
    }


@app.post("/api/v1/predict-muscle", response_model=PredictMuscleResponse, tags=["AI"])
def predict_muscle(
    payload: PredictMuscleRequest,
    x_api_key: Optional[str] = Header(default=None),
):
    auth_err = _check_api_key(x_api_key)
    if auth_err:
        return auth_err

    raw_query = payload.query.strip()
    if len(raw_query) < 2:
        return _error(400, "INVALID_REQUEST", "Permintaan latihan tidak boleh kosong.")

    preprocessed = preprocess_text(raw_query)
    result = classifier.predict(preprocessed)

    if not result.is_in_scope:
        return _error(
            422,
            result.rejection_code or "OUT_OF_SCOPE",
            result.rejection_message or "Permintaan di luar topik latihan.",
        )

    return PredictMuscleResponse(
        data=PredictMuscleData(
            original_query=preprocessed.original_query,
            cleaned_query=preprocessed.cleaned_query,
            tokens=preprocessed.tokens,
            muscle_group=result.muscle_group,
            muscle_group_label=result.muscle_group_label,
            confidence=result.confidence,
            is_in_scope=True,
            classifier_version=result.classifier_version,
        )
    )


@app.post("/api/v1/recommend-workout", response_model=RecommendWorkoutResponse, tags=["AI"])
def recommend_workout(
    payload: RecommendWorkoutRequest,
    x_api_key: Optional[str] = Header(default=None),
):
    auth_err = _check_api_key(x_api_key)
    if auth_err:
        return auth_err

    raw_query = payload.query.strip()
    if len(raw_query) < 2:
        return _error(400, "INVALID_REQUEST", "Permintaan tidak boleh kosong, contoh: 'leg day'.")

    preprocessed = preprocess_text(raw_query)
    cls_result = classifier.predict(preprocessed)

    if not cls_result.is_in_scope:
        return _error(
            422,
            cls_result.rejection_code or "OUT_OF_SCOPE",
            cls_result.rejection_message or "Permintaan di luar topik latihan.",
        )

    try:
        mode, generated_at, summary, exercises, disclaimer = generate_workout_menu(
            user_query=raw_query,
            muscle_group=cls_result.muscle_group,
            available_equipment=payload.available_equipment,
            max_exercises=payload.max_exercises,
            request_context=payload.request_context,
        )
    except RecommendationError as err:
        return _error(err.status_code, err.code, err.message)

    return RecommendWorkoutResponse(
        data=RecommendWorkoutData(
            muscle_group=cls_result.muscle_group,
            muscle_group_label=cls_result.muscle_group_label,
            confidence=cls_result.confidence,
            cleaned_query=preprocessed.cleaned_query,
            generation_mode=mode,
            generated_at=generated_at,
            summary=summary,
            exercises=exercises,
            disclaimer=disclaimer,
        )
    )
