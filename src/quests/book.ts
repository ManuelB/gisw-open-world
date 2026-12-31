import { play } from '../audio';
import { el, load, save, toast } from '../dom';
import { say } from '../i18n';
import { busReport, QUESTS, questById, rank, RANKS, tickedToday, type Quest, type Track } from './catalog';
import { now } from './clock';
import { inviteLink } from './invites';
import { DAILY, MINUTE, READING_MINUTES } from './log';
import { inspect } from './photo';
import type { Quests } from './quests';
import { locate } from './where';

type Content = Node | string | false | null;
interface Context { quests: Quests; show(title: string, ...content: Content[]): void; isOpen(): boolean }
const TRACKS: [Track, string, string][] = [
  ['story', '🪶 ', say('Abenteuer', 'Adventure')], ['care', '💛 ', say('Verantwortung', 'Responsibility')], ['life', '☀️ ', say('Alltag', 'Everyday life')], ['out', '🗺️ ', say('Draußen', 'Out and about')],
];
const CHAPTERS = [say('Ankommen', 'Arriving'), say('Wissen sammeln', 'Gathering knowledge'), say('Zusammen', 'Together'), say('Meisterschaft', 'Mastery')];
const INTRO: Record<Track, string> = {
  story: say('Hilf dem Greif. Zwei geschaffte Quests öffnen das nächste Kapitel.', 'Help the griffin. Two finished quests open the next chapter.'),
  care: say('Quests, die anderen helfen. Du suchst dir aus, was dir wichtig ist.', 'Quests that help others. You choose what matters to you.'),
  life: say('Hier zählt Ehrlichkeit. Nur du siehst, was du abhakst. Verpasste Tage sind nicht schlimm, mach einfach weiter.', 'Honesty counts here. Only you can see what you tick off. Missed days do not matter, just carry on.'),
  out: say('Nimm immer eine erwachsene Person mit. Schau unterwegs auf den Weg, nicht auf das Handy. Dein Standort bleibt auf deinem Gerät.', 'Always take an adult with you. Watch your way, not your phone. Your location stays on your device.'),
};
const PRAISE = [say('Stark!', 'Great!'), say('Weiter so!', 'Keep it up!'), say('Das zählt!', 'That counts!'), say('Prima gemacht!', 'Well done!')];
const OFFLINE = say('Dafür brauchst du gerade Internet.', 'You need to be online for this.');
const KINDS: [string, string][] = [['plastic', say('🥤 Plastik', '🥤 Plastic')], ['paper', say('📄 Papier', '📄 Paper')], ['metal', say('🥫 Metall', '🥫 Metal')], ['other', say('❓ Anderes', '❓ Other')]];

/** The quest book: shows all quests and lets players tick off what they have done outside of the game. */
export class QuestBook {
  private track: Track = 'story';
  private timer = 0;
  constructor(private readonly ctx: Context) {}
  /** The quest that is shown on the screen while playing, chosen by the player */
  get pinned(): Quest | null { return questById.get(load('pinned') ?? '') ?? null; }

  open(track: Track = this.track): void {
    this.track = track;
    clearInterval(this.timer);
    const { state } = this.ctx.quests, [, icon, name] = rank(state.stars), next = RANKS.find(([from]) => from > state.stars);
    const list = QUESTS.filter((q) => q.track === track), sections: Content[] = [];
    if (track === 'story') for (let chapter = 1; chapter <= 4; chapter++) {
      const locked = chapter > state.chapter;
      sections.push(el('h3', {}, `${locked ? '🔒 ' : ''}${say('Kapitel', 'Chapter')} ${chapter}: ${CHAPTERS[chapter - 1]}`),
        locked ? el('p', { class: 'dim' }, say(`Öffnet sich, wenn du zwei Quests aus Kapitel ${chapter - 1} geschafft hast.`, `Opens when you have finished two quests of chapter ${chapter - 1}.`)) : el('div', { class: 'quests' }, ...list.filter((q) => q.chapter === chapter).map((q) => this.card(q))));
    } else sections.push(el('div', { class: 'quests' }, ...list.map((q) => this.card(q))));
    this.ctx.show(`📜 ${say('Quest-Buch', 'Quest book')}`,
      el('div', { class: 'rank' }, el('span', { class: 'big' }, icon), el('div', {}, el('strong', {}, name), el('span', { class: 'dim' }, `⭐ ${state.stars} ${say('von', 'of')} ${QUESTS.length}${next ? ` · ${say('nächster Rang ab', 'next rank at')} ${next[0]}` : ''}`))),
      el('div', { class: 'tabs' }, ...TRACKS.map(([id, symbol, label]) => el('button', { 'aria-pressed': String(id === track), onclick: () => this.open(id) }, symbol + label))),
      el('p', { class: 'dim' }, INTRO[track]), ...sections);
  }

  private card(q: Quest): HTMLElement {
    const { state } = this.ctx.quests, count = state.count.get(q.id)!, done = state.done.has(q.id), pinned = this.pinned === q;
    return el('article', { class: done ? 'quest done' : 'quest' },
      el('header', {}, el('span', { class: 'big' }, done ? '⭐' : q.icon), el('strong', {}, q.title), q.together ? el('small', { class: 'badge' }, say(`ab ${q.together} Personen`, `${q.together}+ players`)) : null),
      el('p', {}, q.text),
      el('div', { class: 'progress' }, el('div', { class: 'time goal' }, Object.assign(el('i', {}), { style: `width:${(100 * count) / q.goal}%` })), el('small', {}, `${count} / ${q.goal}`)),
      el('div', { class: 'row' },
        q.action && !done ? el('button', { class: 'primary', onclick: () => this.act(q) }, this.label(q)) : null,
        q.id === 'bus' && count > 0 ? el('button', { onclick: () => this.bus(q) }, say('Mein Ergebnis', 'My result')) : null,
        !done ? el('button', { 'aria-pressed': String(pinned), onclick: () => { save('pinned', pinned ? null : q.id); this.ctx.quests.onChange(); this.open(); } }, pinned ? `📌 ${say('Nicht mehr anzeigen', 'Unpin')}` : `📌 ${say('Anzeigen', 'Pin')}`) : null),
      el('details', {}, el('summary', {}, say('Was bringt das?', 'What is it good for?')), q.why, ' ', q.source ? el('a', { href: q.source, target: '_blank', rel: 'noopener noreferrer' }, say('Quelle', 'Source')) : null));
  }
  private label(q: Quest): string {
    switch (q.action) {
      case 'timer': return say('Uhr starten', 'Start the clock');
      case 'place': return say('Ich bin da', 'I am here');
      case 'bus': return say('Bus messen', 'Time the bus');
      case 'litter': return say('Müll gefunden', 'Found litter');
      case 'invite': return say('Link verschicken', 'Send the link');
      default: return DAILY.has(q.id) ? say('Heute geschafft', 'Done today') : say('Geschafft', 'Done');
    }
  }
  private act(q: Quest): void {
    if (q.action === 'timer') return void this.reading(q);
    if (q.action === 'place') return this.place(q);
    if (q.action === 'bus') return this.bus(q);
    if (q.action === 'litter') return this.litter(q);
    if (q.action === 'invite') return this.invite(q);
    void this.tick(q);
  }
  /** Shows one quest on a page of its own */
  private page(q: Quest, ...content: Content[]): void {
    clearInterval(this.timer);
    this.ctx.show(`${q.icon} ${q.title}`, ...content, el('div', { class: 'row' }, el('button', { onclick: () => this.open(q.track) }, say('Zurück', 'Back'))));
  }
  private after(q: Quest): void {
    if (this.ctx.quests.state.done.has(q.id) && q.think) return this.think(q);
    if (!this.ctx.quests.state.done.has(q.id)) { toast(PRAISE[Math.floor(Math.random() * PRAISE.length)]!); play('good'); }
    this.open(q.track);
  }
  /** Asked once a quest is finished. The answer is for the player only, it is not stored. */
  think(q: Quest): void {
    const { ask, answers } = q.think!;
    this.page(q, el('p', {}, say('Geschafft! Eine Frage zum Nachdenken:', 'Done! One question to think about:')), el('h3', {}, ask),
      el('div', { class: 'modes' }, ...answers.map((a) => el('button', { onclick: () => { toast(say('Danke fürs Nachdenken!', 'Thank you for thinking about it!')); this.open(q.track); } }, a))));
  }

  private async tick(q: Quest): Promise<void> {
    const { at } = await now();
    if (DAILY.has(q.id) && tickedToday(this.ctx.quests.entries, q.id, at)) return toast(say('Heute hast du das schon. Morgen geht es weiter.', 'You have already done this today. Carry on tomorrow.'));
    const reason = await this.ctx.quests.record({ t: 'tick', quest: q.id });
    if (reason) return toast(reason === 'no clock' ? OFFLINE : reason === 'pause' ? say('Warte zehn Minuten bis zum nächsten Mal.', 'Wait ten minutes before the next one.') : say('Das zählt gerade nicht.', 'This does not count right now.'));
    this.after(q);
  }

  private async reading(q: Quest): Promise<void> {
    const mark = this.ctx.quests.entries.findLast((e) => (e.fact.t === 'begin' || e.fact.t === 'timer') && e.fact.quest === q.id), start = await now();
    let begun = mark?.fact.t === 'begin' && start.at - mark.at < 180 * MINUTE ? mark.at : 0;
    if (!begun) { if (await this.ctx.quests.record({ t: 'begin', quest: q.id })) return toast(OFFLINE); begun = start.at; }
    const from = performance.now() - (start.at - begun), clock = el('div', { class: 'countdown' }), finish = el('button', { class: 'primary', disabled: true, onclick: async () => {
      if (await this.ctx.quests.record({ t: 'timer', quest: q.id })) return toast(say('Noch ein kleines bisschen.', 'Just a little longer.'));
      this.after(q);
    } }, say('Fertig gelesen', 'Finished reading'));
    this.page(q, el('p', {}, say('Leg das Gerät weg und lies in deinem Buch. Die Uhr läuft weiter, auch wenn du das Spiel schließt.', 'Put the device away and read your book. The clock keeps running, even if you close the game.')), clock, finish);
    const draw = () => {
      if (!clock.isConnected) return clearInterval(this.timer);
      const left = Math.max(0, READING_MINUTES * 60 - Math.floor((performance.now() - from) / 1000));
      clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      if (left === 0 && finish.disabled) { finish.disabled = false; play('win'); }
    };
    this.timer = window.setInterval(draw, 500);
    draw();
  }

  private place(q: Quest): void {
    const note = el('p', { 'aria-live': 'polite' }, ''), go = el('button', { class: 'primary', onclick: async () => {
      go.disabled = true;
      note.textContent = say('Einen Moment, dein Standort wird bestimmt …', 'One moment, finding your location …');
      const found = await locate(q.place!);
      go.disabled = false;
      if (found === 'denied') note.textContent = say('Dein Standort ist nicht verfügbar. Erlaube ihn im Browser, wenn du möchtest.', 'Your location is not available. Allow it in the browser if you like.');
      else if (found === 'vague') note.textContent = say('Dein Standort ist zu ungenau. Geh nach draußen und versuch es noch einmal.', 'Your location is too vague. Go outside and try again.');
      else if (found.away > 0) note.textContent = say(`Noch nicht da. Am nächsten ist: ${found.name}, ${distance(found.away)}.`, `Not there yet. The closest is ${found.name}, ${distance(found.away)}.`);
      else {
        const reason = await this.ctx.quests.record({ t: 'place', place: q.place! });
        if (reason) note.textContent = reason === 'no clock' ? OFFLINE : say('Hier warst du heute schon. Komm an einem anderen Tag wieder.', 'You have been here today. Come back on another day.');
        else this.after(q);
      }
    } }, say('Ich bin da', 'I am here'));
    this.page(q, el('p', {}, q.text), el('p', { class: 'dim' }, INTRO.out), note, go);
  }

  private invite(q: Quest): void {
    const link = inviteLink(this.ctx.quests.key), text = say('Komm mit mir auf den Campus der GISW!', 'Join me on the GISW campus!'), count = this.ctx.quests.state.count.get(q.id)!;
    save('invited', 'yes'); // from now on we look for guests at every start
    void this.ctx.quests.expectGuests();
    const copy = () => void navigator.clipboard.writeText(link).then(() => toast(say('Link kopiert', 'Link copied')), () => field.select()), field = el('input', { type: 'text', readOnly: true, value: link, 'aria-label': say('Dein Link', 'Your link'), onfocus: () => field.select() });
    this.page(q, el('p', {}, q.text), field,
      el('div', { class: 'row' }, 'share' in navigator ? el('button', { class: 'primary', onclick: () => void navigator.share({ title: 'GISW Open World', text, url: link }).catch(() => { /* changed their mind */ }) }, `💌 ${say('Link teilen', 'Share the link')}`) : null, el('button', { class: 'share' in navigator ? '' : 'primary', onclick: copy }, `📋 ${say('Link kopieren', 'Copy the link')}`)),
      el('p', {}, say(`Schon da: ${count} von ${q.goal}`, `Already here: ${count} of ${q.goal}`)),
      el('p', { class: 'dim' }, say('Schick ihn nur Leuten, die du kennst, und stell ihn nicht öffentlich ins Internet. Der Link enthält deinen öffentlichen Schlüssel, aber nicht deinen Namen. Jede Person zählt einmal, auch wenn du gerade nicht spielst.', 'Only send it to people you know and do not post it publicly. The link contains your public key but not your name. Every person counts once, even while you are not playing.')));
  }

  private bus(q: Quest): void {
    const way = el('select', {}, el('option', { value: 'to' }, say('Morgens zur Schule', 'To school in the morning')), el('option', { value: 'from' }, say('Nachmittags nach Hause', 'Home in the afternoon')));
    way.value = new Date().getHours() < 12 ? 'to' : 'from';
    const due = el('input', { type: 'time', value: load(`bus-${way.value}`) ?? '' });
    way.addEventListener('change', () => { due.value = load(`bus-${way.value}`) ?? ''; });
    const note = el('p', { 'aria-live': 'polite' }), arrived = el('button', { class: 'primary', onclick: async () => {
      const [h, m] = due.value.split(':').map(Number);
      if (h === undefined || m === undefined || Number.isNaN(h)) { note.textContent = say('Trag zuerst ein, wann der Bus kommen soll.', 'First enter when the bus should come.'); return; }
      save(`bus-${way.value}`, due.value);
      const { at } = await now(), planned = new Date(at);
      planned.setHours(h, m, 0, 0);
      const delay = Math.round((at - planned.getTime()) / MINUTE);
      if (delay < -15 || delay > 90) { note.textContent = say('Tippe erst, wenn der Bus wirklich da ist.', 'Only tap when the bus is really there.'); return; }
      const reason = await this.ctx.quests.record({ t: 'bus', way: way.value as 'to', delay });
      if (reason) { note.textContent = reason === 'no clock' ? OFFLINE : say('Diese Fahrt hast du heute schon gemessen.', 'You have already timed this ride today.'); return; }
      toast(late(delay));
      if (this.ctx.quests.state.done.has(q.id) && busReport(this.ctx.quests.entries).rides.length === q.goal) this.think(q); else this.bus(q);
    } }, `🚌 ${say('Der Bus ist da!', 'The bus is here!')}`);
    const report = busReport(this.ctx.quests.entries), summary = say(`${report.rides.length} Fahrten, ${report.punctual} davon pünktlich, im Schnitt ${number(report.mean)} Minuten ${report.mean < 0 ? 'zu früh' : 'später'}.`, `${report.rides.length} rides, ${report.punctual} of them on time, ${number(report.mean)} minutes ${report.mean < 0 ? 'early' : 'late'} on average.`);
    this.page(q,
      el('p', { class: 'dim' }, say('Bleib hinter dem Bordstein. Tippe, sobald der Bus bei dir zu Hause hält. Morgens nehmen deine Eltern das Gerät danach wieder mit, in der Schule brauchst du es nicht. Haltestelle und Uhrzeit bleiben auf deinem Gerät.', 'Stay behind the kerb. Tap as soon as the bus stops near your home. In the morning your parents take the device back with them, you do not need it at school. Your stop and times stay on your device.')),
      el('div', { class: 'row fields' }, el('label', {}, say('Fahrt', 'Ride'), way), el('label', {}, say('Geplant um', 'Planned for'), due), arrived), note,
      ...(report.rides.length ? [el('h3', {}, say('Dein Ergebnis', 'Your result')), el('p', {}, summary),
        el('div', { class: 'rides' }, ...report.rides.slice(-14).map((d) => el('div', { class: d <= 5 && d >= -2 ? 'ok' : 'late' }, el('span', {}, `${d > 0 ? '+' : ''}${d}`), Object.assign(el('i', {}), { style: `height:${Math.min(100, 8 + Math.abs(d) * 5)}%` })))),
        el('div', { class: 'row' }, el('button', { onclick: () => void navigator.clipboard.writeText(summary).then(() => toast(say('Kopiert', 'Copied')), () => {}) }, say('Ergebnis für die Klasse kopieren', 'Copy the result for your class')))] : []));
  }

  private litter(q: Quest): void {
    let before = '', kind = '', tookAt = 0;
    const note = el('p', { 'aria-live': 'polite' });
    const shot = (label: string, use: (print: string) => void) => {
      const input = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
        const file = input.files?.[0];
        input.value = '';
        if (!file) return;
        const photo = await inspect(file);
        if (typeof photo === 'string') { note.textContent = { old: say('Das Foto ist älter als zehn Minuten. Mach bitte ein neues.', 'This photo is more than ten minutes old. Please take a new one.'), empty: say('Auf dem Foto ist fast nichts zu sehen.', 'There is almost nothing to see in this photo.'), broken: say('Das Bild lässt sich nicht öffnen.', 'The picture cannot be opened.') }[photo]; return; }
        use(photo.print);
      } });
      input.setAttribute('capture', 'environment');
      return el('div', {}, input, el('button', { class: 'primary', onclick: () => input.click() }, `📷 ${label}`));
    };
    const safety = el('ul', { class: 'dim' }, ...[
      say('Nur mit Handschuhen oder Greifzange, danach Hände waschen.', 'Only with gloves or a litter picker, and wash your hands afterwards.'),
      say('Scherben, Spritzen, Zigaretten und Ekliges lässt du liegen. Sag einer erwachsenen Person Bescheid.', 'Leave broken glass, needles, cigarettes and nasty things. Tell an adult.'),
      say('Nicht an der Straße oder am Wasser. Keine Menschen fotografieren.', 'Not near roads or water. Do not photograph people.'),
      say('Die Fotos bleiben auf deinem Gerät und werden im Spiel nicht gespeichert.', 'The photos stay on your device and are not kept in the game.')].map((line) => el('li', {}, line)));
    const second = () => this.page(q, el('h3', {}, say('2. Wirf den Müll weg', '2. Throw the litter away')), el('p', {}, say('Mach dann ein Foto von der sauberen Stelle.', 'Then take a photo of the clean spot.')), note, shot(say('Saubere Stelle', 'Clean spot'), async (after) => {
      if (performance.now() - tookAt < 15_000) { note.textContent = say('Das ging schnell! Wirf den Müll erst in den Eimer.', 'That was quick! Put the litter in the bin first.'); return; }
      const reason = await this.ctx.quests.record({ t: 'litter', kind, before, after });
      if (reason) note.textContent = say('Die beiden Fotos sehen fast gleich aus, oder du hast eines schon benutzt. Mach bitte ein neues.', 'The two photos look almost the same, or you have used one before. Please take a new one.');
      else this.after(q);
    }));
    const kinds = el('div', { class: 'tabs' }, ...KINDS.map(([id, label]) => el('button', { 'aria-pressed': 'false', onclick: (event: Event) => { kind = id; for (const b of kinds.children) b.setAttribute('aria-pressed', String(b === event.currentTarget)); } }, label)));
    this.page(q, safety, el('h3', {}, say('1. Was liegt da?', '1. What is lying there?')), kinds, note, shot(say('Müll fotografieren', 'Photograph the litter'), (print) => {
      if (!kind) { note.textContent = say('Wähle zuerst aus, was es ist.', 'First choose what it is.'); return; }
      before = print; tookAt = performance.now(); note.textContent = '';
      second();
    }));
  }
}
const number = (v: number) => Math.abs(v).toLocaleString(say('de-DE', 'en-US'), { maximumFractionDigits: 1 });
const distance = (m: number) => (m < 1000 ? say(`noch ${Math.round(m / 10) * 10} m`, `${Math.round(m / 10) * 10} m to go`) : say(`noch ${number(m / 1000)} km`, `${number(m / 1000)} km to go`));
const late = (d: number) => (d > 5 ? say(`${d} Minuten zu spät`, `${d} minutes late`) : d < -2 ? say(`${-d} Minuten zu früh`, `${-d} minutes early`) : say('Pünktlich!', 'On time!'));

/** Paper in the school colours, for a finished quest */
export function confetti(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = el('div', { class: 'confetti' }, ...Array.from({ length: 60 }, (_, i) => Object.assign(el('i', {}), { style: `left:${Math.random() * 100}%;background:${['#c8402f', '#ffc933', '#1d5fa8', '#3f9150'][i % 4]};animation-delay:${Math.random() * 0.6}s;--turn:${Math.random() * 900 - 450}deg;--drift:${Math.random() * 30 - 15}vw` })));
  document.body.append(box);
  setTimeout(() => box.remove(), 4200);
}
