import type { Feedback, Leaderboard, Tracker, View } from './vendor/crypto-manager/sdk.mjs';
import { load, save } from './dom';
import { BOARDS } from './games/stations';
import { forgetIdentity } from './identity';
import { STATISTICS } from '../relays.mjs';

/**
 * Statistics and leaderboards through Crypto Manager (https://github.com/ManuelB/crypto-manager). The SDK is only
 * loaded after consent. Copies of this repository on other hosts must not send anything to the owner of the website.
 */
const TEST_RELAYS = import.meta.env.VITE_RELAYS as string | undefined;
/** With relays for tests, the key can be one for tests as well. */
const TEST_KEY = TEST_RELAYS && (import.meta.env.VITE_ADMIN_KEY as string | undefined);
const OWNER = { app: 'gisw-open-world', adminKey: TEST_KEY || 'npub1v9jg42gjfgvdn5gczftl96xe6a4dz0mz3gdassmqud0phkku60nsdz7zqz' };
export const live = !!TEST_RELAYS || location.hostname === 'manuelb.github.io';
/** Counts up whenever the question on the start screen names more data than before. */
const YES = 'yes-3';

let tracker: Tracker | null = null;
let board: Leaderboard | null = null;

export const hasConsent = () => load('consent') === YES;

/** Returns five characters from the hash of the public key. They name players who have not chosen a nickname. */
export async function agree(nickname: string): Promise<string> {
  save('consent', YES);
  const { createTracker, createLeaderboard } = await import('./vendor/crypto-manager/sdk.mjs');
  const options = { ...OWNER, ...(TEST_RELAYS ? { relays: TEST_RELAYS.split(',') } : {}) };
  if (live) {
    tracker = createTracker(options);
    void tracker.consent(true);
  }
  board = createLeaderboard({ ...options, boards: BOARDS });
  let id = load('id');
  if (!id) {
    id = /([0-9a-f]{5})$/.exec(board.nameOf())?.[1] ?? Math.random().toString(16).slice(2, 7);
    save('id', id);
  }
  if (live) board.rename(nickname);
  return id;
}

/** Never pass on anything a player has typed. The one exception is sendFeedback, where they do it on purpose. */
export function track(name: string, details: Record<string, string | number | boolean> = {}): void {
  tracker?.track(name, details);
}

/**
 * Text and recording for the owner, encrypted, after a press on "Send". Resolves with false if it could not be delivered
 * yet: then the browser keeps it for up to a week and tries again, also on the next visit.
 */
export async function sendFeedback(feedback: Feedback): Promise<boolean> {
  if (!tracker) throw new Error('only on the published site, and only after consent');
  return tracker.feedback(feedback);
}

/** Returns whether this is the best result so far. */
export function submit(boardId: string, points: number, seconds: number): boolean {
  if (!live || points <= 0) return false;
  const result = { board: boardId, points, seconds };
  tracker?.score(result);
  return board?.submit(result) ?? false;
}

export function watch(boardId: string, onChange: (view: View) => void): () => void {
  return live && board ? board.watch({ board: boardId }, onChange) : () => {};
}

export async function withdraw(): Promise<void> {
  let removals: { id: string }[] = [];
  if (live) {
    board?.removeAll();
    removals = JSON.parse(localStorage.getItem(`cm:${OWNER.app}:scores-outbox`) ?? '[]');
  }
  await tracker?.consent(false); // also deletes feedback that has not been sent yet
  for (const key of ['consent', 'id', 'name', 'look', 'sound', 'dnd', 'videos', 'mic', 'cam', 'quests', 'pinned', 'film', 'bus-to', 'bus-from', 'invited', 'invited-by']) save(key, null);
  await forgetIdentity();
  // The SDK is content with one relay. A removal has to reach every relay that may hold the entry, and there is no next visit.
  if (removals.length) await Promise.all((TEST_RELAYS?.split(',') ?? STATISTICS).map((url) => tell(url, removals)));
}

/** Sends events to one relay and waits until it has answered all of them. Refused ones are repeated, for 12 seconds at most. */
function tell(url: string, events: { id: string }[]): Promise<void> {
  return new Promise((done) => {
    const open = new Set(events.map((e) => e.id)), socket = new WebSocket(url);
    const send = () => { if (socket.readyState === WebSocket.OPEN) for (const e of events) if (open.has(e.id)) socket.send(JSON.stringify(['EVENT', e])); };
    const again = setInterval(send, 3000), end = () => { clearInterval(again); clearTimeout(limit); socket.close(); done(); }, limit = setTimeout(end, 12000);
    socket.onopen = send;
    socket.onerror = end;
    socket.onmessage = ({ data }) => {
      try {
        const [type, id, accepted, reason] = JSON.parse(data);
        if (type === 'OK' && (accepted || /^(duplicate|replaced|deleted|blocked)/.test(String(reason)))) open.delete(id);
      } catch { /* not for us */ }
      if (!open.size) end();
    };
  });
}
