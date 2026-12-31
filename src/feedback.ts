import { el, toast } from './dom';
import { hush } from './audio';
import { lang, t } from './i18n';
import type { Place } from './place';
import { clock, MAX_SECONDS, Recorder, type Recording } from './recorder';
import { listenTo, loadSpeech, speechState } from './speech';
import { live, sendFeedback } from './stats';

export const MAX_TEXT = 1000;
interface Context {
  show(title: string, ...content: Node[]): void;
  close(): void;
  place(): Place;
  /** The microphone of the video chat, if it is on */
  microphone(): MediaStreamTrack | null;
  /** While recording, the people in the video chat neither hear it nor get recorded. */
  quiet(on: boolean): void;
}
const TITLE = '🎙️ Feedback';

/** Speak, write or both. What has been entered stays until it is sent, also when the panel is closed in between. */
export class FeedbackPanel {
  private readonly recorder = new Recorder();
  private recording: Recording | null = null;
  private url = '';
  private speech: 'ready' | 'download' | 'loading' | 'none' = 'none';
  private state: 'idle' | 'asking' | 'recording' | 'finishing' | 'sending' = 'idle';
  private place: Place | null = null;
  private readonly sound = el('div', { class: 'group' });
  private readonly text = el('textarea', { rows: 4, maxLength: MAX_TEXT, oninput: () => this.draw(false) });
  private readonly go = el('button', { class: 'primary', onclick: () => void this.send() });
  private readonly body = el('div', { class: 'feedback' },
    el('p', {}, t('fbAsk')), this.sound, el('label', {}, el('span', {}, t('fbWrite')), this.text),
    el('p', { class: 'dim' }, t('fbWhat')), !live && el('p', {}, t('boardOff')), el('div', { class: 'row' }, this.go));

  constructor(private readonly ctx: Context) {}

  open(): void {
    this.place = this.ctx.place();
    this.ctx.show(TITLE, this.body);
    this.draw();
    if (this.speech === 'none') void speechState(lang).then((state) => { this.speech = state; this.draw(); });
  }

  /** `all` also renews the part with the recording. That would interrupt whoever is listening to it. */
  private draw(all = true): void {
    const { state } = this;
    this.go.textContent = t(state === 'sending' ? 'fbSending' : 'send');
    this.go.disabled = !live || state !== 'idle' || (!this.recording && !this.text.value.trim());
    this.text.readOnly = state !== 'idle' && !(state === 'recording' && this.speech !== 'ready');
    if (!all) return;
    const nodes: (Node | false)[] = state === 'finishing' ? [
      el('p', { role: 'status' }, t(this.speech === 'ready' ? 'fbWords' : 'fbMoment')),
    ] : state === 'recording' ? [
      el('div', { class: 'row' }, el('button', { class: 'record danger', onclick: () => void this.stop() }, `⏹ ${t('fbStop')}`), el('strong', { class: 'clock', role: 'timer' }, clock(0))),
      el('div', { class: 'time level' }, el('i')),
    ] : this.recording ? [
      el('div', { class: 'row' }, this.player(), el('button', { disabled: state === 'sending', onclick: () => this.drop() }, `🗑 ${t('fbDelete')}`)),
    ] : Recorder.possible ? [
      el('div', { class: 'row' }, el('button', { class: 'record', disabled: state !== 'idle', onclick: () => void this.record() }, `🔴 ${t('fbRecord')}`), el('span', { class: 'dim' }, t('fbLimit', MAX_SECONDS))),
      this.speech === 'ready' && el('p', { class: 'dim' }, t('fbSpeech')),
      (this.speech === 'download' || this.speech === 'loading') && el('button', { class: 'small', disabled: this.speech === 'loading', onclick: () => void this.load() }, t(this.speech === 'loading' ? 'fbLoading' : 'fbLoad')),
    ] : [];
    this.sound.replaceChildren(...nodes.filter((n) => n !== false));
  }
  private player(): HTMLElement {
    const audio = el('audio', { controls: true, src: this.url });
    // Recordings made by browsers do not say how long they are. Jumping far beyond the end makes the browser find out.
    audio.addEventListener('loadedmetadata', () => {
      if (audio.duration !== Infinity) return;
      audio.addEventListener('timeupdate', () => { audio.currentTime = 0; }, { once: true });
      audio.currentTime = 1e7;
    }, { once: true });
    return audio;
  }

  private async load(): Promise<void> {
    this.speech = 'loading';
    this.draw();
    this.speech = await loadSpeech(lang) ? 'ready' : 'none';
    if (this.speech === 'none') toast(t('fbNoSpeech'));
    this.draw();
  }

  private async record(): Promise<void> {
    if (this.state !== 'idle') return;
    this.set('asking');
    this.ctx.quiet(true);
    hush('recording', true);
    let end = async () => {};
    try {
      const sound = await this.recorder.start(this.ctx.microphone());
      const before = this.text.value.trim();
      if (this.speech === 'ready') end = listenTo(sound, lang, (heard) => { this.text.value = `${before} ${heard}`.trim().slice(0, MAX_TEXT); this.draw(false); });
    } catch (error) {
      console.warn('Recording:', error);
      toast(t('fbNoMic'));
      this.calm();
      return this.set('idle');
    }
    this.set('recording');
    this.sound.querySelector('button')?.focus();
    while (this.recorder.running) {
      this.sound.querySelector('.clock')!.textContent = clock(this.recorder.seconds);
      this.sound.querySelector<HTMLElement>('.level i')!.style.width = `${Math.round(this.recorder.level * 100)}%`;
      // Whoever closes the panel does not want to be recorded any more.
      if (this.recorder.seconds >= MAX_SECONDS || !this.body.isConnected) break;
      await new Promise((done) => setTimeout(done, 100));
    }
    this.set('finishing');
    this.recording = await this.recorder.stop();
    this.calm();
    await end();
    this.recorder.close();
    if (this.recording) this.url = URL.createObjectURL(this.recording.file);
    this.set('idle');
  }
  private stop(): Promise<Recording | null> { return this.recorder.stop(); }
  private calm(): void { this.ctx.quiet(false); hush('recording', false); }
  private set(state: FeedbackPanel['state']): void { this.state = state; this.draw(); }
  private drop(): void {
    URL.revokeObjectURL(this.url);
    this.recording = null;
    this.url = '';
    this.draw();
  }

  private async send(): Promise<void> {
    if (this.state !== 'idle' || !this.place) return;
    this.set('sending');
    try {
      const delivered = await sendFeedback({ text: this.text.value, recording: this.recording?.file, seconds: this.recording?.seconds, context: { ...this.place } });
      const thanks = `💛 ${t(delivered ? 'fbThanks' : 'fbLater')}`, open = this.body.isConnected;
      this.text.value = '';
      this.drop();
      if (open) this.ctx.show(TITLE, el('p', {}, thanks), el('div', { class: 'row' }, el('button', { class: 'primary', onclick: () => this.ctx.close() }, t('fbBack'))));
      else toast(thanks);
    } catch (error) {
      console.warn('Feedback:', error);
      toast(t('fbFail'));
    }
    this.set('idle');
  }
}
