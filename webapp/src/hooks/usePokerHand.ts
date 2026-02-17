import { useMemo } from 'react';
import type { DetectedCard, Card, HandResult } from '../types';
import { evaluateHand, estimateWinProbability, calculateOuts } from '../services/pokerEngine';

export function usePokerHand(detectedCards: DetectedCard[]) {
  const cards: Card[] = useMemo(() => {
    // Deduplicate cards by rank+suit
    const seen = new Set<string>();
    return detectedCards
      .filter((c) => c.confidence > 0.6)
      .filter((c) => {
        const key = `${c.rank}-${c.suit}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map(({ suit, rank }) => ({ suit, rank }));
  }, [detectedCards]);

  const handResult: HandResult | null = useMemo(() => {
    return evaluateHand(cards);
  }, [cards]);

  const winProbability = useMemo(() => {
    if (cards.length < 2) return 0;
    // Use first 2 as hole cards, rest as community
    const hole = cards.slice(0, 2);
    const community = cards.slice(2);
    return estimateWinProbability(hole, community, 500);
  }, [cards]);

  const outs = useMemo(() => {
    if (cards.length < 2 || cards.length >= 7) return { outs: 0, outsCards: [] };
    const hole = cards.slice(0, 2);
    const community = cards.slice(2);
    return calculateOuts(hole, community);
  }, [cards]);

  return { cards, handResult, winProbability, outs };
}
