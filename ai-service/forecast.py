"""
Sales forecast logic — imported by main.py.
Uses GradientBoostingRegressor (sklearn) with quantile loss for confidence bands.
Synthetic data fills historical gaps so the model always has enough signal.
"""

from __future__ import annotations

import random
from datetime import date, datetime, timedelta
from typing import Optional

import numpy as np
import pandas as pd
from pydantic import BaseModel
from sklearn.ensemble import GradientBoostingRegressor

# ── Pydantic schemas ──────────────────────────────────────────────────────────

class SnapshotRecord(BaseModel):
    date: str                        # YYYY-MM-DD
    total_revenue: float
    order_count: int
    is_holiday: bool = False
    holiday_name: Optional[str] = None
    weather_condition: Optional[str] = None
    temp_celsius: Optional[float] = None
    is_synthetic: bool = False

class HolidayRecord(BaseModel):
    date: str                        # YYYY-MM-DD
    name: str

class WeatherPoint(BaseModel):
    date: str                        # YYYY-MM-DD
    condition: str                   # "Rain", "Clear", "Clouds", etc.
    temp_celsius: float

class ForecastRequest(BaseModel):
    snapshots: list[SnapshotRecord]
    upcoming_holidays: list[HolidayRecord]
    weather_forecast: list[WeatherPoint]
    days: int = 7

class DayPrediction(BaseModel):
    date: str
    predicted_revenue: float
    lower_bound: float
    upper_bound: float
    is_holiday: bool
    holiday_name: Optional[str] = None

class ForecastResponse(BaseModel):
    predictions: list[DayPrediction]
    trained_on_real: int             # number of real (non-synthetic) snapshots used

# ── Feature engineering ───────────────────────────────────────────────────────

# Sri Lanka typical day-of-week multipliers (Mon=0 … Sun=6)
_DOW_MULT = [0.70, 0.75, 0.80, 0.85, 1.30, 1.50, 1.10]
# Baseline daily revenue in LKR (tuned for a mid-range Colombo restaurant)
_BASE_REVENUE = 48_000


def _featurise(
    d: date,
    is_holiday: bool,
    weather_condition: Optional[str],
    temp_celsius: Optional[float],
) -> dict:
    """Build a flat feature dict for one calendar day."""
    cond = (weather_condition or "").lower()
    return {
        "day_of_week":  d.weekday(),
        "day_of_month": d.day,
        "month":        d.month,
        "is_weekend":   int(d.weekday() >= 5),
        "is_friday":    int(d.weekday() == 4),
        "is_saturday":  int(d.weekday() == 5),
        "is_holiday":   int(is_holiday),
        "is_rainy":     int("rain" in cond or "drizzle" in cond),
        "is_stormy":    int("storm" in cond or "thunder" in cond),
        "temp_celsius": temp_celsius if temp_celsius is not None else 29.0,
    }


# ── Synthetic bootstrap data ──────────────────────────────────────────────────

def _synthetic_snapshots(n_days: int = 180) -> list[dict]:
    """
    Generate realistic synthetic daily sales for a Sri Lankan restaurant.
    The generator embeds weekly seasonality + ±15 % Gaussian noise.
    Real snapshots override these during training.
    """
    rng = random.Random(42)           # deterministic seed for reproducibility
    records: list[dict] = []
    end = date.today() - timedelta(days=1)
    start = end - timedelta(days=n_days - 1)

    current = start
    while current <= end:
        mult  = _DOW_MULT[current.weekday()]
        noise = rng.gauss(1.0, 0.12)
        rev   = max(0.0, _BASE_REVENUE * mult * noise)
        records.append({
            "date":            current.isoformat(),
            "total_revenue":   round(rev, 2),
            "order_count":     max(1, int(rev / 1_500)),
            "is_holiday":      False,
            "weather_condition": None,
            "temp_celsius":    None,
            "is_synthetic":    True,
        })
        current += timedelta(days=1)

    return records


# ── Main prediction logic ─────────────────────────────────────────────────────

def run_forecast(req: ForecastRequest) -> ForecastResponse:
    # --- Build lookup structures ---
    holiday_set:   set[str]        = {h.date for h in req.upcoming_holidays}
    holiday_names: dict[str, str]  = {h.date: h.name for h in req.upcoming_holidays}
    weather_map:   dict[str, WeatherPoint] = {w.date: w for w in req.weather_forecast}

    # --- Merge synthetic base with real snapshots (real overrides synthetic) ---
    synthetic = _synthetic_snapshots(180)
    real_dates = {s.date for s in req.snapshots}

    raw: list[dict] = [s for s in synthetic if s["date"] not in real_dates]
    for s in req.snapshots:
        raw.append({
            "date":              s.date,
            "total_revenue":     s.total_revenue,
            "order_count":       s.order_count,
            "is_holiday":        s.is_holiday,
            "weather_condition": s.weather_condition,
            "temp_celsius":      s.temp_celsius,
            "is_synthetic":      s.is_synthetic,
        })

    # --- Feature matrix ---
    rows: list[dict] = []
    targets: list[float] = []

    for record in raw:
        d = date.fromisoformat(record["date"])
        rows.append(_featurise(
            d,
            record.get("is_holiday", False),
            record.get("weather_condition"),
            record.get("temp_celsius"),
        ))
        targets.append(float(record["total_revenue"]))

    X = pd.DataFrame(rows)
    y = np.array(targets)

    # --- Train three quantile regressors ---
    common = dict(n_estimators=150, max_depth=4, learning_rate=0.08, random_state=42)
    m_mid   = GradientBoostingRegressor(**common, loss="squared_error")
    m_lower = GradientBoostingRegressor(**common, loss="quantile", alpha=0.15)
    m_upper = GradientBoostingRegressor(**common, loss="quantile", alpha=0.85)

    m_mid.fit(X, y)
    m_lower.fit(X, y)
    m_upper.fit(X, y)

    # --- Predict next N days ---
    predictions: list[DayPrediction] = []
    today = date.today()

    for i in range(req.days):
        pred_date = today + timedelta(days=i)
        date_str  = pred_date.isoformat()
        is_hol    = date_str in holiday_set
        w         = weather_map.get(date_str)

        feats  = _featurise(pred_date, is_hol, w.condition if w else None, w.temp_celsius if w else None)
        X_pred = pd.DataFrame([feats])

        mid   = max(0.0, float(m_mid.predict(X_pred)[0]))
        lower = max(0.0, float(m_lower.predict(X_pred)[0]))
        upper = max(0.0, float(m_upper.predict(X_pred)[0]))

        # Ensure band is always at least ±8 % of prediction
        lower = min(lower, mid * 0.92)
        upper = max(upper, mid * 1.08)

        predictions.append(DayPrediction(
            date=date_str,
            predicted_revenue=round(mid, 2),
            lower_bound=round(lower, 2),
            upper_bound=round(upper, 2),
            is_holiday=is_hol,
            holiday_name=holiday_names.get(date_str),
        ))

    return ForecastResponse(
        predictions=predictions,
        trained_on_real=len(req.snapshots),
    )
