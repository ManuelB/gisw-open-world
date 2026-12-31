/**
 * Turns speech into text, but only where the browser does that on the device (Chrome 139 and newer). Other recognition
 * sends the voice to a company, and the players are children. There the player writes, or just sends the recording.
 * https://webaudio.github.io/web-speech-api/#dom-speechrecognition-processlocally
 */
import type { Lang } from './i18n';

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean; processLocally: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: (() => void) | null;
  start(track: MediaStreamTrack): void; stop(): void; abort(): void;
}
interface Options { langs: string[]; processLocally: true }
interface RecognitionClass {
  new (): Recognition; prototype: Recognition;
  available?(options: Options): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
  install?(options: Options): Promise<boolean>;
}
const CODES = { de: 'de-DE', en: 'en-US' }, options = (lang: Lang): Options => ({ langs: [CODES[lang]], processLocally: true });
/** The class is asked for anew each time, so that tests can replace it. */
function local(): RecognitionClass | null {
  const Speech = (globalThis as { SpeechRecognition?: RecognitionClass }).SpeechRecognition;
  return Speech && 'processLocally' in Speech.prototype && Speech.available && Speech.install ? Speech : null;
}

/** At once, after downloading a language pack, or not at all */
export async function speechState(lang: Lang): Promise<'ready' | 'download' | 'none'> {
  try {
    const state = await local()?.available!(options(lang));
    return state === 'available' ? 'ready' : state === 'downloadable' || state === 'downloading' ? 'download' : 'none';
  } catch { return 'none'; }
}
/** Has to follow a click. */
export async function loadSpeech(lang: Lang): Promise<boolean> {
  try { return await local()?.install!(options(lang)) ?? false; } catch { return false; }
}

/** The recognition is about this far behind the speaker. */
const REST_MS = 1500;
/** Reports everything heard so far, again and again. The result ends it and resolves after the last words. */
export function listenTo(track: MediaStreamTrack, lang: Lang, onText: (text: string) => void): () => Promise<void> {
  const Speech = local();
  if (!Speech) return async () => {};
  const recognition = new Speech();
  Object.assign(recognition, { lang: CODES[lang], continuous: true, interimResults: true });
  recognition.processLocally = true;
  if (recognition.processLocally !== true) return async () => {};
  const ended = new Promise<void>((done) => { recognition.onend = recognition.onerror = () => done(); });
  recognition.onresult = ({ results }) => onText(Array.from(results, (r) => r[0]!.transcript.trim()).filter(Boolean).join(' '));
  try { recognition.start(track); } catch { return async () => {}; }
  return async () => {
    await Promise.race([ended, new Promise((done) => setTimeout(done, REST_MS))]);
    recognition.stop();
    await Promise.race([ended, new Promise((done) => setTimeout(done, 5000))]);
    recognition.onresult = null;
    recognition.abort();
  };
}
