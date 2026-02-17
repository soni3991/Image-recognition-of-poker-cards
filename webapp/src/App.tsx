import { useEffect, useRef, useState, useCallback } from 'react';
import { Header } from './components/UI/Header';
import { SettingsPanel } from './components/UI/SettingsPanel';
import { CameraFeed } from './components/Camera/CameraFeed';
import { useGameStore } from './store/gameStore';
import {
  DemoDetectionService,
  HybridDetectionService,
  TFJSDetectionService,
  ServerDetectionService,
} from './services/detectionService';
import type { DetectionService } from './services/detectionService';
import type { DetectionMode } from './types';

function App() {
  const { demoMode, detectionMode } = useGameStore();
  const serviceRef = useRef<DetectionService | null>(null);
  const [serviceReady, setServiceReady] = useState(false);

  const createService = useCallback((mode: DetectionMode, demo: boolean): DetectionService => {
    if (demo) return new DemoDetectionService();
    switch (mode) {
      case 'browser': return new TFJSDetectionService();
      case 'server': return new ServerDetectionService();
      case 'hybrid': return new HybridDetectionService();
    }
  }, []);

  const initService = useCallback(async (mode: DetectionMode, demo: boolean) => {
    if (serviceRef.current) {
      serviceRef.current.dispose();
    }
    setServiceReady(false);
    const service = createService(mode, demo);
    await service.init();
    serviceRef.current = service;
    setServiceReady(true);
  }, [createService]);

  useEffect(() => {
    initService(detectionMode, demoMode);
    return () => {
      serviceRef.current?.dispose();
    };
  }, [demoMode, detectionMode, initService]);

  const handleModeChange = useCallback((_mode: DetectionMode) => {
    // Service will reinitialize via useEffect when detectionMode changes in store
  }, []);

  return (
    <div className="h-dvh flex flex-col bg-slate-900 text-white overflow-hidden">
      <Header />
      <main className="flex-1 overflow-hidden">
        {serviceReady && serviceRef.current ? (
          <CameraFeed detectionService={serviceRef.current} />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-slate-400">Initializing detection engine...</p>
            </div>
          </div>
        )}
      </main>
      <SettingsPanel onModeChange={handleModeChange} />
    </div>
  );
}

export default App;
