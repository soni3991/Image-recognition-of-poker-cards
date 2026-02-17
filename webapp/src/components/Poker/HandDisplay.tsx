import type { Card, HandResult } from '../../types';
import { SUIT_SYMBOLS, SUIT_COLORS } from '../../types';
import { getHandStrengthColor } from '../../services/pokerEngine';

interface HandDisplayProps {
  cards: Card[];
  handResult: HandResult | null;
  winProbability: number;
  outs: { outs: number; outsCards: Card[] };
}

export function HandDisplay({ cards, handResult, winProbability, outs }: HandDisplayProps) {
  if (cards.length === 0) {
    return (
      <div className="px-4 py-3 text-center text-slate-500 text-sm">
        No cards detected — point your camera at poker cards
      </div>
    );
  }

  const strengthColor = handResult ? getHandStrengthColor(handResult.strength) : '#64748b';

  return (
    <div className="px-4 py-3 space-y-3">
      {/* Detected cards */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-slate-500 uppercase tracking-wider font-medium mr-1">Cards</span>
        {cards.map((card, i) => (
          <span
            key={`${card.rank}-${card.suit}-${i}`}
            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg text-sm font-bold
                       bg-slate-800 border border-slate-700"
          >
            <span className="text-white">{card.rank}</span>
            <span style={{ color: SUIT_COLORS[card.suit] }}>{SUIT_SYMBOLS[card.suit]}</span>
          </span>
        ))}
      </div>

      {/* Hand evaluation */}
      {handResult && (
        <div className="flex items-center justify-between">
          <div>
            <div className="font-bold text-lg" style={{ color: strengthColor }}>
              {handResult.rank}
            </div>
            <div className="text-xs text-slate-400">{handResult.description}</div>
          </div>

          <div className="flex items-center gap-4">
            {/* Strength meter */}
            <div className="text-right">
              <div className="flex items-center gap-1.5 mb-1">
                {Array.from({ length: 10 }, (_, i) => (
                  <div
                    key={i}
                    className="w-1.5 h-4 rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: i < handResult.strength ? strengthColor : 'rgba(255,255,255,0.1)',
                    }}
                  />
                ))}
              </div>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider">Strength</span>
            </div>

            {/* Win probability */}
            {winProbability > 0 && (
              <div className="text-right">
                <div className="text-xl font-bold text-white">
                  {Math.round(winProbability * 100)}%
                </div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider">Win Prob</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Outs info */}
      {outs.outs > 0 && cards.length < 7 && (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-emerald-400 font-medium">{outs.outs} outs</span>
          <span className="text-slate-600">to improve your hand</span>
        </div>
      )}
    </div>
  );
}
