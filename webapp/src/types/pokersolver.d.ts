declare module 'pokersolver' {
  export class Hand {
    static solve(cards: string[], game?: string, canDisqualify?: boolean): Hand;
    static winners(hands: Hand[]): Hand[];
    cardPool: { value: string; suit: string }[];
    cards: { value: string; suit: string }[];
    rank: number;
    name: string;
    descr: string;
    toString(): string;
  }
}
