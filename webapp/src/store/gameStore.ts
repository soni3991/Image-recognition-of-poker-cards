import { create } from 'zustand';
import type { DetectionMode, GamePhase, Card } from '../types';

interface GameState {
  // Detection settings
  detectionMode: DetectionMode;
  setDetectionMode: (mode: DetectionMode) => void;

  // Game tracking
  gamePhase: GamePhase;
  setGamePhase: (phase: GamePhase) => void;

  // Locked cards (manually confirmed)
  lockedCards: Card[];
  lockCard: (card: Card) => void;
  unlockCard: (card: Card) => void;
  clearLockedCards: () => void;

  // UI state
  showSettings: boolean;
  toggleSettings: () => void;
  demoMode: boolean;
  setDemoMode: (enabled: boolean) => void;

  // Stats
  handsAnalyzed: number;
  incrementHandsAnalyzed: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  detectionMode: 'hybrid',
  setDetectionMode: (mode) => set({ detectionMode: mode }),

  gamePhase: 'idle',
  setGamePhase: (phase) => set({ gamePhase: phase }),

  lockedCards: [],
  lockCard: (card) =>
    set((state) => {
      if (state.lockedCards.some((c) => c.rank === card.rank && c.suit === card.suit)) {
        return state;
      }
      return { lockedCards: [...state.lockedCards, card] };
    }),
  unlockCard: (card) =>
    set((state) => ({
      lockedCards: state.lockedCards.filter(
        (c) => !(c.rank === card.rank && c.suit === card.suit)
      ),
    })),
  clearLockedCards: () => set({ lockedCards: [] }),

  showSettings: false,
  toggleSettings: () => set((state) => ({ showSettings: !state.showSettings })),
  demoMode: true,
  setDemoMode: (enabled) => set({ demoMode: enabled }),

  handsAnalyzed: 0,
  incrementHandsAnalyzed: () => set((state) => ({ handsAnalyzed: state.handsAnalyzed + 1 })),
}));
