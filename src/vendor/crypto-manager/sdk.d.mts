// The part of the Crypto Manager SDK this game uses. Source: https://github.com/ManuelB/crypto-manager, src/sdk
export interface Feedback {
  text?: string;
  recording?: Blob;
  seconds?: number;
  /** At most eight details */
  context?: Record<string, string | number | boolean | undefined>;
}
export interface Tracker {
  /** Resolves when `false` has deleted everything. */
  consent(granted: boolean): Promise<void>;
  track(name: string, data?: Record<string, string | number | boolean | undefined>): void;
  score(score: { board: string; points: number; seconds: number }): void;
  /** True once it is delivered, false if it is kept and sent later */
  feedback(feedback: Feedback): Promise<boolean>;
}
export function createTracker(options: { app: string; adminKey: string; relays?: readonly string[] }): Tracker;
export interface Row { place: number; board: string; name: string; points: number; player: string; own: boolean }
export interface View { state: 'loading' | 'ready' | 'offline'; rows: Row[] }
export interface Leaderboard {
  submit(result: { board: string; points: number; seconds: number; name?: string }): boolean;
  /** The pseudonym, or "Player" and five characters from the hash of the public key */
  nameOf(): string;
  rename(name: string): void;
  watch(which: { board?: string }, onChange: (view: View) => void): () => void;
  hasEntries(): boolean;
  removeAll(): void;
  joined(): boolean;
  join(): void;
}
export function createLeaderboard(options: {
  app: string; adminKey: string; relays?: readonly string[];
  boards: Record<string, { maxPoints: number; minSeconds: number }>;
}): Leaderboard;
