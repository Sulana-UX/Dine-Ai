import json
import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from google import genai
from google.genai import types as genai_types
from pydantic import BaseModel, Field

load_dotenv()

def get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not configured on server.")
    return genai.Client(api_key=api_key)

app = FastAPI(title="DineAI AI Service")

@app.get("/")
@app.get("/health")
def health_check():
    return {
        "status": "online",
        "service": "DineAI AI Service",
        "docs": "/docs",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY"))
    }

# ── Schemas ────────────────────────────────────────────────────────────────────

VALID_CATEGORIES = {"MAIN_COURSE", "FAST_FOOD", "APPETIZERS", "DESSERTS", "DRINKS"}

class TagRequest(BaseModel):
    name: str | None = None
    description: str = Field(min_length=1)
    category: str


class RecommendItem(BaseModel):
    id:          int
    name:        str
    description: str       = ""
    category:    str
    price:       float
    aiTags:      list[str] = []
    weatherTags: list[str] = []
    timeSlots:   list[str] = []
    isAvailable: bool      = True

class RecommendRequest(BaseModel):
    menu_items:       list[RecommendItem]
    time_of_day:      str
    weather:          str
    past_order_names: list[str] = []

class RecItem(BaseModel):
    id:     int
    reason: str

class RecommendResponse(BaseModel):
    recommendations: list[RecItem]
    context_summary: str

class TagResponse(BaseModel):
    aiTags:      list[str]
    timeSlots:   list[str]
    weatherTags: list[str]

# ── Tag generation ─────────────────────────────────────────────────────────────

@app.post("/generate-tags", response_model=TagResponse)
async def generate_tags(req: TagRequest) -> TagResponse:
    if req.category not in VALID_CATEGORIES:
        raise HTTPException(status_code=422, detail="Invalid category.")

    prompt = f"""Analyze this menu item and return a JSON object.
Name: {req.name or 'Unknown'}
Category: {req.category}
Description: {req.description}

Return JSON only with keys: aiTags (list), timeSlots (list), weatherTags (list)."""

    try:
        client = get_gemini_client()
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=genai_types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        data = json.loads(response.text)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Gemini API Error: {str(e)}")

    return TagResponse(
        aiTags=data.get("aiTags", []),
        timeSlots=data.get("timeSlots", ["All Day"]),
        weatherTags=data.get("weatherTags", ["All Weather"]),
    )

# ── Recommendations ────────────────────────────────────────────────────────────

@app.post("/recommend", response_model=RecommendResponse)
async def recommend(req: RecommendRequest) -> RecommendResponse:
    available = [m for m in req.menu_items if m.isAvailable]
    if not available:
        return RecommendResponse(
            recommendations=[],
            context_summary="No items available right now",
        )

    is_returning = bool(req.past_order_names)
    count        = 5 if is_returning else 3

    # Compact menu: id|name|category|timeSlots|weatherTags
    menu_lines = "\n".join(
        f"{m.id}|{m.name}|{m.category}"
        f"|{','.join(m.timeSlots) or 'any'}"
        f"|{','.join(m.weatherTags) or 'any'}"
        for m in available
    )

    past_ctx = (
        f"Past orders: {', '.join(req.past_order_names[:12])}"
        if is_returning
        else "First visit"
    )

    prompt = (
        f"Time:{req.time_of_day}, Weather:{req.weather}, {past_ctx}\n"
        f"Menu (id|name|category|timeSlots|weatherTags):\n{menu_lines}\n"
        f"Pick top {count} dishes suited to current time/weather"
        + (" and past preferences" if is_returning else "")
        + ". Reason ≤8 words each.\n"
        '{"recommendations":[{"id":1,"reason":"..."}],"context_summary":"..."}'
    )

    try:
        client = get_gemini_client()
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=genai_types.GenerateContentConfig(
                response_mime_type="application/json",
                # Disable thinking — saves tokens; this task needs no multi-step reasoning
                thinking_config=genai_types.ThinkingConfig(thinking_budget=0),
            ),
        )
        data = json.loads(response.text)

        valid_ids = {m.id for m in available}
        recs = [
            RecItem(id=r["id"], reason=r["reason"])
            for r in data.get("recommendations", [])
            if r.get("id") in valid_ids
        ][:5]

        return RecommendResponse(
            recommendations=recs,
            context_summary=data.get("context_summary", "Curated picks for your moment"),
        )
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Gemini error: {str(e)}")


# ── Upsell (cart-based pairing) ────────────────────────────────────────────────

class UpsellRequest(BaseModel):
    cart_item_names: list[str]
    menu_items:      list[RecommendItem]
    time_of_day:     str
    weather:         str

class UpsellResponse(BaseModel):
    suggestions: list[RecItem]

@app.post("/upsell", response_model=UpsellResponse)
async def upsell(req: UpsellRequest) -> UpsellResponse:
    if not req.cart_item_names:
        return UpsellResponse(suggestions=[])

    cart_set   = set(req.cart_item_names)
    candidates = [m for m in req.menu_items if m.isAvailable and m.name not in cart_set]

    if not candidates:
        return UpsellResponse(suggestions=[])

    menu_lines = "\n".join(
        f"{m.id}|{m.name}|{m.category}"
        f"|{','.join(m.timeSlots) or 'any'}"
        f"|{','.join(m.weatherTags) or 'any'}"
        for m in candidates
    )

    prompt = (
        f"Cart:{', '.join(req.cart_item_names)}\n"
        f"Time:{req.time_of_day}, Weather:{req.weather}\n"
        f"Menu (id|name|category|timeSlots|weatherTags):\n{menu_lines}\n"
        f"Suggest 2 items that pair well with the cart AND suit the time/weather. "
        f"Exclude anything already in the cart. Reason ≤7 words each. "
        '{"suggestions":[{"id":1,"reason":"..."}]}'
    )

    try:
        client = get_gemini_client()
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=genai_types.GenerateContentConfig(
                response_mime_type="application/json",
                thinking_config=genai_types.ThinkingConfig(thinking_budget=0),
            ),
        )
        data      = json.loads(response.text)
        valid_ids = {m.id for m in candidates}
        suggestions = [
            RecItem(id=r["id"], reason=r["reason"])
            for r in data.get("suggestions", [])
            if r.get("id") in valid_ids
        ][:2]
        return UpsellResponse(suggestions=suggestions)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Gemini error: {str(e)}")


# ── Sales forecast ────────────────────────────────────────────────────────────

from forecast import ForecastRequest, ForecastResponse, run_forecast

@app.post("/forecast/predict", response_model=ForecastResponse)
async def forecast_predict(req: ForecastRequest) -> ForecastResponse:
    try:
        return run_forecast(req)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecast error: {str(e)}")


# ── Item-level forecast ────────────────────────────────────────────────────────

from item_forecast import ItemForecastRequest, ItemForecastResponse, run_item_forecast

@app.post("/item-forecast/predict", response_model=ItemForecastResponse)
async def item_forecast_predict(req: ItemForecastRequest) -> ItemForecastResponse:
    try:
        return run_item_forecast(req)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Item forecast error: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
