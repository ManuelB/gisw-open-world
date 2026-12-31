import './videos.css';
import * as THREE from 'three';
import { hush } from '../audio';
import { $, el, load, save } from '../dom';
import { lang, say, type Lang } from '../i18n';
import type { Zone } from '../world/kit';
import { Signs } from './signs';
import { THINGS, VIDEOS } from './things';
import { type Me, type Place, Watch } from './watch';

const HOST = 'https://www.youtube-nocookie.com', clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const FLAGS: Record<Lang, string> = { de: '🇩🇪', en: '🇺🇸' }, FULL: Record<Lang, string> = { de: 'Deutsch', en: 'English' };

/**
 * Learning videos: whoever stands still in front of a thing sees a short film about it, whoever walks on does not any more.
 * Nothing is loaded from YouTube before the player has agreed (`allowed`), and only their own embedded player is used, without their script.
 */
export class Videos {
  private readonly watch = new Watch();
  private readonly signs = new Map<Zone, Signs>();
  private readonly box = el('section', { id: 'video', hidden: true });
  private readonly line = el('i', { id: 'video-line', hidden: true });
  private frame: HTMLIFrameElement | null = null;
  private shown: Place | null = null;
  private zone: Zone | null = null;
  private language: Lang = lang;
  private calling = false;
  private playing = false;
  private tabbed = false;

  constructor(private readonly onClose: () => void) {
    document.body.append(this.line, this.box);
    addEventListener('message', (event) => { if (this.frame && event.source === this.frame.contentWindow && event.origin === HOST) this.hear(event.data); });
    addEventListener('keydown', (event) => { this.tabbed = event.key === 'Tab'; if (event.key === 'Escape' && this.shown && $('panel').hidden) this.close(); });
    // A click into the player takes the keyboard with it. We take it back, or nobody could walk away. Who came with the Tab key wants to stay.
    addEventListener('blur', () => { if (!this.tabbed) setTimeout(() => { if (this.frame && document.activeElement === this.frame && !document.fullscreenElement) this.onClose(); }, 250); });
  }

  /** null: not asked yet */
  get allowed(): boolean | null { const v = load('videos'); return v === null ? null : v === 'on'; }
  set allowed(value: boolean | null) { save('videos', value === null ? null : value ? 'on' : 'off'); }

  /** A few times per second */
  tick(now: number, zone: Zone, me: Me, busy: boolean, calling: boolean): void {
    if (zone !== this.zone) { this.zone = zone; if (!this.signs.has(zone)) this.signs.set(zone, this.place(zone)); }
    const signs = this.signs.get(zone)!, allowed = this.allowed;
    signs.points.visible = allowed !== false;
    if (calling && !this.calling) this.tell('mute');
    this.calling = calling;
    const next = this.watch.step(now, signs.places, me, busy || allowed === false);
    if (next !== this.shown) { this.shown = next; this.language = lang; this.show(); }
  }
  private place(zone: Zone): Signs {
    const { x: ox, z: oz } = zone.group.position;
    const signs = new Signs(THINGS[zone.id].flatMap((thing) => thing.at.map(([x, z]): Place => ({ thing, x: x + ox, y: zone.ground?.(x + ox, z + oz) ?? 0, z: z + oz }))), ox, zone.height ? 30 : 45);
    zone.group.add(signs.points);
    return signs;
  }

  /** Before every picture: the line from the thing to its film */
  follow(camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer): void {
    if (!this.zone) return;
    this.signs.get(this.zone)?.update(this.shown, renderer.domElement.height, camera.fov);
    if (!this.shown) return;
    const p = new THREE.Vector3(this.shown.x, this.shown.y + this.shown.thing.h, this.shown.z).project(camera), b = this.box.getBoundingClientRect();
    const x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight, inside = x > b.left - 20 && x < b.right + 20 && y > b.top - 20 && y < b.bottom + 20;
    this.line.hidden = p.z > 1 || inside || x < 0 || x > innerWidth || y < 0 || y > innerHeight;
    if (this.line.hidden) return;
    const fx = Math.min(b.right - 3, Math.max(b.left + 3, x)), fy = Math.min(b.bottom - 3, Math.max(b.top + 3, y)), l = Math.max(0, Math.hypot(x - fx, y - fy) - innerHeight * 0.02);
    this.line.style.cssText = `width:${l.toFixed(1)}px;transform:translate(${fx.toFixed(1)}px,${fy.toFixed(1)}px) rotate(${Math.atan2(y - fy, x - fx).toFixed(4)}rad)`;
  }

  close(): void { this.watch.close(); this.shown = null; this.show(); this.onClose(); }

  private show(): void {
    this.frame?.remove(); this.frame = null; this.playing = false;
    hush('video', false);
    this.box.hidden = this.line.hidden = !this.shown;
    if (!this.shown) { this.box.replaceChildren(); return; }
    const { thing } = this.shown, name = say(...thing.name), close = el('button', { 'aria-label': say('Video schließen', 'Close the video'), onclick: () => this.close() }, '✕');
    this.box.setAttribute('aria-label', say(`Lernvideo: ${name}`, `Learning video: ${name}`));
    if (this.allowed === null) {
      const answer = (yes: boolean) => () => { this.allowed = yes; if (yes) this.show(); else this.close(); };
      this.box.replaceChildren(el('header', {}, el('strong', {}, `▶ ${name}`), close),
        el('p', {}, say('Hier gibt es ein Lernvideo. Die Videos kommen von YouTube (Google). YouTube erfährt dabei deine IP-Adresse. Unter 16? Frag deine Eltern.', 'There is a learning video here. The videos come from YouTube (Google), which gets to know your IP address. Under 16? Ask your parents.')),
        el('div', { class: 'row' }, el('button', { class: 'primary', onclick: answer(true) }, say('Videos zeigen', 'Show videos')), el('button', { onclick: answer(false) }, say('Nein, danke', 'No, thanks'))));
      return;
    }
    const languages = (['de', 'en'] as const).filter((l) => thing[l]), now = thing[this.language] ? this.language : languages[0]!, id = thing[now]!, video = VIDEOS[id]!;
    this.box.replaceChildren(
      el('header', {}, el('strong', {}, name), ...(languages.length > 1 ? languages.map((l) => el('button', { 'aria-label': FULL[l], title: FULL[l], 'aria-pressed': String(l === now), onclick: () => { this.language = l; this.show(); this.onClose(); } }, FLAGS[l])) : []), close),
      el('div', { class: 'player' }, this.frame = this.player(id, now)),
      el('p', { class: 'dim', title: video.title }, el('span', {}, video.title), el('span', {}, video.channel), el('span', {}, `${clock(video.seconds)}${languages.length < 2 ? ` · ${now === 'de' ? say('nur auf Deutsch', 'only in German') : say('nur auf Englisch', 'only in English')}` : ''}`)));
    hush('video', !this.calling);
  }

  private player(id: string, language: Lang): HTMLIFrameElement {
    // Subtitles help everybody who hears the language as a second one, and during a call there is no sound.
    const captions = VIDEOS[id]!.captions.includes(language) && (this.calling || language !== lang);
    const query = new URLSearchParams({ autoplay: '1', rel: '0', playsinline: '1', enablejsapi: '1', origin: location.origin, hl: lang, cc_lang_pref: language, ...(captions && { cc_load_policy: '1' }), ...(this.calling && { mute: '1' }) });
    const frame = el('iframe', { src: `${HOST}/embed/${id}?${query}`, title: VIDEOS[id]!.title, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
    frame.addEventListener('load', () => {
      frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'video', channel: 'widget' }), HOST);
      this.tell('addEventListener', 'onError');
      // Some browsers only start films without sound by themselves.
      setTimeout(() => { if (frame === this.frame && !this.playing) { this.tell('mute'); this.tell('playVideo'); } }, 3500);
    });
    return frame;
  }
  private tell(func: string, ...args: string[]): void { this.frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), HOST); }
  /** What the player says about itself. If it says nothing, everything works all the same. */
  private hear(data: unknown): void {
    let message: { event?: string; info?: unknown };
    try { message = JSON.parse(String(data)); } catch { return; }
    if (message.event === 'onError') return this.end(say('Dieses Video lässt sich gerade nicht abspielen.', 'This video cannot be played right now.'));
    const state = (message.info as { playerState?: number } | null)?.playerState;
    if (state === 1 || state === 3) this.playing = true;
    if (state === 0 && this.playing) this.end(''); // instead of suggestions for other videos
  }
  private end(text: string): void {
    this.frame?.parentElement?.replaceChildren(el('div', {}, text && el('p', {}, text), el('button', { class: 'primary', onclick: () => { this.show(); this.onClose(); } }, `↻ ${say('Noch einmal', 'Once again')}`)));
    this.frame = null;
    hush('video', false);
  }
}
