import type { DetectionStats } from '../../types';

interface StatusBarProps {
  stats: DetectionStats;
  cardCount: number;
}

export function StatusBar({ stats, cardCount }: StatusBarProps) {
  return (
    <div className="flex items-center justify-between px-4 py-2 text-xs text-slate-500 border-b border-slate-800/50">
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              backgroundColor: stats.modelLoaded ? '#22c55e' : '#ef4444',
            }}
          />
          {stats.modelLoaded ? 'Model Ready' : 'Loading...'}
        </span>
        <span className="text-slate-700">|</span>
        <span>{stats.mode.toUpperCase()}</span>
      </div>

      <div className="flex items-center gap-3">
        <span>{cardCount} card{cardCount !== 1 ? 's' : ''}</span>
        <span className="text-slate-700">|</span>
        <span>{stats.fps} FPS</span>
        <span className="text-slate-700">|</span>
        <span>{stats.inferenceTime}ms</span>
      </div>
    </div>
  );
}
