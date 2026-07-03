"""
Item-level sales forecast — predicts which menu items will sell most tomorrow.
Items with >=14 days of history use GradientBoostingRegressor.
Items with 3-13 days use a weighted day-of-week average.
Items with <3 days use a simple mean.
"""
from __future__ import annotations

from datetime import date
from typing import Optional

import numpy as np
import pandas as pd
from pydantic import BaseModel
from sklearn.ensemble import GradientBoostingRegressor

# ── Schemas ────────────────────────────────────────────────────────────────────

class ItemSaleRecord(BaseModel):
    date: str               # YYYY-MM-DD
    menu_item_id: int
    menu_item_name: str
    category: str
    quantity: int

class MenuItemInfo(BaseModel):
    id: int
    name: str
    category: str
    is_available: bool = True

class ItemForecastRequest(BaseModel):
    item_history: list[ItemSaleRecord]
    menu_items: list[MenuItemInfo]
    upcoming_holidays: list[dict] = []
    weather_forecast: list[dict] = []
    target_date: str            # YYYY-MM-DD

class PredictedItem(BaseModel):
    menu_item_id: int
    menu_item_name: str
    category: str
    predicted_qty: int
    confidence: str             # "high" | "medium" | "low"

class ItemForecastResponse(BaseModel):
    predictions: list[PredictedItem]
    target_date: str

# ── Feature engineering ────────────────────────────────────────────────────────

def _featurise(d: date, is_holiday: bool, weather_condition: Optional[str], temp: Optional[float]) -> dict:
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
        "temp_celsius": temp if temp is not None else 29.0,
    }

# ── DOW weighted fallback ──────────────────────────────────────────────────────

def _dow_predict(dates_qty: dict[str, int], target_dow: int) -> float:
    """Weighted average: same DOW → weight 3, adjacent DOW → weight 1."""
    total_w = 0.0
    weighted = 0.0
    for date_str, qty in dates_qty.items():
        dow = date.fromisoformat(date_str).weekday()
        diff = min(abs(dow - target_dow), 7 - abs(dow - target_dow))
        if diff == 0:
            w = 3.0
        elif diff == 1:
            w = 1.0
        else:
            continue
        weighted += qty * w
        total_w += w
    return weighted / total_w if total_w > 0 else 0.0

# ── Main function ──────────────────────────────────────────────────────────────

def run_item_forecast(req: ItemForecastRequest) -> ItemForecastResponse:
    target = date.fromisoformat(req.target_date)
    target_dow = target.weekday()

    holiday_set = {h["date"] for h in req.upcoming_holidays}
    weather_map = {w["date"]: w for w in req.weather_forecast}

    is_hol = req.target_date in holiday_set
    w_data = weather_map.get(req.target_date)
    w_cond = w_data.get("condition") if w_data else None
    w_temp = w_data.get("temp_celsius") if w_data else None

    available_ids = {m.id for m in req.menu_items if m.is_available}

    # Aggregate history per item
    by_item: dict[int, dict] = {}
    for rec in req.item_history:
        iid = rec.menu_item_id
        if iid not in by_item:
            by_item[iid] = {"name": rec.menu_item_name, "category": rec.category, "dates": {}}
        prev = by_item[iid]["dates"].get(rec.date, 0)
        by_item[iid]["dates"][rec.date] = prev + rec.quantity

    predictions: list[PredictedItem] = []

    for iid, info in by_item.items():
        if iid not in available_ids:
            continue

        history = info["dates"]
        n = len(history)

        if n >= 14:
            rows, targets = [], []
            for date_str, qty in history.items():
                d = date.fromisoformat(date_str)
                ww = weather_map.get(date_str)
                rows.append(_featurise(
                    d,
                    date_str in holiday_set,
                    ww.get("condition") if ww else None,
                    ww.get("temp_celsius") if ww else None,
                ))
                targets.append(float(qty))

            model = GradientBoostingRegressor(
                n_estimators=80, max_depth=3, learning_rate=0.1, random_state=42
            )
            model.fit(pd.DataFrame(rows), np.array(targets))
            X_pred = pd.DataFrame([_featurise(target, is_hol, w_cond, w_temp)])
            pred = max(0.0, float(model.predict(X_pred)[0]))
            confidence = "high"

        elif n >= 3:
            pred = _dow_predict(history, target_dow)
            confidence = "medium"

        else:
            pred = sum(history.values()) / max(n, 1)
            confidence = "low"

        predictions.append(PredictedItem(
            menu_item_id=iid,
            menu_item_name=info["name"],
            category=info["category"],
            predicted_qty=max(0, round(pred)),
            confidence=confidence,
        ))

    predictions.sort(key=lambda x: x.predicted_qty, reverse=True)

    return ItemForecastResponse(
        predictions=predictions[:10],
        target_date=req.target_date,
    )
