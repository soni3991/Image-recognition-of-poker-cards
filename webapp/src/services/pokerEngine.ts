import type { Card, HandResult, HandRank, Rank, Suit } from '../types';
import { RANK_VALUES } from '../types';

const HAND_STRENGTH: Record<HandRank, number> = {
  'High Card': 1,
  'One Pair': 2,
  'Two Pair': 3,
  'Three of a Kind': 4,
  'Straight': 5,
  'Flush': 6,
  'Full House': 7,
  'Four of a Kind': 8,
  'Straight Flush': 9,
  'Royal Flush': 10,
};

function groupByRank(cards: Card[]): Map<Rank, Card[]> {
  const groups = new Map<Rank, Card[]>();
  for (const card of cards) {
    const existing = groups.get(card.rank) ?? [];
    existing.push(card);
    groups.set(card.rank, existing);
  }
  return groups;
}

function groupBySuit(cards: Card[]): Map<Suit, Card[]> {
  const groups = new Map<Suit, Card[]>();
  for (const card of cards) {
    const existing = groups.get(card.suit) ?? [];
    existing.push(card);
    groups.set(card.suit, existing);
  }
  return groups;
}

function sortByRank(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);
}

function isConsecutive(values: number[]): boolean {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  if (sorted.length < 5) return false;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - sorted[i - 1] !== 1) return false;
  }
  return true;
}

function findStraight(cards: Card[]): Card[] | null {
  const unique = new Map<number, Card>();
  for (const card of cards) {
    const val = RANK_VALUES[card.rank];
    if (!unique.has(val)) unique.set(val, card);
  }
  // Ace-low straight: A-2-3-4-5
  if (unique.has(14)) {
    unique.set(1, { ...unique.get(14)!, rank: 'A' });
  }

  const values = [...unique.keys()].sort((a, b) => b - a);
  for (let i = 0; i <= values.length - 5; i++) {
    const window = values.slice(i, i + 5);
    if (isConsecutive(window)) {
      return window.map((v) => unique.get(v)!);
    }
  }
  return null;
}

function evaluate5(cards: Card[]): HandResult {
  const sorted = sortByRank(cards);
  const rankGroups = groupByRank(cards);
  const suitGroups = groupBySuit(cards);

  const isFlush = [...suitGroups.values()].some((g) => g.length >= 5);
  const straight = findStraight(cards);
  const isStraight = straight !== null;

  const counts = [...rankGroups.entries()]
    .map(([rank, group]) => ({ rank, count: group.length }))
    .sort((a, b) => b.count - a.count || RANK_VALUES[b.rank] - RANK_VALUES[a.rank]);

  // Royal Flush
  if (isFlush && isStraight) {
    const flushSuit = [...suitGroups.entries()].find(([_, g]) => g.length >= 5)![0];
    const flushCards = suitGroups.get(flushSuit)!;
    const flushStraight = findStraight(flushCards);
    if (flushStraight) {
      const values = flushStraight.map((c) => RANK_VALUES[c.rank]);
      if (Math.max(...values) === 14 && Math.min(...values) === 10) {
        return { rank: 'Royal Flush', cards: flushStraight, description: 'Royal Flush!', strength: 10 };
      }
      const highCard = flushStraight[0].rank;
      return {
        rank: 'Straight Flush',
        cards: flushStraight,
        description: `Straight Flush, ${highCard} high`,
        strength: 9,
      };
    }
  }

  // Four of a Kind
  if (counts[0].count === 4) {
    return {
      rank: 'Four of a Kind',
      cards: sorted,
      description: `Four ${counts[0].rank}s`,
      strength: 8,
    };
  }

  // Full House
  if (counts[0].count === 3 && counts[1].count >= 2) {
    return {
      rank: 'Full House',
      cards: sorted,
      description: `${counts[0].rank}s full of ${counts[1].rank}s`,
      strength: 7,
    };
  }

  // Flush
  if (isFlush) {
    const flushSuit = [...suitGroups.entries()].find(([_, g]) => g.length >= 5)![0];
    const flushCards = sortByRank(suitGroups.get(flushSuit)!).slice(0, 5);
    return {
      rank: 'Flush',
      cards: flushCards,
      description: `Flush, ${flushCards[0].rank} high`,
      strength: 6,
    };
  }

  // Straight
  if (isStraight) {
    return {
      rank: 'Straight',
      cards: straight!,
      description: `Straight, ${straight![0].rank} high`,
      strength: 5,
    };
  }

  // Three of a Kind
  if (counts[0].count === 3) {
    return {
      rank: 'Three of a Kind',
      cards: sorted,
      description: `Three ${counts[0].rank}s`,
      strength: 4,
    };
  }

  // Two Pair
  if (counts[0].count === 2 && counts[1].count === 2) {
    return {
      rank: 'Two Pair',
      cards: sorted,
      description: `${counts[0].rank}s and ${counts[1].rank}s`,
      strength: 3,
    };
  }

  // One Pair
  if (counts[0].count === 2) {
    return {
      rank: 'One Pair',
      cards: sorted,
      description: `Pair of ${counts[0].rank}s`,
      strength: 2,
    };
  }

  // High Card
  return {
    rank: 'High Card',
    cards: sorted,
    description: `${sorted[0].rank} high`,
    strength: 1,
  };
}

function combinations<T>(arr: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const [first, ...rest] = arr;
  const withFirst = combinations(rest, k - 1).map((c) => [first, ...c]);
  const withoutFirst = combinations(rest, k);
  return [...withFirst, ...withoutFirst];
}

export function evaluateHand(cards: Card[]): HandResult | null {
  if (cards.length < 2) return null;

  if (cards.length <= 5) {
    return evaluate5(cards);
  }

  // Find the best 5-card hand from available cards
  const allCombos = combinations(cards, 5);
  let best: HandResult | null = null;

  for (const combo of allCombos) {
    const result = evaluate5(combo);
    if (!best || HAND_STRENGTH[result.rank] > HAND_STRENGTH[best.rank]) {
      best = result;
    }
  }

  return best;
}

export function calculateOuts(holeCards: Card[], communityCards: Card[]): { outs: number; outsCards: Card[] } {
  const known = [...holeCards, ...communityCards];
  const currentHand = evaluateHand(known);
  if (!currentHand) return { outs: 0, outsCards: [] };

  const allSuits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const allRanks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const outsCards: Card[] = [];

  for (const suit of allSuits) {
    for (const rank of allRanks) {
      if (known.some((c) => c.suit === suit && c.rank === rank)) continue;
      const hypothetical = [...known, { suit, rank }];
      const newHand = evaluateHand(hypothetical);
      if (newHand && HAND_STRENGTH[newHand.rank] > HAND_STRENGTH[currentHand.rank]) {
        outsCards.push({ suit, rank });
      }
    }
  }

  return { outs: outsCards.length, outsCards };
}

export function estimateWinProbability(holeCards: Card[], communityCards: Card[], simulations = 1000): number {
  if (holeCards.length < 2) return 0;

  const allSuits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
  const allRanks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  const known = [...holeCards, ...communityCards];
  const deck: Card[] = [];
  for (const suit of allSuits) {
    for (const rank of allRanks) {
      if (!known.some((c) => c.suit === suit && c.rank === rank)) {
        deck.push({ suit, rank });
      }
    }
  }

  let wins = 0;
  const communityNeeded = 5 - communityCards.length;

  for (let i = 0; i < simulations; i++) {
    const shuffled = [...deck].sort(() => Math.random() - 0.5);
    const extraCommunity = shuffled.slice(0, communityNeeded);
    const oppCards = shuffled.slice(communityNeeded, communityNeeded + 2);

    const fullCommunity = [...communityCards, ...extraCommunity];
    const myHand = evaluateHand([...holeCards, ...fullCommunity]);
    const oppHand = evaluateHand([...oppCards, ...fullCommunity]);

    if (myHand && oppHand) {
      if (HAND_STRENGTH[myHand.rank] > HAND_STRENGTH[oppHand.rank]) {
        wins++;
      } else if (HAND_STRENGTH[myHand.rank] === HAND_STRENGTH[oppHand.rank]) {
        wins += 0.5; // tie counts as half win
      }
    }
  }

  return wins / simulations;
}

export function getHandStrengthColor(strength: number): string {
  if (strength >= 8) return '#22c55e'; // green
  if (strength >= 6) return '#3b82f6'; // blue
  if (strength >= 4) return '#eab308'; // yellow
  if (strength >= 2) return '#f97316'; // orange
  return '#ef4444'; // red
}

export function formatCard(card: Card): string {
  const suitSymbols: Record<Suit, string> = {
    spades: '\u2660', hearts: '\u2665', diamonds: '\u2666', clubs: '\u2663',
  };
  return `${card.rank}${suitSymbols[card.suit]}`;
}
