import { useEffect, useState } from 'react';
import { useCamera } from '../../hooks/useCamera';
import { useCardDetection } from '../../hooks/useCardDetection';
import { usePokerHand } from '../../hooks/usePokerHand';
import { AROverlay } from './AROverlay';
import { StatusBar } from '../UI/StatusBar';
import { HandDisplay } from '../Poker/HandDisplay';
import type { DetectionService } from '../../services/detectionService';

interface CameraFeedProps {
  detectionService: DetectionService;
}

export function CameraFeed({ detectionService }: CameraFeedProps) {
  const { videoRef, isActive, error, startCamera, stopCamera, flipCamera } = useCamera();
  const { detectedCards, stats } = useCardDetection({
    service: detectionService,
    videoRef,
    enabled: isActive,
  });
  const { cards, handResult, winProbability, outs } = usePokerHand(detectedCards);

  const [videoDimensions, setVideoDimensions] = useState({ width: 640, height: 480 });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const handleResize = () => {
      if (video.videoWidth && video.videoHeight) {
        setVideoDimensions({ width: video.videoWidth, height: video.videoHeight });
      }
    };
    video.addEventListener('loadedmetadata', handleResize);
    return () => video.removeEventListener('loadedmetadata', handleResize);
  }, [videoRef]);

  return (
    <div className="flex flex-col h-full">
      {/* Camera viewport */}
      <div className="relative flex-1 bg-black overflow-hidden">
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          playsInline
          muted
          autoPlay
        />

        {isActive && (
          <AROverlay
            detectedCards={detectedCards}
            handResult={handResult}
            winProbability={winProbability}
            videoWidth={videoDimensions.width}
            videoHeight={videoDimensions.height}
          />
        )}

        {/* Camera controls overlay */}
        <div className="absolute top-4 right-4 flex flex-col gap-2" style={{ zIndex: 20 }}>
          {isActive && (
            <button
              onClick={flipCamera}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm
                         flex items-center justify-center text-white hover:bg-black/70
                         transition-colors border border-white/20"
              title="Flip camera"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
              </svg>
            </button>
          )}
        </div>

        {/* Start/Stop button */}
        {!isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-slate-900/80 backdrop-blur-sm" style={{ zIndex: 20 }}>
            <div className="text-center px-8">
              <h2 className="text-2xl font-bold mb-2">PokerVision</h2>
              <p className="text-slate-400 text-sm">Point your camera at poker cards to detect and evaluate hands in real-time</p>
            </div>
            <button
              onClick={() => startCamera()}
              className="px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-semibold
                         rounded-2xl text-lg transition-all shadow-lg shadow-emerald-500/30
                         active:scale-95"
            >
              Start Camera
            </button>
            {error && (
              <p className="text-red-400 text-sm px-8 text-center">{error}</p>
            )}
          </div>
        )}

        {isActive && (
          <button
            onClick={stopCamera}
            className="absolute bottom-4 right-4 px-4 py-2 bg-red-500/80 hover:bg-red-500
                       text-white text-sm rounded-xl backdrop-blur-sm transition-colors"
            style={{ zIndex: 20 }}
          >
            Stop
          </button>
        )}
      </div>

      {/* Bottom panel */}
      <div className="bg-slate-900 border-t border-slate-800">
        <StatusBar stats={stats} cardCount={cards.length} />
        <HandDisplay
          cards={cards}
          handResult={handResult}
          winProbability={winProbability}
          outs={outs}
        />
      </div>
    </div>
  );
}
