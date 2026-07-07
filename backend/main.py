"""
AI-Powered Data Analytics Dashboard - Backend
Tech: FastAPI + pandas + Groq (Llama)
"""

import os
import io
import json
from typing import Optional

import pandas as pd
import numpy as np
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from groq import Groq

# ---------------------------------------------------------
# Config
# ---------------------------------------------------------
app = FastAPI(title="AI Analytics Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
if not GROQ_API_KEY:
    print("WARNING: GROQ_API_KEY not set. Set it in .env before running.")

groq_client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

# In-memory store for the current session's dataframe
# (For production: use Redis or a proper DB with session IDs)
CURRENT_DF: Optional[pd.DataFrame] = None


# ---------------------------------------------------------
# Models
# ---------------------------------------------------------
class ChatQuery(BaseModel):
    question: str


class InsightRequest(BaseModel):
    focus: Optional[str] = None  # e.g. "sales trends", "anomalies"


# ---------------------------------------------------------
# Helpers
# ---------------------------------------------------------
def df_to_profile(df: pd.DataFrame) -> dict:
    """Generate a data profile: types, missing values, basic stats."""
    profile = {
        "rows": len(df),
        "columns": len(df.columns),
        "column_info": [],
    }

    for col in df.columns:
        col_data = df[col]
        info = {
            "name": col,
            "dtype": str(col_data.dtype),
            "missing_count": int(col_data.isna().sum()),
            "missing_pct": round(float(col_data.isna().mean() * 100), 2),
        }

        if pd.api.types.is_numeric_dtype(col_data):
            info["type"] = "numeric"
            info["stats"] = {
                "mean": _safe_round(col_data.mean()),
                "median": _safe_round(col_data.median()),
                "min": _safe_round(col_data.min()),
                "max": _safe_round(col_data.max()),
                "std": _safe_round(col_data.std()),
            }
        elif pd.api.types.is_datetime64_any_dtype(col_data):
            info["type"] = "datetime"
            info["stats"] = {
                "min": str(col_data.min()),
                "max": str(col_data.max()),
            }
        else:
            info["type"] = "categorical"
            top_values = col_data.value_counts().head(5).to_dict()
            info["stats"] = {"top_values": {str(k): int(v) for k, v in top_values.items()}}

        profile["column_info"].append(info)

    return profile


def _safe_round(val, digits=2):
    if pd.isna(val):
        return None
    return round(float(val), digits)


def detect_anomalies(df: pd.DataFrame) -> list:
    """Simple z-score based anomaly detection on numeric columns."""
    anomalies = []
    numeric_cols = df.select_dtypes(include=[np.number]).columns

    for col in numeric_cols:
        series = df[col].dropna()
        if len(series) < 3:
            continue
        mean = series.mean()
        std = series.std()
        if std == 0 or pd.isna(std):
            continue

        z_scores = (series - mean) / std
        outlier_mask = z_scores.abs() > 3
        outlier_indices = series[outlier_mask].index.tolist()

        for idx in outlier_indices[:5]:  # cap at 5 per column
            anomalies.append({
                "column": col,
                "row_index": int(idx),
                "value": _safe_round(df.loc[idx, col]),
                "z_score": _safe_round(z_scores.loc[idx]),
            })

    return anomalies


def call_groq(prompt: str, system: str = "You are a helpful data analyst.") -> str:
    if not groq_client:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not configured on server.")

    response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
        temperature=0.3,
        max_tokens=800,
    )
    return response.choices[0].message.content


# ---------------------------------------------------------
# Routes
# ---------------------------------------------------------
@app.get("/")
def root():
    return {"status": "AI Analytics Dashboard API running"}


@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload CSV/Excel, parse it, return profile + preview."""
    global CURRENT_DF

    filename = file.filename.lower()
    contents = await file.read()

    try:
        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        elif filename.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(contents))
        else:
            raise HTTPException(status_code=400, detail="Only CSV or Excel files supported.")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {str(e)}")

    # Attempt to auto-detect datetime columns
    for col in df.columns:
        if df[col].dtype == object:
            try:
                parsed = pd.to_datetime(df[col], errors="coerce")
                if parsed.notna().mean() > 0.8:  # 80%+ parse success = treat as date
                    df[col] = parsed
            except Exception:
                pass

    CURRENT_DF = df

    profile = df_to_profile(df)
    preview = df.head(10).replace({np.nan: None}).to_dict(orient="records")

    return {
        "profile": profile,
        "preview": preview,
        "columns": list(df.columns),
    }


@app.get("/chart-data/{column}")
def get_chart_data(column: str):
    """Return aggregated data suitable for charting a given column."""
    if CURRENT_DF is None:
        raise HTTPException(status_code=400, detail="No data uploaded yet.")

    if column not in CURRENT_DF.columns:
        raise HTTPException(status_code=404, detail=f"Column '{column}' not found.")

    col_data = CURRENT_DF[column]

    if pd.api.types.is_numeric_dtype(col_data):
        # Return raw numeric series (capped) for line/bar chart
        data = CURRENT_DF[[column]].reset_index().replace({np.nan: None}).head(200)
        return {"type": "numeric", "data": data.to_dict(orient="records")}
    else:
        # Categorical: return value counts for bar/pie chart
        counts = col_data.value_counts().head(15)
        data = [{"name": str(k), "value": int(v)} for k, v in counts.items()]
        return {"type": "categorical", "data": data}


@app.get("/anomalies")
def get_anomalies():
    if CURRENT_DF is None:
        raise HTTPException(status_code=400, detail="No data uploaded yet.")
    return {"anomalies": detect_anomalies(CURRENT_DF)}


@app.post("/insights")
def generate_insights(req: InsightRequest):
    """Generate AI-powered natural language insights about the dataset."""
    if CURRENT_DF is None:
        raise HTTPException(status_code=400, detail="No data uploaded yet.")

    profile = df_to_profile(CURRENT_DF)
    anomalies = detect_anomalies(CURRENT_DF)

    context = f"""
Dataset summary:
- Rows: {profile['rows']}, Columns: {profile['columns']}
- Column details: {json.dumps(profile['column_info'], default=str)[:3000]}
- Detected anomalies: {json.dumps(anomalies)[:1000]}
"""

    focus_line = f"\nFocus especially on: {req.focus}" if req.focus else ""

    prompt = f"""{context}

Based on this data profile, write a concise business-friendly summary (4-6 bullet points) highlighting:
1. Key trends or patterns
2. Any notable anomalies or outliers and what they might mean
3. Data quality issues worth flagging (missing data, etc.)
4. One actionable recommendation
{focus_line}

Keep it clear and non-technical, as if explaining to a business stakeholder."""

    insight_text = call_groq(prompt)
    return {"insights": insight_text}


@app.post("/chat")
def chat_with_data(query: ChatQuery):
    """Answer natural language questions about the uploaded dataset."""
    if CURRENT_DF is None:
        raise HTTPException(status_code=400, detail="No data uploaded yet.")

    profile = df_to_profile(CURRENT_DF)
    sample = CURRENT_DF.head(20).replace({np.nan: None}).to_dict(orient="records")

    context = f"""
Dataset columns and types: {json.dumps(profile['column_info'], default=str)[:2500]}
Sample rows (first 20): {json.dumps(sample, default=str)[:2500]}
Total rows in full dataset: {profile['rows']}
"""

    prompt = f"""{context}

User question: {query.question}

Answer the question based on the data shown above. If the answer requires computation you cannot verify exactly from the sample, say so clearly and give your best estimate. Be concise and specific."""

    answer = call_groq(prompt, system="You are a data analyst answering questions about an uploaded dataset.")
    return {"answer": answer}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
