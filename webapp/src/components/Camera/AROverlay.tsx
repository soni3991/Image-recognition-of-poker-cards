import { useRef, useEffect, useCallback } from 'react';
import type { DetectedCard, HandResult } from '../../types';
import { SUIT_SYMBOLS } from '../../types';
import { getHandStrengthColor } from '../../services/pokerEngine';

interface AROverlayProps {
  detectedCards: DetectedCard[];
  handResult: HandResult | null;
  winProbability: number;
  videoWidth: number;
  videoHeight: number;
}

const SUIT_OVERLAY_COLORS: Record<string, string> = {
  spades: '#3b82f6',
  hearts: '#ef4444',
  diamonds: '#f59e0b',
  clubs: '#22c55e',
};

export function AROverlay({ detectedCards, handResult, winProbability, videoWidth, videoHeight }: AROverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const prevCardsRef = useRef<DetectedCard[]>([]);
  const smoothCardsRef = useRef<DetectedCard[]>([]);

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  const smoothCards = useCallback((newCards: DetectedCard[]) => {
    const smoothed: DetectedCard[] = newCards.map((card) => {
      const prev = prevCardsRef.current.find(
        (p) => p.rank === card.rank && p.suit === card.suit
      );
      if (prev) {
        return {
          ...card,
          bbox: {
            x: lerp(prev.bbox.x, card.bbox.x, 0.3),
            y: lerp(prev.bbox.y, card.bbox.y, 0.3),
            width: lerp(prev.bbox.width, card.bbox.width, 0.3),
            height: lerp(prev.bbox.height, card.bbox.height, 0.3),
          },
        };
      }
      return card;
    });
    prevCardsRef.current = smoothed;
    smoothCardsRef.current = smoothed;
    return smoothed;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = videoWidth;
    canvas.height = videoHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cards = smoothCardsRef.current;

    // Draw card bounding boxes
    for (const card of cards) {
      const { bbox, rank, suit, confidence } = card;
      const color = SUIT_OVERLAY_COLORS[suit] ?? '#ffffff';

      // Glowing bounding box
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const radius = 6;
      ctx.roundRect(bbox.x, bbox.y, bbox.width, bbox.height, radius);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Corner brackets for style
      const bracketLen = 12;
      ctx.lineWidth = 3;
      ctx.strokeStyle = color;

      // Top-left
      ctx.beginPath();
      ctx.moveTo(bbox.x, bbox.y + bracketLen);
      ctx.lineTo(bbox.x, bbox.y);
      ctx.lineTo(bbox.x + bracketLen, bbox.y);
      ctx.stroke();
      // Top-right
      ctx.beginPath();
      ctx.moveTo(bbox.x + bbox.width - bracketLen, bbox.y);
      ctx.lineTo(bbox.x + bbox.width, bbox.y);
      ctx.lineTo(bbox.x + bbox.width, bbox.y + bracketLen);
      ctx.stroke();
      // Bottom-left
      ctx.beginPath();
      ctx.moveTo(bbox.x, bbox.y + bbox.height - bracketLen);
      ctx.lineTo(bbox.x, bbox.y + bbox.height);
      ctx.lineTo(bbox.x + bracketLen, bbox.y + bbox.height);
      ctx.stroke();
      // Bottom-right
      ctx.beginPath();
      ctx.moveTo(bbox.x + bbox.width - bracketLen, bbox.y + bbox.height);
      ctx.lineTo(bbox.x + bbox.width, bbox.y + bbox.height);
      ctx.lineTo(bbox.x + bbox.width, bbox.y + bbox.height - bracketLen);
      ctx.stroke();

      // Card label background
      const label = `${rank}${SUIT_SYMBOLS[suit]}`;
      ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
      const textMetrics = ctx.measureText(label);
      const labelWidth = textMetrics.width + 12;
      const labelHeight = 24;
      const labelX = bbox.x;
      const labelY = bbox.y - labelHeight - 4;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(labelX, labelY, labelWidth, labelHeight, 4);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, labelX + 6, labelY + labelHeight / 2);

      // Confidence badge
      const confText = `${Math.round(confidence * 100)}%`;
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      const confWidth = ctx.measureText(confText).width + 8;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.beginPath();
      ctx.roundRect(labelX + labelWidth + 4, labelY, confWidth, labelHeight, 4);
      ctx.fill();
      ctx.fillStyle = '#a3e635';
      ctx.fillText(confText, labelX + labelWidth + 8, labelY + labelHeight / 2);
    }

    // Hand result display (bottom overlay)
    if (handResult && cards.length >= 2) {
      const barHeight = 56;
      const barY = canvas.height - barHeight;

      // Background gradient
      const grad = ctx.createLinearGradient(0, barY, 0, canvas.height);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, barY, canvas.width, barHeight);

      // Top border glow
      const strengthColor = getHandStrengthColor(handResult.strength);
      ctx.strokeStyle = strengthColor;
      ctx.shadowColor = strengthColor;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, barY);
      ctx.lineTo(canvas.width, barY);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Hand name
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = strengthColor;
      ctx.textBaseline = 'middle';
      ctx.fillText(handResult.rank, 16, barY + 20);

      // Description
      ctx.font = '13px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(handResult.description, 16, barY + 40);

      // Win probability
      if (winProbability > 0) {
        const probText = `${Math.round(winProbability * 100)}%`;
        ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'right';
        ctx.fillText(probText, canvas.width - 16, barY + 20);
        ctx.font = '11px system-ui, -apple-system, sans-serif';
        ctx.fillStyle = '#64748b';
        ctx.fillText('WIN PROB', canvas.width - 16, barY + 40);
        ctx.textAlign = 'left';
      }

      // Strength bar
      const barWidth = 100;
      const barX = canvas.width - barWidth - 16 - (winProbability > 0 ? 80 : 0);
      const strengthBarY = barY + 20;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.roundRect(barX, strengthBarY - 4, barWidth, 8, 4);
      ctx.fill();
      ctx.fillStyle = strengthColor;
      ctx.beginPath();
      ctx.roundRect(barX, strengthBarY - 4, barWidth * (handResult.strength / 10), 8, 4);
      ctx.fill();
    }

    animRef.current = requestAnimationFrame(draw);
  }, [videoWidth, videoHeight, handResult, winProbability]);

  useEffect(() => {
    smoothCards(detectedCards);
  }, [detectedCards, smoothCards]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 10 }}
    />
  );
}
