import { $, el, load, save, toast } from './dom';
import { play } from './audio';
import { t } from './i18n';
import type { Net } from './net';
import { circleOf, type Point } from './closeness';
import type { CallMessage } from './protocol';
import { track } from './stats';

interface Context {
  net: Net;
  nameOf(user: string): string;
  me: Point;
  /** Everybody else in the same place */
  others(): ReadonlyMap<string, Point>;
  /** Whether a chat starts by itself */
  auto(): boolean;
}
/** Running past somebody is not a meeting. After the last goodbye the camera stays ready for a moment. */
const DWELL_MS = 700, GRACE_MS = 6000;
/** A camera that does not answer, or a question of the browser that nobody has answered yet, must not keep people apart. */
const PATIENCE_MS = 3000;
type Kind = 'audio' | 'video';

/**
 * Video chat with everyone who stands close by. It starts when people come together and ends when they part.
 * Nobody gets our picture or sound before our own browser has seen them close by and they have said the same about us.
 */
export class Calls {
  /** People we have told that we are here, people who have told us, and those where both is true */
  private readonly mine = new Set<string>();
  private readonly theirs = new Set<string>();
  private readonly links = new Set<string>();
  private readonly since = new Map<string, number>();
  private readonly tiles = new Map<string, HTMLElement>();
  private readonly streams = new Map<string, MediaStream>();
  /** Who gets our picture and sound */
  private readonly given = new Set<string>();
  private media: MediaStream | null = null;
  /** What the player has chosen for this meeting. It is forgotten as soon as they are alone. */
  private choice: boolean | null = null;
  private refused = false;
  private opening = false;
  private awake = false;
  private hushed = false;
  private aloneSince = 0;

  constructor(private readonly ctx: Context) {
    $('call-chat').addEventListener('submit', (event) => {
      event.preventDefault();
      const input = $<HTMLInputElement>('call-text'), text = input.value.trim().slice(0, 200);
      if (!text || !this.active) return;
      input.value = '';
      this.ctx.net.call({ t: 'chat', text }, [...this.links]);
      this.line(t('you'), text);
    });
    $('call-mic').addEventListener('click', () => void this.toggle('audio'));
    $('call-cam').addEventListener('click', () => void this.toggle('video'));
    $('call-write').addEventListener('click', () => $('call').classList.toggle('writing'));
    $('call-end').addEventListener('click', () => this.end());
  }
  get active(): boolean { return this.links.size > 0; }
  has(user: string): boolean { return this.links.has(user); }
  /** Somebody would like to talk, but we have turned it off or left. */
  asks(user: string): boolean { return this.theirs.has(user) && !this.mine.has(user); }
  get wanted(): boolean { return this.choice ?? this.ctx.auto(); }

  /** A few times per second: who is here? */
  tick(now: number): void {
    const others = this.ctx.others(), found = circleOf(this.ctx.me, others, this.links);
    for (const user of [...this.since.keys()]) if (!found.includes(user)) this.since.delete(user);
    for (const user of found) if (!this.since.has(user)) this.since.set(user, now);
    if (found.length === 0) this.choice = null;
    const here = this.wanted ? found.filter((user) => this.mine.has(user) || now - this.since.get(user)! >= DWELL_MS) : [];
    for (const user of [...this.mine]) if (!here.includes(user)) this.say(user, false);
    // Opening a second microphone can silence the first one, so a chat waits for the end of a recording.
    if (here.length && !this.hushed && (!this.awake || (!this.media && !this.refused && this.useful(here)))) void this.wake(here);
    if (this.awake) for (const user of here) if (!this.mine.has(user)) this.say(user, true);
    for (const user of this.links) { const p = others.get(user), video = this.tiles.get(user)?.querySelector('video'); if (p && video) video.volume = Math.min(1, Math.max(0.35, 1.3 - Math.hypot(p.x - this.ctx.me.x, p.z - this.ctx.me.z) / 10)); }
    if (this.active || here.length) this.aloneSince = now;
    else if (this.awake && !this.opening && now - this.aloneSince > GRACE_MS) void this.rest();
  }
  /** The player wants to talk to the people here, even though chats do not start by themselves or they have left this one. */
  start(): void { this.choice = true; }
  /** Leaves the chat. It only starts again after the player has been alone. */
  end(): void {
    this.choice = false;
    for (const user of [...this.mine]) this.say(user, false);
    void this.rest();
  }

  /** While the player records feedback, the others do not hear it, and what they say does not get into the recording. */
  quiet(on: boolean): void {
    this.hushed = on;
    for (const track_ of this.media?.getAudioTracks() ?? []) track_.enabled = this.awake && this.sends('audio');
    for (const [user, tile] of this.tiles) tile.querySelector('video')!.muted = on || !user;
    this.buttons();
  }
  /** Our microphone, if it is open */
  microphone(): MediaStreamTrack | null { return this.media?.getAudioTracks().find((x) => x.readyState === 'live') ?? null; }

  receive(user: string, m: CallMessage): void {
    if (m.t === 'chat') { if (this.links.has(user)) this.line(this.ctx.nameOf(user), m.text); return; }
    if (m.on) this.theirs.add(user); else this.theirs.delete(user);
    this.settle(user);
  }
  stream(user: string, stream: MediaStream): void {
    this.streams.set(user, stream);
    if (this.links.has(user)) this.tile(user);
  }
  /** Now they can also be seen and heard. */
  direct(user: string): void { if (this.mine.has(user)) this.ctx.net.call({ t: 'here', on: true }, user); this.give(); }
  /** They have closed the game */
  left(user: string): void { this.mine.delete(user); this.theirs.delete(user); this.since.delete(user); this.settle(user); this.streams.delete(user); }
  /** We have blocked them */
  drop(user: string): void { if (this.mine.has(user)) this.say(user, false); this.left(user); }

  private say(user: string, on: boolean): void {
    if (on) this.mine.add(user); else this.mine.delete(user);
    this.ctx.net.call({ t: 'here', on }, user);
    this.settle(user);
  }
  private settle(user: string): void {
    const on = this.mine.has(user) && this.theirs.has(user) && this.ctx.net.users.has(user);
    if (on === this.links.has(user)) return;
    if (on) {
      if (!this.active) { play('good'); track('talk'); this.tile(''); this.buttons(); }
      this.links.add(user);
      this.give();
      this.tile(user);
      if (!this.ctx.net.direct(user)) { toast(t('noVideo', this.ctx.nameOf(user))); $('call').classList.add('writing'); }
    } else {
      this.links.delete(user);
      if (this.media && this.given.has(user)) this.ctx.net.removeStream(this.media, user);
      this.given.delete(user);
      this.streams.delete(user);
      this.tiles.get(user)?.remove();
      this.tiles.delete(user);
      if (!this.active) { this.tiles.clear(); $('call-tiles').replaceChildren(); $('call-log').replaceChildren(); }
    }
    $('call').hidden = !this.active;
  }

  // ------------------------------------------------------------- Camera and microphone

  private give(): void {
    if (this.media) for (const user of this.links) if (!this.given.has(user) && this.ctx.net.direct(user)) { this.given.add(user); this.ctx.net.addStream(this.media, user); }
  }
  /** Through the relays only text gets across, so the camera can stay off. */
  private useful(here: string[]): boolean { return (wants('audio') || wants('video')) && here.some((user) => this.ctx.net.direct(user)); }
  /** Only the browser asks for permission, and only at the first meeting. Whoever refuses can still read, write and listen. */
  private async wake(here: string[]): Promise<void> {
    if (this.opening) return;
    this.aloneSince = performance.now();
    if (!this.media && !this.refused && this.useful(here)) await Promise.race([this.open().then(() => this.ready()), new Promise((done) => setTimeout(done, PATIENCE_MS))]);
    this.ready();
  }
  /** The chat can begin. Called again when the camera comes later than that. */
  private ready(): void {
    for (const track_ of this.media?.getTracks() ?? []) track_.enabled = this.sends(track_.kind as Kind);
    this.awake = true;
    this.give();
    if (this.active) { this.tile(''); this.buttons(); }
  }
  private sends(kind: Kind): boolean { return wants(kind) && !(this.hushed && kind === 'audio'); }
  private async open(): Promise<void> {
    this.opening = true;
    const audio = wants('audio') && { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
    const video = wants('video') && { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 20, max: 24 }, facingMode: 'user' };
    let busy = false;
    // A missing or busy camera should not stop the sound, and the other way round.
    for (const wish of [{ audio, video }, { audio, video: false }, { audio: false, video }]) {
      if (!wish.audio && !wish.video) continue;
      try { this.media = await navigator.mediaDevices.getUserMedia(wish); break; } catch (error) {
        const { name } = error as Error;
        if (name === 'NotAllowedError') break; // Asking again would be pushy.
        busy ||= name !== 'NotFoundError';
      }
    }
    this.refused = !this.media;
    // On some computers only one program at a time can use the camera.
    const missing = ([['video', 'cam', '📷'], ['audio', 'mic', '🎙']] as const).filter(([kind]) => wants(kind) && !this.media?.getTracks().some((x) => x.kind === kind));
    if (busy && missing.length) toast(t('busy', missing.map(([, name]) => t(name)).join(', '), missing.map(([, , icon]) => icon).join(' ')), 9000);
    else if (this.refused) toast(t('noMedia'));
    this.opening = false;
  }
  /** Nobody is here any more: the camera goes off. */
  private async rest(): Promise<void> {
    this.awake = false;
    const allowed = async (name: string) => (await navigator.permissions.query({ name: name as PermissionName })).state === 'granted';
    // Some browsers ask again as soon as the camera has been released. There it only pauses.
    const lasting = await Promise.all([allowed('camera'), allowed('microphone')]).then((all) => all.every(Boolean), () => false);
    if (this.awake || this.active) return;
    for (const track_ of this.media?.getTracks() ?? []) if (lasting) track_.stop(); else track_.enabled = false;
    if (lasting) this.media = null;
  }
  private async toggle(kind: Kind): Promise<void> {
    if (this.opening || (this.hushed && kind === 'audio')) return;
    const has = this.media?.getTracks().find((x) => x.kind === kind), on = !has?.enabled;
    save(PREFERENCE[kind], on ? null : 'off');
    if (has) has.enabled = on;
    else {
      const old = this.media;
      this.media = null;
      await this.open();
      if (!this.media) this.media = old;
      else {
        if (old) for (const user of this.given) this.ctx.net.removeStream(old, user);
        this.given.clear(); this.give();
        old?.getTracks().forEach((x) => x.stop());
      }
      if (this.active) this.tile('');
    }
    this.buttons();
  }
  private buttons(): void {
    for (const [kind, id] of [['audio', 'call-mic'], ['video', 'call-cam']] as const) $(id).setAttribute('aria-pressed', String(this.media?.getTracks().some((x) => x.kind === kind && x.enabled) ?? false));
  }

  // ------------------------------------------------------------- Pictures and text

  /** `user` is empty for ourselves. Everyone who listens has a tile, also without a camera. */
  private tile(user: string): void {
    const stream = user ? this.streams.get(user) : this.media;
    let node = this.tiles.get(user);
    if (!node) {
      node = el('figure', { class: user ? 'tile' : 'tile own' }, el('video', { autoplay: true, playsInline: true, muted: !user || this.hushed }), el('figcaption', {}, user ? this.ctx.nameOf(user) : t('you')));
      this.tiles.set(user, node);
      $('call-tiles').append(node);
    }
    node.classList.toggle('blind', !stream?.getVideoTracks().length);
    const video = node.querySelector('video')!;
    if (stream && video.srcObject !== stream) { video.srcObject = stream; void video.play().catch(() => {}); }
  }
  private line(who: string, text: string): void {
    const log = $('call-log');
    log.append(el('p', {}, el('strong', {}, `${who}: `), text));
    while (log.children.length > 60) log.firstChild!.remove();
    log.scrollTop = log.scrollHeight;
  }
}
const PREFERENCE = { audio: 'mic', video: 'cam' } as const;
/** The player can turn off microphone or camera, and it stays that way at the next meeting. */
const wants = (kind: Kind) => load(PREFERENCE[kind]) !== 'off';
