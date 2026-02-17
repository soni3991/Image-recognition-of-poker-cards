import { useGameStore } from '../../store/gameStore';

export function Header() {
  const { toggleSettings, demoMode, handsAnalyzed } = useGameStore();

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-sm">
          PV
        </div>
        <div>
          <h1 className="text-sm font-bold text-white leading-tight">PokerVision</h1>
          <p className="text-[10px] text-slate-500 leading-tight">
            {demoMode ? 'Demo Mode' : 'Live Detection'}
            {handsAnalyzed > 0 && ` \u00B7 ${handsAnalyzed} hands`}
          </p>
        </div>
      </div>

      <button
        onClick={toggleSettings}
        className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center
                   text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      </button>
    </header>
  );
}
