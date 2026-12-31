import { $, el, toast } from './dom';
import { play } from './audio';
import { t } from './i18n';
import type { Net } from './net';
import { MAX_CALL, type CallMessage } from './protocol';
import { track } from './stats';

interface Context {
  net: Net;
  nameOf(user: string): string;
  /** Only people who are close by can call. */
  near(user: string): boolean;
  busy(): boolean;
}
const RING_MS = 30_000, QUIET_MS = 60_000;

/** Video calls for two or a group. Nobody gets a picture or sound before both sides have agreed. */
export class Calls {
  private id = '';
  private readonly members = new Set<string>();
  /** Invited by us and not answered yet */
  private readonly invited = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly quiet = new Map<string, number>();
  private readonly tiles = new Map<string, HTMLElement>();
  private readonly streams = new Map<string, MediaStream>();
  private media: MediaStream | null = null;
  private ringing: { id: string; from: string; close: () => void } | null = null;
  private starting = false;

  constructor(private readonly ctx: Context) {
    $('call-chat').addEventListener('submit', (event) => {
      event.preventDefault();
      const input = $<HTMLInputElement>('call-text'), text = input.value.trim().slice(0, 200);
      if (!text || !this.id) return;
      input.value = '';
      this.ctx.net.call({ t: 'chat', id: this.id, text }, [...this.members]);
      this.line(t('you'), text);
    });
    $('call-mic').addEventListener('click', () => this.toggle('audio', 'call-mic'));
    $('call-cam').addEventListener('click', () => this.toggle('video', 'call-cam'));
    $('call-end').addEventListener('click', () => this.end());
  }
  get active(): boolean { return !!this.id; }
  has(user: string): boolean { return this.members.has(user) || this.invited.has(user); }

  async invite(user: string): Promise<void> {
    if (this.has(user) || this.starting) return;
    if (this.members.size + this.invited.size + 1 >= MAX_CALL) return toast(t('callFull', MAX_CALL));
    if (!this.id) {
      if (!(await this.open(true))) return;
      this.id = crypto.randomUUID();
      this.show();
    }
    this.ctx.net.call({ t: 'invite', id: this.id, members: [this.ctx.net.self, ...this.members] }, user);
    this.invited.set(user, setTimeout(() => this.missed(user), RING_MS));
    toast(t('calling', this.ctx.nameOf(user)));
    track('call_invite', { group: this.members.size > 0 });
  }

  receive(user: string, m: CallMessage): void {
    const { net } = this.ctx, mine = m.id === this.id && !!this.id;
    switch (m.t) {
      case 'invite':
        if (mine || this.ringing || this.id || this.starting || this.ctx.busy() || !this.ctx.near(user) || !m.members.includes(user) || (this.quiet.get(user) ?? 0) > Date.now()) return void (mine || net.call({ t: 'decline', id: m.id }, user));
        return this.ring(user, m.id, m.members);
      case 'join':
        if (!mine || this.members.size + 1 >= MAX_CALL) return;
        // Whoever invited them passes on the up-to-date list, so that nobody is missed.
        if (this.invited.has(user)) { this.settle(user); net.call({ t: 'welcome', id: m.id, members: [net.self, ...this.members] }, user); }
        return this.add(user);
      case 'welcome':
        if (mine && this.members.has(user)) for (const other of m.members) if (other !== net.self && !this.members.has(other) && !net.blocked.has(other)) { net.call({ t: 'join', id: m.id }, other); this.add(other); }
        return;
      case 'decline':
        if (mine && this.invited.has(user)) this.missed(user);
        return;
      case 'leave':
        if (this.ringing?.id === m.id && this.ringing.from === user) this.ringing.close();
        if (mine) this.remove(user);
        return;
      case 'chat':
        if (mine && this.members.has(user)) this.line(this.ctx.nameOf(user), m.text);
    }
  }
  stream(user: string, stream: MediaStream): void {
    this.streams.set(user, stream);
    if (this.members.has(user)) this.tile(user);
  }
  left(user: string): void {
    this.streams.delete(user);
    if (this.ringing?.from === user) this.ringing.close();
    if (this.invited.has(user)) this.missed(user);
    this.remove(user);
  }

  private ring(from: string, id: string, members: string[]): void {
    const others = members.filter((m) => m !== this.ctx.net.self && !this.ctx.net.blocked.has(m)).slice(0, MAX_CALL - 1);
    const sound = setInterval(() => play('ring'), 1800);
    play('ring');
    const answer = async (video: boolean | null) => {
      close();
      if (video === null) { this.quiet.set(from, Date.now() + QUIET_MS); return this.ctx.net.call({ t: 'decline', id }, from); }
      if (!(await this.open(video))) return this.ctx.net.call({ t: 'decline', id }, from);
      this.id = id;
      this.show();
      this.ctx.net.call({ t: 'join', id }, others);
      others.forEach((user) => this.add(user));
      track('call_accept', { video, size: others.length + 1 });
    };
    const dialog = el('div', { class: 'ring', role: 'alertdialog' },
      el('strong', {}, others.length > 1 ? t('callFromGroup', this.ctx.nameOf(from), others.length) : t('callFrom', this.ctx.nameOf(from))),
      el('p', {}, t('callHint')),
      el('div', { class: 'row' },
        el('button', { class: 'primary', onclick: () => void answer(true) }, t('acceptVideo')),
        el('button', { onclick: () => void answer(false) }, t('acceptAudio')),
        el('button', { onclick: () => void answer(null) }, t('decline'))));
    const patience = setTimeout(() => { close(); this.ctx.net.call({ t: 'decline', id }, from); }, RING_MS);
    const close = () => { clearInterval(sound); clearTimeout(patience); dialog.remove(); this.ringing = null; };
    this.ringing = { id, from, close };
    document.body.append(dialog);
  }

  private async open(video: boolean): Promise<boolean> {
    this.starting = true;
    const audio = { echoCancellation: true, noiseSuppression: true };
    try {
      this.media = await navigator.mediaDevices.getUserMedia({ audio, video: video && { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 20, max: 24 }, facingMode: 'user' } })
        // No camera, or it is taken: better sound alone than no call
        .catch((error) => { if (video) return navigator.mediaDevices.getUserMedia({ audio }); throw error; });
      return true;
    } catch {
      toast(t('noMedia'));
      return false;
    } finally {
      this.starting = false;
    }
  }

  private add(user: string): void {
    if (this.members.has(user) || !this.media || !this.ctx.net.users.has(user)) return;
    this.members.add(user);
    this.ctx.net.addStream(this.media, user);
    this.tile(user);
    toast(t('joinedCall', this.ctx.nameOf(user)));
  }
  private remove(user: string): void {
    if (!this.members.delete(user)) return;
    if (this.media) this.ctx.net.removeStream(this.media, user);
    this.tiles.get(user)?.remove();
    this.tiles.delete(user);
    toast(t('leftCall', this.ctx.nameOf(user)));
    if (this.members.size === 0 && this.invited.size === 0) this.end();
  }
  private settle(user: string): void { clearTimeout(this.invited.get(user)); this.invited.delete(user); }
  private missed(user: string): void {
    this.settle(user);
    toast(t('declined', this.ctx.nameOf(user)));
    if (this.members.size === 0 && this.invited.size === 0) this.end();
  }

  end(): void {
    if (!this.id) return;
    this.ctx.net.call({ t: 'leave', id: this.id }, [...this.members, ...this.invited.keys()]);
    for (const user of [...this.invited.keys()]) this.settle(user);
    if (this.media) for (const user of this.members) this.ctx.net.removeStream(this.media, user);
    this.media?.getTracks().forEach((track_) => track_.stop());
    this.media = null;
    this.members.clear();
    this.tiles.clear();
    this.id = '';
    $('call').hidden = true;
    $('call-tiles').replaceChildren();
    $('call-log').replaceChildren();
    toast(t('callEnded'));
  }

  private show(): void {
    $('call').hidden = false;
    this.tile('');
    for (const [kind, id] of [['audio', 'call-mic'], ['video', 'call-cam']] as const) {
      const tracks = this.media!.getTracks().filter((x) => x.kind === kind);
      $(id).hidden = tracks.length === 0;
      $(id).setAttribute('aria-pressed', 'true');
    }
  }
  /** `user` is empty for ourselves. */
  private tile(user: string): void {
    const stream = user ? this.streams.get(user) : this.media;
    let node = this.tiles.get(user);
    if (!node) {
      node = el('figure', { class: user ? 'tile' : 'tile own' }, el('video', { autoplay: true, playsInline: true, muted: !user }), el('figcaption', {}, user ? this.ctx.nameOf(user) : t('you')));
      this.tiles.set(user, node);
      $('call-tiles').append(node);
    }
    const video = node.querySelector('video')!;
    if (stream && video.srcObject !== stream) { video.srcObject = stream; void video.play().catch(() => {}); }
  }
  private toggle(kind: 'audio' | 'video', id: string): void {
    const tracks = this.media?.getTracks().filter((x) => x.kind === kind) ?? [];
    for (const track_ of tracks) track_.enabled = !track_.enabled;
    $(id).setAttribute('aria-pressed', String(tracks[0]?.enabled ?? false));
  }
  private line(who: string, text: string): void {
    const log = $('call-log');
    log.append(el('p', {}, el('strong', {}, `${who}: `), text));
    while (log.children.length > 60) log.firstChild!.remove();
    log.scrollTop = log.scrollHeight;
  }
}
