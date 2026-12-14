from typing import Any, List, Optional
from pydantic import BaseModel, Field


class EquipmentItem(BaseModel):
    id: Optional[str] = Field(default=None, example="eq-001")
    name: str = Field(..., min_length=1, max_length=120, example="Leg Press Machine")
    muscle_group: Optional[str] = Field(default=None, example="legs")
    status: str = Field(default="available", example="available")


class PredictMuscleRequest(BaseModel):
    query: str = Field(
        ...,
        min_length=1,
        max_length=300,
        example="mau latihan hari kaki buat pemula",
    )


class PredictMuscleData(BaseModel):
    original_query: str
    cleaned_query: str
    tokens: List[str]
    muscle_group: str
    muscle_group_label: str
    confidence: float
    is_in_scope: bool
    classifier_version: str


class PredictMuscleResponse(BaseModel):
    status: str = "success"
    data: PredictMuscleData


class RecommendWorkoutRequest(BaseModel):
    query: str = Field(
        ...,
        min_length=1,
        max_length=300,
        example="leg day untuk pemula",
    )
    available_equipment: List[EquipmentItem] = Field(
        default_factory=list,
        example=[
            {
                "id": "eq-001",
                "name": "Leg Press Machine",
                "muscle_group": "legs",
                "status": "available",
            },
            {
                "id": "eq-002",
                "name": "Dumbbell",
                "muscle_group": "full_body",
                "status": "available",
            },
        ],
    )
    max_exercises: int = Field(default=4, ge=1, le=8, example=4)
    request_context: Optional[str] = Field(default=None, max_length=3000)


class ExerciseRecommendation(BaseModel):
    name: str
    equipment: str
    sets: int
    reps: str
    rest_seconds: int
    notes: str


class RecommendWorkoutData(BaseModel):
    muscle_group: str
    muscle_group_label: str
    confidence: float
    cleaned_query: str
    generation_mode: str
    generated_at: str
    summary: str
    exercises: List[ExerciseRecommendation]
    disclaimer: str


class RecommendWorkoutResponse(BaseModel):
    status: str = "success"
    data: RecommendWorkoutData


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: Optional[Any] = None


class ErrorResponse(BaseModel):
    status: str = "error"
    error: ErrorDetail
