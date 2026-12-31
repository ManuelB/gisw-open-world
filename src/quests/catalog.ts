import { say } from '../i18n';
import { stationById, type Level, type Subject } from '../games/stations';
import { day, type Entry, type Fact } from './log';
import type { PlaceKind } from './where';

export type Track = 'story' | 'out' | 'life' | 'care';
/** What the button of a quest does */
export type Action = 'teeth' | 'tick' | 'timer' | 'place' | 'bus' | 'litter' | 'invite';
export interface Quest {
  id: string; track: Track; icon: string;
  /** Only for the story: chapters open one after the other. */
  chapter?: 1 | 2 | 3 | 4;
  title: string; text: string; goal: number;
  /** How far a player has got */
  count(facts: readonly Fact[], entries: readonly Entry[]): number;
  /** Smallest number of players, this one included */
  together?: number;
  action?: Action; place?: PlaceKind;
  /** Question at the end. Thinking about it is what makes helping stick. Answers are not stored. */
  think?: { ask: string; answers: string[] };
  /** What research knows about it, honestly */
  why: string; source?: string;
}

const points = (facts: readonly Fact[], fits: (level: Level, subject: Subject | undefined) => boolean) =>
  facts.reduce((sum, f) => { const s = f.t === 'game' ? stationById.get(f.station) : undefined; return f.t === 'game' && s && fits(s.level, s.subject) ? sum + f.points : sum; }, 0);
const teams = (facts: readonly Fact[]) => facts.filter((f) => f.t === 'team');
const ticks = (quest: string) => (facts: readonly Fact[]) => facts.filter((f) => f.t === 'tick' && f.quest === quest).length;
const people = (facts: readonly Fact[], kind: Fact['t']) => new Set(facts.flatMap((f) => (f.t === kind && 'witnesses' in f ? f.witnesses.map((w) => w.by) : []))).size;
/** Three in each of the five rooms, eight outside */
export const FEATHERS = 23;

const GAMIFICATION = say('Spielerische Elemente helfen beim Lernen im Schnitt etwas. Die Wirkung ist klein bis mittel.', 'Game elements help learning somewhat on average. The effect is small to moderate.'), GAMIFICATION_LINK = 'https://d-nb.info/1309619018/34';
const CURIOUS = say('Menschen erkunden mehr, wenn es hohe Orte, versteckte Ecken und seltsame Dinge gibt.', 'People explore more when there are high places, hidden corners and odd things.'), CURIOUS_LINK = 'https://doi.org/10.1145/3474698';
const TOGETHER = say('Am besten wirken Spiele, in denen man gemeinsam im Team antritt.', 'Games work best when people compete as a team.');
const PLACES = say('Spiele, die nach draußen locken, bringen im Schnitt etwas mehr Bewegung. Die Wirkung lässt mit der Zeit nach.', 'Games that lure people outside lead to a little more movement on average. The effect fades over time.'), PLACES_LINK = 'https://doi.org/10.2196/26779';
const SERVICE = say('Helfen lehrt vor allem dann etwas, wenn man danach darüber nachdenkt.', 'Helping teaches most when you think about it afterwards.'), SERVICE_LINK = 'https://doi.org/10.1111/cdev.12274';

export const QUESTS: Quest[] = [
  // 1: arriving
  { id: 'tour', track: 'story', chapter: 1, icon: '🧭', goal: 5, title: say('Der große Rundgang', 'The grand tour'), text: say('Besuche alle fünf Orte: Kindergarten, Grundschule, Oberschule, Turnhalle und Aula.', 'Visit all five places: kindergarten, elementary school, upper school, gym and assembly hall.'),
    count: (f) => f.filter((x) => x.t === 'visit' && x.zone !== 'campus').length, why: CURIOUS, source: CURIOUS_LINK },
  { id: 'warm-up', track: 'story', chapter: 1, icon: '🎯', goal: 100, title: say('Warm werden', 'Warming up'), text: say('Hol 100 Punkte in Mini-Games deiner Wahl.', 'Score 100 points in mini games of your choice.'),
    count: (f) => points(f, () => true), why: GAMIFICATION, source: GAMIFICATION_LINK },
  { id: 'hello', track: 'story', chapter: 1, icon: '👋', goal: 2, together: 2, title: say('Hallo zusammen', 'Hello everyone'), text: say('Wink zwei verschiedenen Leuten zu.', 'Wave at two different people.'),
    count: (f) => people(f, 'wave'), why: say('Sich verbunden zu fühlen ist einer der drei Gründe, warum Spiele Freude machen.', 'Feeling connected is one of three reasons why games are fun.'), source: 'https://doi.org/10.1007/s11031-006-9051-8' },
  { id: 'invite', track: 'story', chapter: 1, icon: '💌', goal: 2, action: 'invite', title: say('Bring Freunde mit', 'Bring your friends'), text: say('Schick deinen Link zwei Leuten, die du kennst. Es zählt, sobald sie darüber ins Spiel kommen.', 'Send your link to two people you know. It counts as soon as they join the game through it.'),
    count: (f) => people(f, 'invite'), why: TOGETHER, source: GAMIFICATION_LINK },
  { id: 'feathers-3', track: 'story', chapter: 1, icon: '🪶', goal: 3, title: say('Greifs verlorene Federn', "The griffin's lost feathers"), text: say('Der Greif hat Federn verloren. Finde drei. Schau auch oben, hinten und da, wo etwas nicht hinpasst.', 'The griffin has lost feathers. Find three. Look up, look behind things, and look where something does not belong.'),
    count: (f) => f.filter((x) => x.t === 'find').length, why: CURIOUS, source: CURIOUS_LINK },
  // 2: knowledge
  { id: 'math', track: 'story', chapter: 2, icon: '➗', goal: 500, title: say('Zahlenfutter', 'Number crunch'), text: say('Sammle 500 Punkte in Mathematik.', 'Collect 500 points in maths.'), count: (f) => points(f, (_, s) => s === 'math'), why: GAMIFICATION, source: GAMIFICATION_LINK },
  { id: 'deutsch', track: 'story', chapter: 2, icon: '🇩🇪', goal: 500, title: say('Wortschatzkiste', 'Treasure chest of words'), text: say('Sammle 500 Punkte in Deutsch.', 'Collect 500 points in German.'), count: (f) => points(f, (_, s) => s === 'deutsch'), why: GAMIFICATION, source: GAMIFICATION_LINK },
  { id: 'english', track: 'story', chapter: 2, icon: '🇺🇸', goal: 500, title: say('English Adventure', 'English adventure'), text: say('Sammle 500 Punkte in Englisch.', 'Collect 500 points in English.'), count: (f) => points(f, (_, s) => s === 'english'), why: GAMIFICATION, source: GAMIFICATION_LINK },
  { id: 'moves', track: 'story', chapter: 2, icon: '🏋️', goal: 400, title: say('Greif in Form', 'Griffin in shape'), text: say('Sammle 400 Punkte in der Turnhalle.', 'Collect 400 points in the gym.'), count: (f) => points(f, (l) => l === 'gym'), why: PLACES, source: PLACES_LINK },
  // 3: friends
  { id: 'circle', track: 'story', chapter: 3, icon: '⭕', goal: 1, together: 3, title: say('Der Freundschaftskreis', 'The friendship circle'), text: say('Stellt euch zu dritt fünf Sekunden lang in den Kreis am Greentop.', 'Three of you stand in the circle at the Greentop for five seconds.'),
    count: (f) => f.filter((x) => x.t === 'circle' && x.witnesses.length >= 2).length, why: TOGETHER, source: GAMIFICATION_LINK },
  { id: 'team', track: 'story', chapter: 3, icon: '🤝', goal: 3, together: 2, title: say('Teamgeist', 'Team spirit'), text: say('Schafft dreimal das Teamziel. Wählt bei einem Mini-Game „Gemeinsam“.', 'Reach the team goal three times. Choose "Together" in a mini game.'), count: (f) => teams(f).length, why: TOGETHER, source: GAMIFICATION_LINK },
  { id: 'all-round', track: 'story', chapter: 3, icon: '🎓', goal: 3, together: 2, title: say('Alleskönner-Team', 'All-round team'), text: say('Schafft das Teamziel in Mathematik, Deutsch und Englisch.', 'Reach the team goal in maths, German and English.'),
    count: (f) => new Set(teams(f).map((x) => stationById.get(x.station)?.subject).filter(Boolean)).size, why: TOGETHER, source: GAMIFICATION_LINK },
  { id: 'gym-team', track: 'story', chapter: 3, icon: '🏐', goal: 1, together: 3, title: say('Zu dritt in Bewegung', 'Three on the move'), text: say('Schafft zu dritt ein Teamziel in der Turnhalle.', 'Three of you reach a team goal in the gym.'),
    count: (f) => teams(f).filter((x) => stationById.get(x.station)?.exercise && x.witnesses.length >= 2).length, why: TOGETHER, source: GAMIFICATION_LINK },
  // 4: masters
  { id: 'feathers-all', track: 'story', chapter: 4, icon: '✨', goal: FEATHERS, title: say('Alle Federn', 'Every feather'), text: say(`Finde alle ${FEATHERS} goldenen Federn. In jedem Raum sind drei, draußen acht.`, `Find all ${FEATHERS} golden feathers. There are three in every room and eight outside.`), count: (f) => f.filter((x) => x.t === 'find').length, why: CURIOUS, source: CURIOUS_LINK },
  { id: 'one-round', track: 'story', chapter: 4, icon: '🚀', goal: 250, title: say('Raketenrunde', 'Rocket round'), text: say('Hol 250 Punkte in einer einzigen Quizrunde.', 'Score 250 points in a single quiz round.'),
    count: (f) => Math.max(0, ...f.map((x) => (x.t === 'game' && stationById.get(x.station)?.subject ? x.points : 0))), why: GAMIFICATION, source: GAMIFICATION_LINK },
  { id: 'nobody-alone', track: 'story', chapter: 4, icon: '💛', goal: 3, together: 2, title: say('Niemand bleibt allein', 'Nobody is left out'), text: say('Schaff Teamziele mit drei verschiedenen Leuten. Lade auch jemanden ein, der gerade allein ist.', 'Reach team goals with three different people. Invite somebody who is on their own, too.'),
    count: (f) => people(f, 'team'), think: { ask: say('Woran merkst du, dass jemand gern mitspielen würde?', 'How can you tell that somebody would like to join in?'), answers: [say('Die Person schaut zu', 'They are watching'), say('Sie steht oft allein', 'They are often alone'), say('Ich frage einfach', 'I just ask')] },
    why: say('Kinder, deren Spiele Helfen zeigen, helfen später im Schnitt selbst etwas mehr.', 'Children whose games show helping go on to help a little more themselves, on average.'), source: 'https://doi.org/10.1177/0146167209333045' },
  // Out and about
  { id: 'school', track: 'out', icon: '🏫', goal: 3, action: 'place', place: 'school', title: say('In echt dabei', 'There for real'), text: say('Sei an drei Tagen wirklich an der Schule und tippe dort auf „Ich bin da“.', 'Be at the real school on three days and tap "I am here".'), count: (f) => f.filter((x) => x.t === 'place' && x.place === 'school').length, why: PLACES, source: PLACES_LINK },
  { id: 'library', track: 'out', icon: '📚', goal: 1, action: 'place', place: 'library', title: say('Bücherwurm unterwegs', 'Bookworm on tour'), text: say('Besuche mit deiner Familie eine öffentliche Bücherei rund um Washington.', 'Visit a public library around Washington with your family.'), count: (f) => f.filter((x) => x.t === 'place' && x.place === 'library').length, why: PLACES, source: PLACES_LINK },
  { id: 'park', track: 'out', icon: '🌳', goal: 2, action: 'place', place: 'park', title: say('Ab ins Grüne', 'Off to the park'), text: say('Geh an zwei Tagen mit deiner Familie oder Freunden in einen Park in der Nähe der Schule.', 'Go to a park near the school with family or friends on two days.'), count: (f) => f.filter((x) => x.t === 'place' && x.place === 'park').length, why: PLACES, source: PLACES_LINK },
  // Everyday life
  { id: 'teeth', track: 'life', icon: '🪥', goal: 7, action: 'teeth', title: say('Strahlende Woche', 'Sparkling week'), text: say('Putz sieben Tage lang morgens und abends die Zähne. Hak jeden Tag ab.', 'Brush your teeth in the morning and evening for seven days. Tick off every day.'), count: ticks('teeth'),
    why: say('In einer kleinen Studie putzten Kinder mit einer Spiel-App gründlicher. Bis etwas zur Gewohnheit wird, dauert es meist rund zwei Monate. Eine Woche ist ein guter Anfang.', 'In a small study, children with a game app brushed more thoroughly. Forming a habit usually takes about two months. One week is a good start.'), source: 'https://doi.org/10.1186/s12903-020-01374-2' },
  { id: 'reading', track: 'life', icon: '📖', goal: 10, action: 'timer', title: say('10 × 10 Minuten lesen', 'Read 10 × 10 minutes'), text: say('Starte die Uhr, lies zehn Minuten in einem Buch und hak es danach ab.', 'Start the clock, read a book for ten minutes, then tick it off.'), count: (f) => f.filter((x) => x.t === 'timer' && x.quest === 'reading').length,
    why: say('Am besten klappt eine neue Gewohnheit, wenn du sie selbst aussuchst und immer zur gleichen Zeit machst.', 'A new habit works best when you choose it yourself and do it at the same time every day.'), source: 'https://doi.org/10.3390/healthcare12232488' },
  { id: 'seesaw', track: 'life', icon: '📱', goal: 5, action: 'tick', title: say('Seesaw-Held', 'Seesaw hero'), text: say('Mach fünf Aufgaben auf Seesaw. Hak jede ab, wenn sie abgegeben ist.', 'Do five activities on Seesaw. Tick each one off when you have handed it in.'), count: ticks('seesaw'), why: GAMIFICATION, source: GAMIFICATION_LINK },
  // Responsibility
  { id: 'bus', track: 'care', icon: '🚌', goal: 5, action: 'bus', title: say('Bus-Detektiv', 'Bus detective'), text: say('Kommt der Bus pünktlich? Miss es fünfmal und sieh dir dein Ergebnis an.', 'Is the bus on time? Measure it five times and look at your result.'), count: (f) => f.filter((x) => x.t === 'bus').length,
    think: { ask: say('Was machst du mit deinem Ergebnis?', 'What will you do with your result?'), answers: [say('In der Klasse vergleichen', 'Compare it in class'), say('Der Schule Bescheid sagen', 'Tell the school'), say('Mich bei der Fahrerin oder dem Fahrer bedanken', 'Thank the driver')] },
    why: say('In Pittsburgh haben Fahrgäste gemeinsam gemessen, wann Busse kommen. Das hat allen geholfen.', 'In Pittsburgh, passengers measured together when buses arrive. It helped everyone.'), source: 'https://www.hcii.cmu.edu/hcii-impacts/tiramisu-transit' },
  { id: 'litter', track: 'care', icon: '🗑️', goal: 3, action: 'litter', title: say('Müll-Mission', 'Litter mission'), text: say('Fotografiere Müll, der herumliegt, wirf ihn weg und fotografiere die saubere Stelle. Dreimal.', 'Take a photo of litter, throw it away and take a photo of the clean spot. Three times.'), count: (f) => f.filter((x) => x.t === 'litter').length,
    think: { ask: say('Wie bleibt der Ort sauber?', 'How can the place stay clean?'), answers: [say('Mehr Mülleimer', 'More bins'), say('Weniger Verpackung', 'Less packaging'), say('Andere freundlich ansprechen', 'Ask others kindly')] }, why: SERVICE, source: SERVICE_LINK },
  { id: 'kind', track: 'care', icon: '💝', goal: 3, action: 'tick', title: say('Drei gute Taten', 'Three acts of kindness'), text: say('Tu an drei Tagen jemandem etwas Gutes: trösten, helfen, teilen, danken.', 'Do something kind on three days: comfort, help, share, say thank you.'), count: ticks('kind'),
    think: { ask: say('Wie hat sich das angefühlt?', 'How did it feel?'), answers: [say('Schön', 'Lovely'), say('Erst komisch, dann gut', 'Odd at first, then good'), say('Ich mache weiter', 'I will carry on')] },
    why: say('Kinder von 9 bis 11, die jede Woche drei gute Taten vollbrachten, wurden in ihrer Klasse beliebter.', 'Children aged 9 to 11 who did three kind acts a week became better liked in their class.'), source: 'https://doi.org/10.1371/journal.pone.0051380' },
  { id: 'energy', track: 'care', icon: '💡', goal: 5, action: 'tick', title: say('Energie-Detektiv', 'Energy detective'), text: say('Mach an fünf Tagen Licht oder Geräte aus, die niemand braucht.', 'On five days, switch off lights or devices nobody needs.'), count: ticks('energy'),
    think: { ask: say('Wo wird bei dir am meisten Strom verschwendet?', 'Where do you see most energy wasted?'), answers: [say('Zu Hause', 'At home'), say('In der Schule', 'At school'), say('Überall ein bisschen', 'A little everywhere')] }, why: SERVICE, source: SERVICE_LINK },
];
export const questById = new Map(QUESTS.map((q) => [q.id, q]));

export interface State { done: Set<string>; count: Map<string, number>; chapter: number; stars: number }
/** Two finished quests of a chapter open the next one, so nobody gets stuck on a quest they do not like or cannot do alone. */
export function state(entries: readonly Entry[]): State {
  const facts = entries.map((e) => e.fact), count = new Map(QUESTS.map((q) => [q.id, Math.min(q.goal, q.count(facts, entries))])), done = new Set(QUESTS.filter((q) => count.get(q.id)! >= q.goal).map((q) => q.id));
  let chapter = 1;
  while (chapter < 4 && QUESTS.filter((q) => q.chapter === chapter && done.has(q.id)).length >= 2) chapter++;
  return { done, count, chapter, stars: done.size };
}
export const RANKS: [stars: number, icon: string, name: string][] = [[0, '🥚', say('Greifen-Ei', 'Griffin egg')], [2, '🐣', say('Küken', 'Hatchling')], [6, '🐥', say('Nestflieger', 'Fledgling')], [12, '🦅', say('Himmelsgreif', 'Sky griffin')], [20, '👑', say('Goldener Greif', 'Golden griffin')]];
export const rank = (stars: number) => RANKS.findLast(([from]) => stars >= from)!;

/** Average delay and share of punctual buses. Up to five minutes late counts as on time. */
export function busReport(entries: readonly Entry[]): { rides: number[]; mean: number; punctual: number } {
  const rides = entries.flatMap((e) => (e.fact.t === 'bus' ? [e.fact.delay] : []));
  return { rides, mean: rides.length ? rides.reduce((a, b) => a + b, 0) / rides.length : 0, punctual: rides.filter((d) => d <= 5 && d >= -2).length };
}
export const tickedToday = (entries: readonly Entry[], quest: string, now: number) => entries.some((e) => e.fact.t === 'tick' && e.fact.quest === quest && day(e.at) === day(now));
