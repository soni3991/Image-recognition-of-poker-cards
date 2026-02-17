"""
Card detection service using YOLOv8 or the legacy OpenCV pipeline.

To use with a custom YOLOv8 model:
  1. Train on a card dataset (e.g., Roboflow playing-cards dataset)
  2. Export to ONNX: model.export(format='onnx')
  3. Place model at server/models/card-detector.pt
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# Full 52-card class mapping: "As", "2s", "3s", ..., "Kc"
CLASS_TO_CARD: dict[int, tuple[str, str]] = {}
_idx = 0
for suit_name in ["spades", "hearts", "diamonds", "clubs"]:
    for rank_name in ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]:
        CLASS_TO_CARD[_idx] = (rank_name, suit_name)
        _idx += 1


@dataclass
class Detection:
    rank: str
    suit: str
    confidence: float
    x: float
    y: float
    width: float
    height: float

    def to_dict(self) -> dict:
        return {
            "rank": self.rank,
            "suit": self.suit,
            "confidence": round(self.confidence, 3),
            "bbox": {
                "x": round(self.x, 1),
                "y": round(self.y, 1),
                "width": round(self.width, 1),
                "height": round(self.height, 1),
            },
        }


class CardDetector:
    """Card detector supporting YOLOv8 models."""

    def __init__(self, model_path: str | None = None, confidence_threshold: float = 0.5):
        self.confidence_threshold = confidence_threshold
        self.model = None

        if model_path and Path(model_path).exists():
            try:
                from ultralytics import YOLO
                self.model = YOLO(model_path)
                logger.info("Loaded YOLO model from %s", model_path)
            except ImportError:
                logger.warning("ultralytics not installed, running without ML model")
        else:
            logger.info("No model file found, using fallback contour detection")

    def detect(self, image: np.ndarray) -> list[Detection]:
        """Detect cards in a BGR image."""
        if self.model is not None:
            return self._detect_yolo(image)
        return self._detect_contour(image)

    def _detect_yolo(self, image: np.ndarray) -> list[Detection]:
        """Detect using YOLOv8 model."""
        results = self.model(image, conf=self.confidence_threshold, verbose=False)
        detections: list[Detection] = []

        for result in results:
            for box in result.boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                x1, y1, x2, y2 = box.xyxy[0].tolist()

                if cls_id in CLASS_TO_CARD:
                    rank, suit = CLASS_TO_CARD[cls_id]
                    detections.append(Detection(
                        rank=rank, suit=suit, confidence=conf,
                        x=x1, y=y1, width=x2 - x1, height=y2 - y1,
                    ))

        return detections

    def _detect_contour(self, image: np.ndarray) -> list[Detection]:
        """Fallback contour-based detection (from legacy project)."""
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        thresh = cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 41, 10
        )
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        detections: list[Detection] = []
        h_img, w_img = image.shape[:2]

        for contour in contours:
            area = cv2.contourArea(contour)
            if area < 1000 or area > (h_img * w_img * 0.5):
                continue

            x, y, w, h = cv2.boundingRect(contour)
            aspect_ratio = w / h if h > 0 else 0

            # Card-like aspect ratio (roughly 2:3)
            if 0.5 < aspect_ratio < 0.85:
                detections.append(Detection(
                    rank="?", suit="spades", confidence=0.5,
                    x=float(x), y=float(y), width=float(w), height=float(h),
                ))

        return detections
