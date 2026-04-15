"""Pydantic v2 request/response models for the TrainingTimeOptimiser API."""

from pydantic import BaseModel, Field


class RecommendRequest(BaseModel):
    hour_sin: float = Field(ge=-1.0, le=1.0)
    hour_cos: float = Field(ge=-1.0, le=1.0)
    sleep_duration: float = Field(ge=0.0, le=10.0)
    sleep_debt: float = Field(ge=0.0, le=6.0)
    sleep_consistency: float = Field(ge=0.0, le=1.0)
    fasting_hours: float = Field(ge=0.0, le=17.0)
    water_last_4h: float = Field(ge=0.0, le=1.0)
    steps_total: float = Field(ge=0.0, le=20000.0)
    steps_last_3h: float = Field(ge=0.0, le=6000.0)
    suhoor_carb: float = Field(ge=0.0, le=2.0)
    ambient_temp: float = Field(ge=0.0, le=40.0)
    ramadan_day: float = Field(ge=1.0, le=30.0)
    duration_min: float = Field(ge=0.0, le=120.0)
    is_ramadan: float = Field(ge=0.0, le=1.0)


class RecommendResponse(BaseModel):
    lr_probability: float
    xgb_probability: float
    nn_probability: float
