import type { DetectedCard, DetectionMode, Suit, Rank } from '../types';

export interface DetectionService {
  init(): Promise<void>;
  detect(video: HTMLVideoElement): Promise<DetectedCard[]>;
  isReady(): boolean;
  getMode(): DetectionMode;
  dispose(): void;
}

// Browser-based TensorFlow.js detection
export class TFJSDetectionService implements DetectionService {
  private tfReady = false;
  private ready = false;

  async init(): Promise<void> {
    try {
      const tf = await import('@tensorflow/tfjs');
      await tf.ready();
      // In production, load a custom-trained card detection model:
      // this.model = await tf.loadGraphModel('/models/card-detector/model.json');
      this.tfReady = true;
      this.ready = true;
      console.log('[TFJS] TensorFlow.js backend:', tf.getBackend());
    } catch (err) {
      console.warn('[TFJS] Failed to initialize:', err);
      this.ready = false;
    }
  }

  async detect(_video: HTMLVideoElement): Promise<DetectedCard[]> {
    if (!this.ready || !this.tfReady) return [];
    // When a real model is loaded, inference would look like:
    // const tensor = tf.browser.fromPixels(video).expandDims(0).div(255);
    // const predictions = await this.model.predict(tensor);
    // return this.parsePredictions(predictions);
    return [];
  }

  isReady(): boolean { return this.ready; }
  getMode(): DetectionMode { return 'browser'; }
  dispose(): void { this.ready = false; }
}

// Server-side fallback detection
export class ServerDetectionService implements DetectionService {
  private ready = false;
  private endpoint: string;
  private canvas: HTMLCanvasElement;

  constructor(endpoint = '/api/detect') {
    this.endpoint = endpoint;
    this.canvas = document.createElement('canvas');
  }

  async init(): Promise<void> {
    try {
      const res = await fetch('/api/health');
      this.ready = res.ok;
    } catch {
      this.ready = false;
    }
  }

  async detect(video: HTMLVideoElement): Promise<DetectedCard[]> {
    if (!this.ready) return [];
    this.canvas.width = 640;
    this.canvas.height = 480;
    const ctx = this.canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0, 640, 480);

    const blob = await new Promise<Blob | null>((res) => this.canvas.toBlob(res, 'image/jpeg', 0.8));
    if (!blob) return [];

    const form = new FormData();
    form.append('image', blob, 'frame.jpg');

    try {
      const res = await fetch(this.endpoint, { method: 'POST', body: form });
      if (!res.ok) return [];
      const data = await res.json();
      return data.cards as DetectedCard[];
    } catch {
      return [];
    }
  }

  isReady(): boolean { return this.ready; }
  getMode(): DetectionMode { return 'server'; }
  dispose(): void { this.ready = false; }
}

// Hybrid: tries browser first, falls back to server
export class HybridDetectionService implements DetectionService {
  private browser: TFJSDetectionService;
  private server: ServerDetectionService;
  private browserFailed = false;

  constructor(serverEndpoint?: string) {
    this.browser = new TFJSDetectionService();
    this.server = new ServerDetectionService(serverEndpoint);
  }

  async init(): Promise<void> {
    await Promise.all([this.browser.init(), this.server.init()]);
  }

  async detect(video: HTMLVideoElement): Promise<DetectedCard[]> {
    if (!this.browserFailed && this.browser.isReady()) {
      const results = await this.browser.detect(video);
      if (results.length > 0) return results;
    }
    if (this.server.isReady()) {
      return this.server.detect(video);
    }
    return [];
  }

  isReady(): boolean { return this.browser.isReady() || this.server.isReady(); }
  getMode(): DetectionMode { return 'hybrid'; }
  dispose(): void {
    this.browser.dispose();
    this.server.dispose();
  }
}

// Demo detection service for testing without a real model
export class DemoDetectionService implements DetectionService {
  private ready = false;
  private frameCount = 0;
  private currentCards: DetectedCard[] = [];
  private lastSwap = 0;

  async init(): Promise<void> {
    this.ready = true;
    this.generateRandomHand();
  }

  private generateRandomHand(): void {
    const suits: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
    const ranks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const count = 2 + Math.floor(Math.random() * 4); // 2-5 cards
    const used = new Set<string>();
    this.currentCards = [];

    for (let i = 0; i < count; i++) {
      let suit: Suit, rank: Rank, key: string;
      do {
        suit = suits[Math.floor(Math.random() * suits.length)];
        rank = ranks[Math.floor(Math.random() * ranks.length)];
        key = `${rank}-${suit}`;
      } while (used.has(key));
      used.add(key);

      const spacing = 640 / (count + 1);
      this.currentCards.push({
        suit,
        rank,
        confidence: 0.85 + Math.random() * 0.14,
        bbox: {
          x: spacing * (i + 1) - 40 + (Math.random() - 0.5) * 20,
          y: 160 + (Math.random() - 0.5) * 60,
          width: 70 + Math.random() * 20,
          height: 100 + Math.random() * 20,
        },
      });
    }
  }

  async detect(_video: HTMLVideoElement): Promise<DetectedCard[]> {
    this.frameCount++;
    const now = Date.now();

    // Swap cards every 4 seconds
    if (now - this.lastSwap > 4000) {
      this.lastSwap = now;
      this.generateRandomHand();
    }

    // Add slight jitter to bounding boxes for realism
    return this.currentCards.map((card) => ({
      ...card,
      confidence: Math.min(0.99, card.confidence + (Math.random() - 0.5) * 0.03),
      bbox: {
        ...card.bbox,
        x: card.bbox.x + (Math.random() - 0.5) * 3,
        y: card.bbox.y + (Math.random() - 0.5) * 3,
      },
    }));
  }

  isReady(): boolean { return this.ready; }
  getMode(): DetectionMode { return 'browser'; }
  dispose(): void { this.ready = false; }
}
