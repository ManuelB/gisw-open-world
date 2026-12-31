/**
 * The identity of a player: a key pair that this browser creates. The private key cannot be read, not even by this page
 * (`extractable: false`), so nobody can hand over their identity by copying a text. See docs/SICHERHEITSKONZEPT.md.
 */
export interface Identity {
  /** Public key, 87 characters */
  key: string;
  sign(text: string): Promise<string>;
}
const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' } as const, SIGNATURE = { name: 'ECDSA', hash: 'SHA-256' } as const;
export const KEY = /^[A-Za-z0-9_-]{87}$/, SIGNED = /^[A-Za-z0-9_-]{86}$/;

export const encode = (bytes: ArrayBuffer): string => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const bytes = (text: string) => new TextEncoder().encode(text);

const wrap = async (pair: CryptoKeyPair): Promise<Identity> => ({
  key: encode(await crypto.subtle.exportKey('raw', pair.publicKey)),
  sign: async (text) => encode(await crypto.subtle.sign(SIGNATURE, pair.privateKey, bytes(text))),
});
export const createIdentity = async (): Promise<Identity> => wrap(await crypto.subtle.generateKey(ALGORITHM, false, ['sign', 'verify']));

const known = new Map<string, Promise<CryptoKey>>();
export async function verify(key: string, text: string, signature: string): Promise<boolean> {
  if (!KEY.test(key) || !SIGNED.test(signature)) return false;
  try {
    let imported = known.get(key);
    if (!imported) {
      if (known.size > 500) known.clear();
      known.set(key, (imported = crypto.subtle.importKey('raw', decode(key), ALGORITHM, false, ['verify'])));
    }
    return await crypto.subtle.verify(SIGNATURE, await imported, decode(signature), bytes(text));
  } catch { return false; }
}
export const hash = async (text: string): Promise<string> => encode(await crypto.subtle.digest('SHA-256', bytes(text)));

const DB = 'gisw-open-world', STORE = 'identity';
const request = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  const open = indexedDB.open(DB, 1);
  open.onupgradeneeded = () => { open.result.createObjectStore(STORE); };
  const db = await request(open);
  const transaction = db.transaction(STORE, mode);
  transaction.oncomplete = transaction.onabort = () => db.close();
  return transaction.objectStore(STORE);
}
/** The identity of this browser. Without storage (private window) it only holds for this visit. */
export async function identity(): Promise<Identity> {
  try {
    const pair = (await request((await store('readonly')).get('me'))) as CryptoKeyPair | undefined;
    if (pair) return await wrap(pair);
    const fresh = await crypto.subtle.generateKey(ALGORITHM, false, ['sign', 'verify']);
    await request((await store('readwrite')).put(fresh, 'me'));
    return await wrap(fresh);
  } catch { return createIdentity(); }
}
export async function forgetIdentity(): Promise<void> {
  try { await request((await store('readwrite')).delete('me')); } catch { /* there was none */ }
}
