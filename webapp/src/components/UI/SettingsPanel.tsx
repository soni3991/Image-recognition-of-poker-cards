import { useGameStore } from '../../store/gameStore';
import type { DetectionMode } from '../../types';

interface SettingsPanelProps {
  onModeChange: (mode: DetectionMode) => void;
}

export function SettingsPanel({ onModeChange }: SettingsPanelProps) {
  const {
    showSettings,
    toggleSettings,
    detectionMode,
    setDetectionMode,
    demoMode,
    setDemoMode,
  } = useGameStore();

  if (!showSettings) return null;

  const handleModeChange = (mode: DetectionMode) => {
    setDetectionMode(mode);
    onModeChange(mode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={toggleSettings} />
      <div className="relative w-full max-w-lg bg-slate-900 rounded-t-2xl border-t border-slate-700 p-6 pb-8
                      animate-slide-up">
        <div className="w-10 h-1 bg-slate-700 rounded-full mx-auto mb-6" />

        <h2 className="text-lg font-bold mb-6">Settings</h2>

        {/* Demo mode toggle */}
        <div className="flex items-center justify-between py-3 border-b border-slate-800">
          <div>
            <div className="text-sm font-medium">Demo Mode</div>
            <div className="text-xs text-slate-500">Simulate card detection without a model</div>
          </div>
          <button
            onClick={() => setDemoMode(!demoMode)}
            className={`w-11 h-6 rounded-full transition-colors relative ${
              demoMode ? 'bg-emerald-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                demoMode ? 'left-[22px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        {/* Detection mode */}
        <div className="py-3 border-b border-slate-800">
          <div className="text-sm font-medium mb-3">Detection Mode</div>
          <div className="grid grid-cols-3 gap-2">
            {(['browser', 'server', 'hybrid'] as DetectionMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => handleModeChange(mode)}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  detectionMode === mode
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {mode === 'browser' ? 'In-Browser' : mode === 'server' ? 'Server' : 'Hybrid'}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-600 mt-2">
            {detectionMode === 'browser' && 'ML model runs entirely on your device. Works offline.'}
            {detectionMode === 'server' && 'Frames sent to server for detection. Requires backend.'}
            {detectionMode === 'hybrid' && 'Tries browser first, falls back to server for complex scenes.'}
          </p>
        </div>

        {/* About */}
        <div className="py-3">
          <div className="text-sm font-medium mb-1">About</div>
          <p className="text-xs text-slate-500">
            PokerVision uses computer vision and machine learning to detect poker cards in real-time.
            Built with React, TensorFlow.js, and modern web APIs.
          </p>
        </div>

        <button
          onClick={toggleSettings}
          className="w-full mt-4 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm font-medium transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
