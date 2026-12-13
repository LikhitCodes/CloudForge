"""FastAPI server exposing the ISPF Mainframe Transaction System (in-memory, no database)."""

from __future__ import annotations

import os
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from engine import MTSEngine

app = FastAPI(
    title="ISPF Mainframe Transaction System API",
    description="Python FastAPI backend running the ISPF batch pipeline in memory (no database).",
    version="1.0.0",
)

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = MTSEngine()


class TransactionIn(BaseModel):
    txnId: str = Field(default="", max_length=20)
    acctNo: str = Field(..., max_length=20)
    date: str = Field(default="2026-12-10", max_length=12)
    time: str = Field(default="", max_length=12)
    amount: str = Field(..., max_length=20)
    currency: str = Field(default="USD", max_length=5)
    type: str = Field(default="WIRE", max_length=10)
    country: str = Field(default="US", max_length=4)
    merchant: str = Field(default="MANUAL ISPF ENTRY", max_length=40)


@app.get("/health")
@app.get("/api/health")
def health():
    return {"status": "ok", "storage": "in-memory"}


@app.get("/api/state")
def get_state():
    return engine.get_full_snapshot()


@app.post("/api/transactions")
def add_transaction(txn: TransactionIn):
    added = engine.add_transaction(txn.model_dump())
    return {"added": added, "snapshot": engine.get_full_snapshot()}


@app.post("/api/jobs/{option_num}")
def submit_job(option_num: int):
    try:
        outcome = engine.submit_job(option_num)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"outcome": outcome, "snapshot": engine.get_full_snapshot()}


@app.post("/api/reset")
def reset_all():
    engine.reset()
    return {"snapshot": engine.get_full_snapshot()}


STATIC_DIR = Path(__file__).resolve().parent / "static"
if STATIC_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
