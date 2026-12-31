import { lang, type Lang } from './i18n';
import { load, save } from './dom';

let context: AudioContext | null = null;
let on = load('sound') !== 'off';
export const soundOn = () => on;
const silence = new Set<string>();
/** Keeps the sounds of the game quiet as long as there is a reason: a learning video plays, or a recording runs. */
export function hush(reason: 'video' | 'recording', value: boolean): void {
  if (value) { silence.add(reason); globalThis.speechSynthesis?.cancel(); } else silence.delete(reason);
}
export function setSound(value: boolean): void {
  on = value;
  save('sound', value ? null : 'off');
  if (!value) globalThis.speechSynthesis?.cancel();
}

function tone(frequency: number, at: number, length: number, type: OscillatorType = 'sine', volume = 0.12): void {
  context ??= new AudioContext();
  void context.resume();
  const start = context.currentTime + at, osc = context.createOscillator(), gain = context.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(context.destination);
  osc.start(start);
  osc.stop(start + length);
}
const SOUNDS = {
  good: () => { tone(660, 0, 0.12); tone(990, 0.08, 0.2); },
  bad: () => tone(160, 0, 0.22, 'triangle', 0.16),
  tick: () => tone(520, 0, 0.1, 'triangle'),
  go: () => { tone(784, 0, 0.35, 'triangle'); tone(1175, 0, 0.35); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle')),
  ring: () => [0, 0.18, 0.36].forEach((at) => tone(880, at, 0.14)),
  door: () => { tone(330, 0, 0.12, 'triangle'); tone(440, 0.1, 0.16, 'triangle'); },
  rep: () => tone(740, 0, 0.09, 'square', 0.05),
};
export function play(name: keyof typeof SOUNDS): void {
  if (on && !silence.size) SOUNDS[name]();
}

/** Reads something aloud. A new sentence interrupts the old one, so that counting keeps up. */
export function speak(text: string, language: Lang = lang, rate = 1): void {
  if (!on || silence.size || !('speechSynthesis' in globalThis)) return;
  const say = new SpeechSynthesisUtterance(text);
  say.lang = language === 'de' ? 'de-DE' : 'en-US';
  const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(language));
  if (voice) say.voice = voice;
  say.rate = rate;
  speechSynthesis.cancel();
  speechSynthesis.speak(say);
}
