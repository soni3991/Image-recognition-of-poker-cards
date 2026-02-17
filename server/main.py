"""
PokerVision Server -- FastAPI backend for card detection fallback.

Run:
    pip install -r requirements.txt
    uvicorn main:app --host 0.0.0.0 --port 8000 --reload

Optional: Place a YOLOv8 model at server/models/card-detector.pt
"""

from __future__ import annotations

import logging
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from detector.card_detector import CardDetector

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="PokerVision API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Try to load model
MODEL_PATH = Path(__file__).parent / "models" / "card-detector.pt"
detector = CardDetector(
    model_path=str(MODEL_PATH) if MODEL_PATH.exists() else None,
    confidence_threshold=0.5,
)


@app.get("/api/health")
async def health():
    return {"status": "ok", "model_loaded": detector.model is not None}


@app.post("/api/detect")
async def detect_cards(image: UploadFile = File(...)):
    """Detect poker cards in an uploaded image frame."""
    contents = await image.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return JSONResponse(status_code=400, content={"error": "Invalid image"})

    detections = detector.detect(img)
    return {
        "cards": [d.to_dict() for d in detections],
        "count": len(detections),
    }


@app.get("/api/model/info")
async def model_info():
    return {
        "model_loaded": detector.model is not None,
        "model_path": str(MODEL_PATH),
        "confidence_threshold": detector.confidence_threshold,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
