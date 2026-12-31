import { encode, KEY } from '../identity';
import { SIGNALING } from '../../relays.mjs';
import type { Witness } from './log';

/**
 * Invitations: the link contains the public key of the player who invites. Whoever comes through it and starts playing
 * signs that they were there. Public relays keep this for a month, because the two are rarely online at the same time.
 * The relays see neither key: the note is found by a hash and encrypted with the key from the link.
 */
const RELAYS = (import.meta.env.VITE_RELAYS as string | undefined)?.split(',') ?? SIGNALING.slice(0, 4);
const KIND = 4712, DAYS = 30, WAIT_MS = 10_000, MAX_NOTES = 50;
const NAME = 'gisw-open-world/invite/1';

export const inviteLink = (key: string): string => `${location.origin}${location.pathname}#${document.documentElement.lang === 'de' ? 'von' : 'from'}=${key}`;
/** The public key of the player whose link has been opened */
export function invitedBy(hash = location.hash): string | null {
  const key = /^#(?:von|from)=([A-Za-z0-9_-]+)$/.exec(hash)?.[1] ?? '';
  return KEY.test(key) ? key : null;
}

const bytes = (text: string) => new TextEncoder().encode(text);
const digest = (text: string) => crypto.subtle.digest('SHA-256', bytes(text));
const tagOf = async (key: string) => encode(await digest(`${NAME}/tag|${key}`)).slice(0, 32);
const lock = async (key: string) => crypto.subtle.importKey('raw', await digest(`${NAME}/content|${key}`), 'AES-GCM', false, ['encrypt', 'decrypt']);
export async function sealNote(key: string, note: Witness): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return `${encode(iv.buffer)}.${encode(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lock(key), bytes(JSON.stringify(note))))}`;
}
export async function openNote(key: string, content: string): Promise<Witness | null> {
  try {
    const [iv, box] = content.split('.').map((part) => Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
    const { by, at, sig } = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv! }, await lock(key), box!)));
    return typeof by === 'string' && Number.isSafeInteger(at) && typeof sig === 'string' ? { by, at, sig } : null;
  } catch { return null; }
}

/** Leaves a note for the player who has invited us. Returns whether at least one relay has taken it. */
export async function leaveNote(key: string, note: Witness): Promise<boolean> {
  const { finalizeEvent, generateSecretKey } = await import('nostr-tools/pure'), at = Math.floor(Date.now() / 1000);
  const event = finalizeEvent({ kind: KIND, created_at: at, tags: [['t', await tagOf(key)], ['expiration', String(at + DAYS * 86_400)]], content: await sealNote(key, note) }, generateSecretKey());
  const taken = await Promise.all(RELAYS.map((url) => new Promise<boolean>((done) => {
    const socket = new WebSocket(url), end = (ok: boolean) => { clearTimeout(limit); socket.close(); done(ok); }, limit = setTimeout(end, WAIT_MS, false);
    socket.onopen = () => socket.send(JSON.stringify(['EVENT', event]));
    socket.onerror = () => end(false);
    socket.onmessage = ({ data }) => { try { const [type, id, ok] = JSON.parse(data); if (type === 'OK' && id === event.id) end(ok === true); } catch { /* not for us */ } };
  })));
  return taken.includes(true);
}

/** Looks for notes that guests have left and keeps listening until the returned function is called. */
export async function awaitNotes(key: string, onNote: (note: Witness) => void): Promise<() => void> {
  const tag = await tagOf(key), seen = new Set<string>();
  const sockets = RELAYS.map((url) => {
    const socket = new WebSocket(url);
    socket.onopen = () => socket.send(JSON.stringify(['REQ', 'invites', { kinds: [KIND], '#t': [tag], limit: MAX_NOTES }]));
    socket.onmessage = async ({ data }) => {
      try {
        const [type, , event] = JSON.parse(data);
        if (type !== 'EVENT' || typeof event?.content !== 'string' || event.content.length > 2000 || seen.has(event.content) || seen.size >= 4 * MAX_NOTES) return;
        seen.add(event.content);
        const note = await openNote(key, event.content); // the signature is checked when it is written down
        if (note) onNote(note);
      } catch { /* not for us */ }
    };
    return socket;
  });
  return () => { for (const socket of sockets) socket.close(); };
}
