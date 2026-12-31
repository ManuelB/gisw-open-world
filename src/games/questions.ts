import type { Key, Lang } from '../i18n';
import type { Level, Subject } from './stations';

export interface Question {
  task: Key;
  /** Shown large. Emoji, a calculation, a word or a sentence with a gap. */
  prompt: string;
  /** Read aloud when the question appears */
  say?: { text: string; lang: Lang };
  kind: 'choice' | 'spell';
  /** Answers to choose from, or the shuffled letters */
  options: string[];
  answer: string;
}
export type Random = () => number;

/** The same seed gives everyone in a round the same questions. */
export function seeded(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r: Random, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
const pick = <T>(r: Random, list: readonly T[]): T => list[Math.floor(r() * list.length)]!;
export function shuffle<T>(r: Random, list: readonly T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}
/** Wrong numbers close to the right one */
function near(r: Random, answer: number, spread: number, min = -Infinity): string[] {
  const options = new Set([answer]);
  while (options.size < 4) {
    const reach = Math.floor(spread), wrong = answer + int(r, -reach, reach);
    if (wrong >= min) options.add(wrong);
    spread += 0.25; // widens when most neighbours are taken
  }
  return shuffle(r, [...options].map(String));
}
const others = (r: Random, answer: string, pool: readonly string[]) => shuffle(r, [answer, ...shuffle(r, pool.filter((p) => p !== answer)).slice(0, 3)]);

// picture, German word with article, English word
const WORDS: [string, string, string, string][] = [
  ['🐶', 'der', 'Hund', 'dog'], ['🐱', 'die', 'Katze', 'cat'], ['🐟', 'der', 'Fisch', 'fish'], ['🐻', 'der', 'Bär', 'bear'],
  ['🐘', 'der', 'Elefant', 'elephant'], ['🦁', 'der', 'Löwe', 'lion'], ['🐸', 'der', 'Frosch', 'frog'], ['🐷', 'das', 'Schwein', 'pig'],
  ['🐴', 'das', 'Pferd', 'horse'], ['🐮', 'die', 'Kuh', 'cow'], ['🐝', 'die', 'Biene', 'bee'], ['🦋', 'der', 'Schmetterling', 'butterfly'],
  ['🍎', 'der', 'Apfel', 'apple'], ['🍌', 'die', 'Banane', 'banana'], ['🍓', 'die', 'Erdbeere', 'strawberry'], ['🍞', 'das', 'Brot', 'bread'],
  ['🧀', 'der', 'Käse', 'cheese'], ['🥕', 'die', 'Karotte', 'carrot'], ['🥚', 'das', 'Ei', 'egg'], ['🎂', 'der', 'Kuchen', 'cake'],
  ['🏠', 'das', 'Haus', 'house'], ['🌳', 'der', 'Baum', 'tree'], ['🌞', 'die', 'Sonne', 'sun'], ['🌙', 'der', 'Mond', 'moon'],
  ['⭐', 'der', 'Stern', 'star'], ['🌈', 'der', 'Regenbogen', 'rainbow'], ['🚗', 'das', 'Auto', 'car'], ['🚲', 'das', 'Fahrrad', 'bicycle'],
  ['🚂', 'der', 'Zug', 'train'], ['🚢', 'das', 'Schiff', 'ship'], ['📖', 'das', 'Buch', 'book'], ['✂️', 'die', 'Schere', 'scissors'],
  ['🔑', 'der', 'Schlüssel', 'key'], ['⏰', 'der', 'Wecker', 'alarm clock'], ['👟', 'der', 'Schuh', 'shoe'], ['🧦', 'die', 'Socke', 'sock'],
  ['🎒', 'der', 'Rucksack', 'backpack'], ['⚽', 'der', 'Ball', 'ball'], ['🎸', 'die', 'Gitarre', 'guitar'], ['🌻', 'die', 'Blume', 'flower'],
];
const LETTERS = (word: string) => [...word].length;
const spellable = (language: Lang) => WORDS.filter(([, , de, en]) => {
  const word = language === 'de' ? de : en;
  return !word.includes(' ') && LETTERS(word) >= 3 && LETTERS(word) <= 7;
});

// Sentence with a gap or a question, right answer, wrong answers
type Item = [string, string, ...string[]];
const DEUTSCH: Item[] = [
  ['Ich glaube, ___ es morgen regnet.', 'dass', 'das', 'daß'], ['___ Haus dort drüben gehört uns.', 'Das', 'Dass', 'Des'],
  ['Das Buch, ___ ich lese, ist spannend.', 'das', 'dass', 'was'], ['Wegen ___ Regens blieben wir drinnen.', 'des', 'dem', 'den'],
  ['Trotz ___ Kälte gingen wir hinaus.', 'der', 'die', 'dem'], ['Er hilft ___ Freund.', 'seinem', 'seinen', 'seiner'],
  ['Präteritum von „gehen“: ich ___', 'ging', 'gehte', 'gang'], ['Präteritum von „schwimmen“: sie ___', 'schwamm', 'schwimmte', 'schwomm'],
  ['Partizip II von „bringen“', 'gebracht', 'gebringt', 'gebrungen'], ['Partizip II von „singen“', 'gesungen', 'gesingt', 'gesangen'],
  ['Konjunktiv II von „er kommt“', 'er käme', 'er komme', 'er kam'], ['Konjunktiv I von „er ist“', 'er sei', 'er wäre', 'er war'],
  ['„Das Meer schläft.“ Welches Stilmittel?', 'Personifikation', 'Alliteration', 'Ironie'], ['„Milch macht müde Männer munter.“ Welches Stilmittel?', 'Alliteration', 'Metapher', 'Hyperbel'],
  ['„Er ist stark wie ein Löwe.“ Welches Stilmittel?', 'Vergleich', 'Metapher', 'Anapher'], ['„Ich habe es dir tausendmal gesagt.“ Welches Stilmittel?', 'Hyperbel', 'Euphemismus', 'Chiasmus'],
  ['„Bittersüß“ ist ein …', 'Oxymoron', 'Pleonasmus', 'Vergleich'], ['Plural von „der Atlas“', 'die Atlanten', 'die Atlase', 'die Atlen'],
  ['Wie schreibt man es richtig?', 'Rhythmus', 'Rythmus', 'Rhytmus'], ['Wie schreibt man es richtig?', 'nämlich', 'nähmlich', 'nemlich'],
  ['Wie schreibt man es richtig?', 'Standard', 'Standart', 'Standert'], ['Wie schreibt man es richtig?', 'Interesse', 'Intresse', 'Interrese'],
  ['Wie schreibt man es richtig?', 'ein bisschen', 'ein bischen', 'ein bißchen'], ['Ihr ___ morgen pünktlich da!', 'seid', 'seit', 'sind'],
  ['Ich warte ___ einer Stunde.', 'seit', 'seid', 'vor'], ['Wer schrieb „Faust“?', 'Johann Wolfgang von Goethe', 'Friedrich Schiller', 'Heinrich Heine'],
  ['Wer schrieb „Die Verwandlung“?', 'Franz Kafka', 'Thomas Mann', 'Bertolt Brecht'], ['Wer schrieb „Die Räuber“?', 'Friedrich Schiller', 'Theodor Fontane', 'Georg Büchner'],
  ['„Obwohl es spät war, blieb sie.“ Der Nebensatz ist …', 'konzessiv', 'kausal', 'final'], ['Welche Wortart ist „schnell“ in „Er läuft schnell“?', 'Adjektiv', 'Nomen', 'Pronomen'],
];
const ENGLISH: Item[] = [
  ['If I ___ you, I would apologize.', 'were', 'am', 'will be'], ['She has lived here ___ 2015.', 'since', 'for', 'from'],
  ['They have been waiting ___ two hours.', 'for', 'since', 'during'], ['He ___ to school every day.', 'goes', 'go', 'is go'],
  ['Past tense of "teach"', 'taught', 'teached', 'tought'], ['Past participle of "write"', 'written', 'wrote', 'writed'],
  ['Past tense of "swim"', 'swam', 'swum', 'swimmed'], ['Past participle of "go"', 'gone', 'went', 'goed'],
  ['I look forward to ___ you.', 'seeing', 'see', 'saw'], ['___ car is parked outside, not mine.', 'Their', "They're", 'There'],
  ['The dog wagged ___ tail.', 'its', "it's", "its'"], ['There are ___ people here than yesterday.', 'fewer', 'less', 'lesser'],
  ['"Become" auf Deutsch', 'werden', 'bekommen', 'kommen'], ['"Gift" auf Deutsch', 'Geschenk', 'Gift', 'Mitgift'],
  ['"Actually" auf Deutsch', 'eigentlich', 'aktuell', 'aktiv'], ['"Eventually" auf Deutsch', 'schließlich', 'eventuell', 'vielleicht'],
  ['"Sensible" auf Deutsch', 'vernünftig', 'sensibel', 'empfindlich'], ['"Chef" auf Deutsch', 'Koch', 'Chef', 'Boss'],
  ['"Brav" in English', 'well-behaved', 'brave', 'bold'], ['"Handy" (Telefon) in English', 'cell phone', 'handy', 'hand phone'],
  ['The opposite of "ancient"', 'modern', 'antique', 'elderly'], ['A synonym for "rapid"', 'fast', 'rare', 'loud'],
  ['By the time we arrived, the film ___.', 'had started', 'has started', 'starts'], ['The letter ___ yesterday.', 'was sent', 'sent', 'is sent'],
  ['Who wrote "Romeo and Juliet"?', 'William Shakespeare', 'Charles Dickens', 'Mark Twain'], ['Who wrote "1984"?', 'George Orwell', 'Aldous Huxley', 'Ernest Hemingway'],
  ['"The wind whispered." Which device?', 'personification', 'simile', 'rhyme'], ['"As brave as a lion." Which device?', 'simile', 'metaphor', 'irony'],
  ['Neither of the boys ___ here.', 'is', 'are', 'were being'], ['Which spelling is right?', 'necessary', 'neccessary', 'necesary'],
];

const minus = (text: string) => text.replaceAll('-', '−');
function math(level: Level, r: Random): Question {
  if (level === 'kiga') {
    const thing = pick(r, ['🍎', '🐞', '🎈', '🐥', '🍓', '🚗', '🌸', '🐟']);
    if (r() < 0.6) {
      const n = int(r, 1, 9);
      return { task: 'howMany', prompt: thing.repeat(n), kind: 'choice', options: near(r, n, 2, 1), answer: String(n) };
    }
    const a = int(r, 1, 4), b = int(r, 1, 4);
    return { task: 'together', prompt: `${thing.repeat(a)} + ${thing.repeat(b)}`, kind: 'choice', options: near(r, a + b, 2, 1), answer: String(a + b) };
  }
  let prompt: string, answer: number;
  if (level === 'grund') {
    const a = int(r, 2, 10), b = int(r, 2, 10), c = int(r, 11, 60), d = int(r, 5, 39);
    [prompt, answer] = pick(r, [[`${c} + ${d}`, c + d], [`${c + d} − ${d}`, c], [`${a} · ${b}`, a * b], [`${a * b} : ${a}`, b]] as [string, number][]);
    return { task: 'solve', prompt, kind: 'choice', options: near(r, answer, 6, 0), answer: String(answer) };
  }
  const a = int(r, 2, 9), b = int(r, 2, 12), x = int(r, -9, 9), n = int(r, 2, 5);
  const sign = (v: number) => (v < 0 ? `− ${-v}` : `+ ${v}`);
  const choices: [string, number][] = [
    [`${a}x ${sign(b)} = ${a * x + b},  x = ?`, x], [`${a * 5} % · ${b * 20}`, a * b], [`${b}²`, b * b], [`√${b * b}`, b],
    [`2^${n + 2}`, 2 ** (n + 2)], [`(${-a}) · (${x})`, -a * x || 0], [`f(x) = ${a}x²,  f′(${n}) = ?`, 2 * a * n], [`log₂ ${2 ** (n + 1)}`, n + 1],
    [`x² = ${b * b},  x > 0,  x = ?`, b], [`f(x) = x³ ${sign(-a)}x,  f(${n}) = ?`, n ** 3 - a * n],
  ];
  [prompt, answer] = pick(r, choices);
  return { task: 'solve', prompt: minus(prompt), kind: 'choice', options: near(r, answer, 5).map(minus), answer: minus(String(answer)) };
}

function words(level: Level, language: Lang, r: Random): Question {
  if (level === 'ober') {
    const [prompt, answer, ...wrong] = pick(r, language === 'de' ? DEUTSCH : ENGLISH);
    return { task: 'fill', prompt, kind: 'choice', options: shuffle(r, [answer, ...wrong]), answer };
  }
  if (level === 'kiga') {
    const [picture, , german, english] = pick(r, WORDS);
    const word = language === 'de' ? german : english;
    return { task: 'findPicture', prompt: word, say: { text: word, lang: language }, kind: 'choice', options: others(r, picture, WORDS.map((w) => w[0])), answer: picture };
  }
  if (r() < 0.4) {
    const [picture, , german, english] = pick(r, spellable(language));
    const answer = (language === 'de' ? german : english).toLocaleUpperCase('de');
    let options = shuffle(r, [...answer]);
    if (options.join('') === answer) options = options.reverse();
    return { task: language === 'de' ? 'spellDe' : 'spellEn', prompt: picture, say: { text: answer.toLowerCase(), lang: language }, kind: 'spell', options, answer };
  }
  const [picture, article, german, english] = pick(r, WORDS);
  if (language === 'de') return { task: 'article', prompt: `${picture} ___ ${german}`, kind: 'choice', options: ['der', 'die', 'das'], answer: article };
  return { task: 'translateEn', prompt: `${picture} ${german}`, kind: 'choice', options: others(r, english, WORDS.map((w) => w[3])), answer: english };
}

/** An endless series of questions that never asks the same thing twice in a row */
export function* questions(level: Level, subject: Subject, seed: number): Generator<Question, never> {
  const r = seeded(seed);
  const recent: string[] = [];
  for (;;) {
    const question = subject === 'math' ? math(level, r) : words(level, subject === 'deutsch' ? 'de' : 'en', r);
    const key = question.prompt + question.answer;
    if (recent.includes(key)) continue;
    recent.push(key);
    if (recent.length > 6) recent.shift();
    yield question;
  }
}
export const ITEMS = { DEUTSCH, ENGLISH, WORDS };

/** Points for an answer. A streak is worth up to five extra points. */
export const pointsFor = (streak: number) => 10 + Math.min(streak, 5);
