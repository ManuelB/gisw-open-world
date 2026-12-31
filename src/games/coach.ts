import { el } from '../dom';
import { lang, t } from '../i18n';
import { drawing } from './pictogram';
import type { Exercise } from './stations';

type Both<T> = readonly [de: T, en: T];
const pick = <T>([de, en]: Both<T>): T => (lang === 'de' ? de : en);

/** What a coach would say, German and English: how it goes, what often goes wrong, and what sign and video show for those who cannot see them */
export const COACH: Record<Exercise, { steps: Both<readonly string[]>; mistakes: Both<string>; sign: Both<string>; video: Both<string> }> = {
  squat: {
    steps: [
      ['Stell dich gerade hin, die Füße so breit wie deine Schultern.', 'Schieb den Po nach hinten, als ob du dich auf einen Stuhl setzt. Streck die Arme nach vorn.', 'Geh so tief, bis dein Po fast auf Höhe der Knie ist.', 'Drück dich hoch, bis du wieder ganz gerade stehst.'],
      ['Stand up straight with your feet as wide as your shoulders.', 'Push your bottom back as if you were sitting down on a chair. Stretch your arms forward.', 'Go down until your bottom is almost as low as your knees.', 'Push yourself up until you stand straight again.'],
    ],
    mistakes: ['Die Fersen heben ab, der Rücken wird rund oder die Knie kippen nach innen.', 'Heels come off the floor, the back gets round or the knees tip inwards.'],
    sign: ['Piktogramm Kniebeugen: Links steht eine Person gerade. Rechts sitzt sie wie auf einem unsichtbaren Stuhl, der Po ist fast auf Höhe der Knie, die Arme zeigen nach vorn. Danach geht es zurück in den Stand.', 'Pictogram squats: on the left a person stands up straight. On the right they sit as if on an invisible chair, the bottom almost as low as the knees, arms pointing forward. Then back to standing.'],
    video: ['Video ohne Ton: Ein Kind macht langsam zwei Kniebeugen, von der Seite gesehen.', 'Video without sound: a child slowly does two squats, seen from the side.'],
  },
  jack: {
    steps: [
      ['Stell dich gerade hin, Füße zusammen, Arme unten.', 'Spring und lande mit den Füßen weit auseinander.', 'Schwing dabei beide Arme zur Seite und hoch, bis die Hände über dem Kopf sind.', 'Spring zurück: Füße zusammen, Arme unten.'],
      ['Stand up straight, feet together, arms down.', 'Jump and land with your feet wide apart.', 'At the same time swing both arms out and up until your hands are above your head.', 'Jump back: feet together, arms down.'],
    ],
    mistakes: ['Die Arme gehen nur halb hoch, die Füße kaum auseinander oder du landest mit steifen Knien.', 'Arms only go halfway up, feet hardly move apart or you land with stiff knees.'],
    sign: ['Piktogramm Hampelmann: Links steht eine Person gerade, Füße zusammen, Arme unten. Rechts sind die Beine weit auseinander und die Hände über dem Kopf. Danach geht es zurück.', 'Pictogram jumping jacks: on the left a person stands up straight, feet together, arms down. On the right the legs are wide apart and the hands above the head. Then back again.'],
    video: ['Video ohne Ton: Ein Kind macht vier Hampelmänner, von vorn gesehen.', 'Video without sound: a child does four jumping jacks, seen from the front.'],
  },
  knee: {
    steps: [
      ['Stell dich gerade hin, das Gesicht zur Kamera.', 'Zieh ein Knie hoch, bis es auf Höhe der Hüfte ist.', 'Stell den Fuß wieder ab und zieh das andere Knie hoch.', 'Schwing die Arme mit: rechtes Knie, linker Arm.'],
      ['Stand up straight and face the camera.', 'Lift one knee until it is as high as your hip.', 'Put the foot down again and lift the other knee.', 'Swing your arms along: right knee, left arm.'],
    ],
    mistakes: ['Die Knie bleiben zu tief, oder der Oberkörper kippt nach hinten.', 'Knees stay too low, or the upper body leans back.'],
    sign: ['Piktogramm Knieheben: Links steht eine Person gerade. Dann hebt sie ein Knie bis auf Höhe der Hüfte, danach das andere.', 'Pictogram high knees: on the left a person stands up straight. Then they lift one knee as high as the hip, then the other one.'],
    video: ['Video ohne Ton: Ein Kind hebt abwechselnd die Knie bis zur Hüfte, schräg von der Seite gesehen.', 'Video without sound: a child lifts the knees to the hips one after the other, seen at an angle from the side.'],
  },
  arms: {
    steps: [
      ['Stell dich gerade hin, die Arme hängen neben dem Körper.', 'Heb beide Arme in einem großen Bogen zur Seite und nach oben.', 'Mach dich lang, bis die Hände über dem Kopf sind.', 'Nimm die Arme langsam wieder ganz herunter.'],
      ['Stand up straight, arms hanging next to your body.', 'Lift both arms in a big arc, out to the sides and up.', 'Stretch tall until your hands are above your head.', 'Slowly take your arms all the way down again.'],
    ],
    mistakes: ['Die Arme gehen nur halb hoch, kommen nicht ganz herunter oder der Rücken wird hohl.', 'Arms only go halfway up, do not come all the way down or the back arches.'],
    sign: ['Piktogramm Arme hoch: Links steht eine Person mit hängenden Armen. Rechts sind beide Arme gestreckt und die Hände über dem Kopf. Danach gehen die Arme wieder herunter.', 'Pictogram arm raises: on the left a person stands with arms hanging down. On the right both arms are stretched and the hands above the head. Then the arms go down again.'],
    video: ['Video ohne Ton: Ein Kind hebt zweimal langsam die Arme über den Kopf, von vorn gesehen.', 'Video without sound: a child slowly lifts the arms above the head twice, seen from the front.'],
  },
};

/** Made by film/exercises.mjs */
export const clip = (exercise: Exercise) => ({ video: `${import.meta.env.BASE_URL}video/exercise-${exercise}.mp4`, still: `${import.meta.env.BASE_URL}video/exercise-${exercise}.jpg` });
/** Some people get dizzy from things that move by themselves. For them nothing starts without being asked. */
export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const sign = (exercise: Exercise): SVGSVGElement => drawing(exercise, pick(COACH[exercise].sign));

/** The film in a loop, with a button to stop it. Give `stop` to whoever takes it off the screen. */
export function film(exercise: Exercise): { node: HTMLElement; stop: () => void } {
  const { video: src, still } = clip(exercise);
  const video = el('video', { muted: true, loop: true, playsInline: true, preload: 'none', poster: still, src, 'aria-label': pick(COACH[exercise].video) });
  const button = el('button', { onclick: () => { if (video.paused) void video.play().catch(() => {}); else video.pause(); } });
  const draw = () => { button.setAttribute('aria-label', t(video.paused ? 'playVideo' : 'stopVideo')); node.classList.toggle('still', video.paused); };
  const node = el('div', { class: 'clip' }, video, button);
  for (const event of ['play', 'pause']) video.addEventListener(event, draw);
  draw();
  // Phones that save power refuse to start by themselves. Then the button is there.
  if (!calm()) void video.play().catch(() => {});
  return { node, stop: () => { video.pause(); video.removeAttribute('src'); video.load(); } };
}
export function steps(exercise: Exercise): HTMLElement[] {
  const { steps: list, mistakes } = COACH[exercise];
  return [el('ol', { class: 'steps' }, ...pick(list).map((step) => el('li', {}, step))), el('p', { class: 'mistakes' }, el('strong', {}, `${t('mistakes')} `), pick(mistakes))];
}
