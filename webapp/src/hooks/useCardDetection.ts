import { useRef, useState, useCallback, useEffect } from 'react';
import type { DetectedCard, DetectionStats } from '../types';
import type { DetectionService } from '../services/detectionService';

interface UseCardDetectionOptions {
  service: DetectionService;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  enabled?: boolean;
  targetFps?: number;
}

export function useCardDetection({ service, videoRef, enabled = true, targetFps = 10 }: UseCardDetectionOptions) {
  const [detectedCards, setDetectedCards] = useState<DetectedCard[]>([]);
  const [stats, setStats] = useState<DetectionStats>({
    fps: 0,
    inferenceTime: 0,
    mode: service.getMode(),
    modelLoaded: false,
  });

  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const fpsCounterRef = useRef<number[]>([]);
  const runningRef = useRef(false);

  const minFrameInterval = 1000 / targetFps;

  const detectionLoop = useCallback(async (timestamp: number) => {
    if (!runningRef.current) return;

    const elapsed = timestamp - lastTimeRef.current;
    if (elapsed >= minFrameInterval && videoRef.current && service.isReady()) {
      lastTimeRef.current = timestamp;

      const start = performance.now();
      const cards = await service.detect(videoRef.current);
      const inferenceTime = performance.now() - start;

      setDetectedCards(cards);

      // FPS calculation
      fpsCounterRef.current.push(timestamp);
      const oneSecondAgo = timestamp - 1000;
      fpsCounterRef.current = fpsCounterRef.current.filter((t) => t > oneSecondAgo);

      setStats({
        fps: fpsCounterRef.current.length,
        inferenceTime: Math.round(inferenceTime),
        mode: service.getMode(),
        modelLoaded: service.isReady(),
      });
    }

    rafRef.current = requestAnimationFrame(detectionLoop);
  }, [service, videoRef, minFrameInterval]);

  useEffect(() => {
    if (enabled && service.isReady()) {
      runningRef.current = true;
      rafRef.current = requestAnimationFrame(detectionLoop);
    } else {
      runningRef.current = false;
      cancelAnimationFrame(rafRef.current);
    }

    return () => {
      runningRef.current = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [enabled, detectionLoop, service]);

  const reset = useCallback(() => {
    setDetectedCards([]);
  }, []);

  return { detectedCards, stats, reset };
}
