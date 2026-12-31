import '../exercise.css';
import { $, el, toast } from '../dom';
import { play, speak } from '../audio';
import { lang, t } from '../i18n';
import { live, submit, track, watch } from '../stats';
import { PoseTracker } from '../pose/tracker';
import { HIGH, LOW, progress, RepCounter, visible } from '../pose/exercise';
import { film, sign, steps } from './coach';
import { pointsFor, questions, type Question } from './questions';
import type { Rounds } from './rounds';
import { stationById, STATIONS, type Exercise, type Station } from './stations';

interface Context {
  rounds: Rounds;
  /** Our own ID in the network */
  readonly self: string;
  nameOf(user: string): string;
  /** Lets the avatar move along, visible for everyone */
  move(exercise: Exercise | '', phase: number): void;
  /** A round is over for us. */
  finished(result: { ref: string; station: string; points: number; players: number }): void;
  /** The whole team has finished and reached its goal. */
  teamGoal(result: { ref: string; station: string; players: string[] }): void;
}
const POINTS_PER_REP = 10, REPORT_MS = 400;

/** The board that opens at a station: choose a mode, wait for others, play, see the result */
export class GamePanel {
  private station: Station | null = null;
  private stops: (() => void)[] = [];
  private camera: PoseTracker | null = null;
  private readonly canvas = document.createElement('canvas');
  private cameraState: 'off' | 'loading' | 'on' = 'off';
  private bodySeen = false;
  private playing = false;
  /** Shows the results again when somebody else's points arrive */
  private refresh: () => void = () => {};

  constructor(private readonly ctx: Context) {
    ctx.rounds.onChange = () => this.refresh();
    ctx.rounds.onStart = () => this.countdown();
    ctx.rounds.onClosed = () => { toast(t('roundClosed')); this.menu(); };
  }
  get isOpen(): boolean { return !$('panel').hidden; }

  open(id: string): void {
    this.station = stationById.get(id)!;
    track('station_open', { station: id });
    this.menu();
  }
  close(): void {
    if (!this.station) return this.hide();
    if (this.playing) track('round_abort', { station: this.station.id });
    this.ctx.rounds.leave();
    this.station = null;
    this.camera?.stop();
    this.camera = null;
    this.cameraState = 'off';
    this.hide();
  }
  private hide(): void { this.clear(); this.ctx.move('', 0); $('panel').hidden = true; $('panel').replaceChildren(); $('world').focus(); }
  private clear(): void { this.playing = false; this.refresh = () => {}; for (const stop of this.stops.splice(0)) stop(); }
  private every(ms: number, action: () => void): void { const timer = setInterval(action, ms); this.stops.push(() => clearInterval(timer)); }
  private later(ms: number, action: () => void): void { const timer = setTimeout(action, ms); this.stops.push(() => clearTimeout(timer)); }

  private show(title: string, ...content: (Node | string)[]): void {
    const board = el('div', { class: 'board', role: 'dialog', 'aria-label': title },
      el('header', {}, el('h2', {}, title), el('button', { onclick: () => this.close(), 'aria-label': t('close') }, '✕')), ...content);
    $('panel').hidden = false;
    $('panel').replaceChildren(board);
  }
  private get title(): string { const s = this.station!; return `${s.icon} ${t(s.title)} · ${t(`zone_${s.level}`)}`; }

  // Leaderboards
  private ranks(id: string): HTMLElement {
    const list = el('ol', { class: 'ranks' }), note = el('p', { class: 'dim' }, t(live ? 'boardLoading' : 'boardOff'));
    this.stops.push(watch(id, ({ state, rows }) => {
      note.textContent = rows.length ? '' : t(state === 'ready' ? 'boardEmpty' : state === 'offline' ? 'boardOffline' : 'boardLoading');
      const own = rows.find((row) => row.own);
      const shown = rows.slice(0, 10);
      if (own && !shown.includes(own)) shown.push(own);
      list.replaceChildren(...shown.map((row) => el('li', { class: row.own ? 'own' : '' }, el('span', {}, `${row.place}.`), el('span', {}, playerLabel(row.name)), el('strong', {}, String(row.points)))));
    }));
    return el('div', { class: 'group' }, el('h3', {}, t('boardMonth')), list, note);
  }
  /** All leaderboards, from the menu */
  leaderboards(id = STATIONS[0]!.id): void {
    this.clear();
    const now = stationById.get(id)!;
    const levels = [...new Set(STATIONS.map((s) => s.level))];
    const tab = (label: string, target: string, on: boolean) => el('button', { 'aria-pressed': String(on), onclick: () => this.leaderboards(target) }, label);
    this.show(`🏆 ${t('boards')}`,
      el('div', { class: 'tabs' }, ...levels.map((level) => tab(t(`zone_${level}`), STATIONS.find((s) => s.level === level)!.id, level === now.level))),
      el('div', { class: 'tabs' }, ...STATIONS.filter((s) => s.level === now.level).map((s) => tab(`${s.icon} ${t(s.title)}`, s.id, s === now))),
      this.ranks(id));
    track('leaderboard_open', { station: id });
  }

  // Before a round
  private menu(): void {
    const station = this.station;
    if (!station) return;
    this.clear();
    this.ctx.move('', 0);
    const { rounds } = this.ctx, open = el('div', { class: 'rounds', hidden: true }), modes = el('div', { class: 'modes' });
    const draw = () => {
      const blocked = !!station.exercise && this.cameraState !== 'on';
      const list = [...rounds.open.values()].filter((r) => r.station === station.id);
      open.hidden = list.length === 0;
      open.replaceChildren(el('h3', {}, t('waitingRounds')), ...list.map((r) => el('div', {},
        el('span', {}, `${t('hosted', this.ctx.nameOf(r.host))} · ${t(r.mode)} (${r.players.length})`),
        el('button', { class: 'primary', disabled: blocked, onclick: () => { rounds.join(r.id); if (rounds.current) this.lobby(); } }, t('join')))));
      modes.replaceChildren(
        el('button', { class: 'primary', disabled: blocked, onclick: () => rounds.solo(station.id) }, t('solo')),
        ...(['versus', 'coop'] as const).map((mode) => el('button', { disabled: blocked, onclick: () => { rounds.host(station.id, mode); this.lobby(); } }, el('strong', {}, t(mode)), el('small', {}, t(`${mode}Hint`)))));
    };
    this.refresh = draw;
    draw();
    if (!station.exercise) return this.show(this.title, el('div', { class: 'columns' }, el('div', {}, el('p', {}, t('howQuiz')), open, modes), this.ranks(station.id)));
    // First look how it is done, then start the camera. Where everything goes on which screen: .sports in exercise.css
    const clip = film(station.exercise);
    this.stops.push(clip.stop);
    this.show(this.title, el('div', { class: `columns sports ${this.cameraState === 'on' ? 'ready' : ''}` },
      clip.node, el('div', { class: 'tips' }, sign(station.exercise), ...steps(station.exercise)), this.cameraBox(draw), el('div', { class: 'go' }, open, modes), this.ranks(station.id)));
  }
  private lobby(): void {
    this.clear();
    const { rounds } = this.ctx;
    const names = el('ul', { class: 'names' }), action = el('div', { class: 'row' });
    const draw = () => {
      const round = rounds.current;
      if (!round) return;
      names.replaceChildren(...round.players.map((p) => el('li', {}, this.ctx.nameOf(p))));
      const host = round.host === this.ctx.self;
      action.replaceChildren(
        host ? el('button', { class: 'primary', disabled: round.players.length < 2, onclick: () => rounds.start() }, t('start')) : el('p', {}, t('waitHost', this.ctx.nameOf(round.host))),
        el('button', { onclick: () => { rounds.leave(); this.menu(); } }, t('back')));
    };
    this.refresh = draw;
    draw();
    this.show(this.title, el('h3', {}, `${t('lobby')} ${t(rounds.current!.mode)}`), names, el('p', { class: 'dim' }, t('lobbyWait')), this.station!.exercise ? this.cameraBox() : '', action);
  }

  private countdown(): void {
    const station = this.station!;
    this.clear();
    this.playing = true;
    const number = el('div', { class: 'countdown', 'aria-live': 'assertive' }, '3');
    this.show(this.title, station.exercise ? el('div', { class: 'counting' }, this.cameraBox(), el('div', {}, sign(station.exercise), number)) : number);
    let left = 3;
    const step = () => {
      if (left === 0) { play('go'); return station.exercise ? this.sport() : this.quiz(); }
      number.textContent = String(left);
      play('tick');
      if (station.exercise) speak(String(left));
      left--;
      this.later(900, step);
    };
    step();
    track('game_start', { mode: this.ctx.rounds.current!.players.length > 1 ? this.ctx.rounds.current!.mode : 'solo', level: station.id, players: this.ctx.rounds.current!.players.length });
  }

  /** Clock, own points and those of the others. Calls `finish` when the time is up. */
  private scoreboard(finish: () => void): { nodes: HTMLElement[]; set(points: number): void } {
    const station = this.station!, { rounds } = this.ctx, round = rounds.current!, end = performance.now() + station.seconds * 1000;
    const bar = el('i', {}), own = el('strong', {}, '0'), clock = el('span', {}), others = el('ul', { class: 'names' }), goal = el('i', {}), goalText = el('span', {});
    const team = round.mode === 'coop' && round.players.length > 1, target = station.goal * round.players.length;
    let points = 0, sent = 0, reported = 0;
    const report = () => { sent = points; reported = performance.now(); rounds.score(points, false); };
    this.refresh = () => {
      others.replaceChildren(...[...round.scores].filter(([user]) => user !== this.ctx.self).map(([user, s]) => el('li', {}, `${this.ctx.nameOf(user)}: ${s.points}`)));
      const sum = [...round.scores.values()].reduce((a, s) => a + s.points, 0);
      goal.style.width = `${Math.min(100, (100 * sum) / target)}%`;
      goalText.textContent = t('teamGoal', sum, target);
    };
    this.refresh();
    const tick = () => {
      const left = Math.max(0, end - performance.now());
      bar.style.width = `${left / station.seconds / 10}%`;
      clock.textContent = `⏱ ${Math.ceil(left / 1000)}`;
      if (points !== sent && performance.now() - reported > REPORT_MS) report();
      if (left === 0) { this.clear(); finish(); }
    };
    this.every(100, tick);
    tick();
    return {
      nodes: [el('div', { class: 'time' }, bar), el('div', { class: 'status' }, clock, own), ...(team ? [goalText, el('div', { class: 'time goal' }, goal)] : []), ...(round.players.length > 1 ? [others] : [])],
      set: (value) => { points = value; own.textContent = String(value); },
    };
  }

  private quiz(): void {
    const { level, subject } = this.station!, series = questions(level, subject!, this.ctx.rounds.current!.seed);
    this.playing = true;
    let points = 0, streak = 0, right = 0, wrong = 0;
    const area = el('div', { class: 'group' });
    const board = this.scoreboard(() => this.finish(points, { right, wrong }));
    const next = () => { const q = series.next().value; area.replaceChildren(...this.question(q, answered)); if (q.say) speak(q.say.text, q.say.lang, 0.9); };
    const answered = (ok: boolean) => {
      if (!this.playing) return;
      if (ok) { points += pointsFor(streak++); right++; } else { points = Math.max(0, points - 5); streak = 0; wrong++; }
      board.set(points);
      play(ok ? 'good' : 'bad');
      this.later(ok ? 280 : 1300, next);
    };
    this.show(this.title, ...board.nodes, area);
    next();
  }
  private question(q: Question, answered: (ok: boolean) => void): HTMLElement[] {
    const prompt = el('div', { class: 'question', 'aria-live': 'polite' }, el('small', {}, t(q.task)), el('span', { lang: q.say?.lang ?? '' }, q.prompt));
    if (q.say) { const say = q.say; prompt.append(el('button', { onclick: () => speak(say.text, say.lang, 0.8) }, `🔊 ${t('listen')}`)); }
    if (q.kind === 'spell') {
      const letters = [...q.answer], slots = el('div', { class: 'slots' }, ...letters.map(() => el('i', {})));
      let at = 0;
      const tiles = el('div', { class: 'answers letters' }, ...q.options.map((letter) => {
        const button = el('button', { onclick: () => {
          if (at >= letters.length || button.disabled) return;
          if (letter !== letters[at]) { button.classList.add('wrong'); at = letters.length; slots.childNodes.forEach((s, i) => { s.textContent = letters[i]!; }); return answered(false); }
          slots.children[at++]!.textContent = letter;
          button.disabled = true;
          if (at === letters.length) { slots.classList.add('right'); answered(true); }
        } }, letter);
        return button;
      }));
      return [prompt, slots, tiles];
    }
    let over = false;
    const buttons = q.options.map((option) => {
      const button = el('button', { onclick: () => {
        if (over) return;
        over = true;
        const ok = option === q.answer;
        button.classList.add(ok ? 'right' : 'wrong');
        if (!ok) buttons[q.options.indexOf(q.answer)]!.classList.add('right');
        answered(ok);
      } }, option);
      return button;
    });
    return [prompt, el('div', { class: q.task === 'findPicture' ? 'answers pictures' : 'answers' }, ...buttons)];
  }

  // Sports
  private cameraBox(onChange: () => void = () => {}): HTMLElement {
    if (this.cameraState !== 'on') {
      const note = el('p', { class: 'dim' }, t('camPrivacy'));
      const button = el('button', { class: 'primary', disabled: this.cameraState === 'loading', onclick: () => void this.startCamera(box) }, t(this.cameraState === 'loading' ? 'camLoading' : 'camStart'));
      const box = el('div', { class: 'group' }, note, button);
      return box;
    }
    const hint = el('p', {}), box = el('div', { class: 'camera' }, this.canvas, hint);
    const draw = () => { hint.textContent = t(this.bodySeen ? 'camReady' : 'camNoBody'); };
    this.watchBody(draw);
    draw();
    onChange();
    return box;
  }
  private watchBody(onSeen: () => void): void {
    this.camera!.onPose = (image) => { this.bodySeen = visible(image, this.station!.exercise!); onSeen(); };
  }
  private async startCamera(box: HTMLElement): Promise<void> {
    const button = box.querySelector('button')!, camera = new PoseTracker(this.canvas), started = performance.now();
    this.camera = camera;
    this.cameraState = 'loading';
    button.disabled = true;
    button.textContent = t('camLoading');
    try {
      await camera.start();
      if (this.camera !== camera) return camera.stop();
      this.cameraState = 'on';
      track('camera', { ok: true, seconds: Math.round((performance.now() - started) / 1000) });
      this.menu();
    } catch (error) {
      camera.stop();
      if (this.camera !== camera) return;
      this.camera = null;
      this.cameraState = 'off';
      console.warn('Camera:', error);
      track('camera', { ok: false, reason: error instanceof DOMException ? error.name : 'model' });
      button.disabled = false;
      button.textContent = t('camStart');
      box.querySelector('p')!.textContent = t('camFail');
    }
  }
  private sport(): void {
    const exercise = this.station!.exercise!, counter = new RepCounter();
    this.playing = true;
    const count = el('b', {}, '0'), hint = el('p', { hidden: true }, t('camNoBody')), phase = el('i', { style: 'width: 0' }), picture = sign(exercise), show = this.follow(picture);
    const board = this.scoreboard(() => { this.ctx.move('', 0); this.finish(counter.count * POINTS_PER_REP, { reps: counter.count }); });
    this.stops.push(() => { if (this.camera) this.camera.onPose = () => {}; });
    this.camera!.onPose = (image, world, time) => {
      const ok = visible(image, exercise) && !!world;
      hint.hidden = ok;
      if (!ok) return;
      if (counter.update(progress(world!, exercise), time)) {
        count.textContent = String(counter.count);
        board.set(counter.count * POINTS_PER_REP);
        play('rep');
        speak(String(counter.count), lang, 1.25);
      }
      phase.style.width = `${counter.phase * 100}%`;
      show(counter.phase, counter.count);
      this.ctx.move(exercise, counter.phase);
    };
    this.show(this.title, ...board.nodes, el('div', { class: 'counting' }, el('div', { class: 'camera' }, this.canvas, count, hint), el('div', {}, picture, el('div', { class: 'time goal' }, phase))));
  }
  /** The pictogram shows which position comes next: the turning point, or back to the start. For the knees it is one after the other. */
  private follow(picture: SVGSVGElement): (phase: number, count: number) => void {
    const frames = [...picture.querySelectorAll<SVGElement>('[data-frame]')].filter((f) => f.dataset.frame !== '-1').sort((a, b) => Number(a.dataset.frame) - Number(b.dataset.frame));
    let there = false;
    const show = (phase: number, count: number) => {
      if (phase > HIGH) there = true; else if (phase < LOW) there = false;
      const next = there ? 0 : 1 + (count % (frames.length - 1));
      frames.forEach((f, i) => f.classList.toggle('next', i === next));
    };
    picture.classList.add('follow');
    show(0, 0);
    return show;
  }

  private finish(points: number, details: Record<string, number>): void {
    const station = this.station!, { rounds } = this.ctx, round = rounds.current!, group = round.players.length > 1;
    rounds.score(points, true);
    this.ctx.finished({ ref: round.id, station: station.id, points, players: round.players.length });
    const best = submit(station.id, points, station.seconds);
    track('round_finish', { level: station.id, mode: group ? round.mode : 'solo', points, players: round.players.length, ...details });
    if (station.exercise) speak(t('done'));
    const headline = el('h3', {}), list = el('ol', { class: 'ranks' });
    let celebrated = false;
    const draw = () => {
      const rows = [...round.scores].sort((a, b) => b[1].points - a[1].points), waiting = rows.some(([, s]) => !s.done);
      list.replaceChildren(...rows.map(([user, s], i) => el('li', { class: user === this.ctx.self ? 'own' : '' }, el('span', {}, `${i + 1}.`), el('span', {}, this.ctx.nameOf(user) + (s.done ? '' : ' …')), el('strong', {}, String(s.points)))));
      const sum = rows.reduce((a, [, s]) => a + s.points, 0), target = station.goal * rows.length, top = rows.filter(([, s]) => s.points === rows[0]![1].points);
      headline.textContent = !group ? t('done') : waiting ? t('waitOthers')
        : round.mode === 'coop' ? `${t(sum >= target ? 'teamYes' : 'teamNo')} ${t('teamGoal', sum, target)}`
        : top.length > 1 ? t('draw') : top[0]![0] === this.ctx.self ? t('won') : t('wonOther', this.ctx.nameOf(top[0]![0]));
      if (!waiting && !celebrated) {
        celebrated = true;
        play('win');
        if (group && round.mode === 'coop' && sum >= target) this.ctx.teamGoal({ ref: round.id, station: station.id, players: rows.map(([user]) => user) });
      }
    };
    this.refresh = draw;
    draw();
    this.show(this.title, el('div', { class: 'columns' },
      el('div', {}, headline, el('p', { class: 'status' }, el('strong', {}, t('points', points))), best ? el('p', {}, `⭐ ${t('newBest')}`) : '', group ? list : '',
        el('button', { class: 'primary', onclick: () => { rounds.leave(); this.menu(); } }, t('again'))),
      this.ranks(station.id)));
  }
}

/** The SDK calls players without a nickname "Player 3f2a9". Here they get the word of the language that is spoken. */
export const playerLabel = (name: string) => name.replace(/^Player ([0-9a-f]{5})$/, `${t('user')} $1`);
