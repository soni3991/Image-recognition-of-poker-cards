import { useRef, useState, useCallback, useEffect } from 'react';
import type { CameraFacing } from '../types';

interface UseCameraOptions {
  facing?: CameraFacing;
  width?: number;
  height?: number;
}

export function useCamera(options: UseCameraOptions = {}) {
  const { facing = 'environment', width = 640, height = 480 } = options;
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentFacing, setCurrentFacing] = useState<CameraFacing>(facing);

  const startCamera = useCallback(async (cameraFacing?: CameraFacing) => {
    const targetFacing = cameraFacing ?? currentFacing;
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: targetFacing },
          width: { ideal: width },
          height: { ideal: height },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCurrentFacing(targetFacing);
      setIsActive(true);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Camera access denied';
      setError(message);
      setIsActive(false);
    }
  }, [currentFacing, width, height]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  }, []);

  const flipCamera = useCallback(async () => {
    const next = currentFacing === 'environment' ? 'user' : 'environment';
    await startCamera(next);
  }, [currentFacing, startCamera]);

  const captureFrame = useCallback((): ImageData | null => {
    if (!videoRef.current || !isActive) return null;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(videoRef.current, 0, 0);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }, [isActive]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return {
    videoRef,
    isActive,
    error,
    currentFacing,
    startCamera,
    stopCamera,
    flipCamera,
    captureFrame,
  };
}
