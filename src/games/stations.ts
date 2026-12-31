import type { Key } from '../i18n';

export type Level = 'kiga' | 'grund' | 'ober' | 'gym';
export type Subject = 'math' | 'deutsch' | 'english';
export type Exercise = 'squat' | 'jack' | 'knee' | 'arms';
export interface Station {
  id: string;
  level: Level;
  title: Key;
  icon: string;
  subject?: Subject;
  exercise?: Exercise;
  /** Length of a round in seconds */
  seconds: number;
  /** Points every member of a team has to contribute */
  goal: number;
}

export const QUIZ_SECONDS = 60;
export const SPORT_SECONDS = 45;
const SUBJECTS: [Subject, string][] = [['math', '➗'], ['deutsch', '🇩🇪'], ['english', '🇺🇸']];
const EXERCISES: [Exercise, string, number][] = [['squat', '🏋️', 150], ['jack', '⭐', 250], ['knee', '🏃', 350], ['arms', '🙌', 250]];

export const STATIONS: Station[] = [
  ...(['kiga', 'grund', 'ober'] as const).flatMap((level) => SUBJECTS.map(([subject, icon]): Station => (
    { id: `${level}-${subject}`, level, subject, icon, title: `sub_${subject}`, seconds: QUIZ_SECONDS, goal: 120 }))),
  ...EXERCISES.map(([exercise, icon, goal]): Station => (
    { id: `gym-${exercise}`, level: 'gym', exercise, icon, title: `ex_${exercise}`, seconds: SPORT_SECONDS, goal })),
];
export const stationById = new Map(STATIONS.map((s) => [s.id, s]));

/** Results outside of these limits are not published and not shown. */
export const BOARDS = Object.fromEntries(STATIONS.map((s) => [s.id, { maxPoints: s.exercise ? 1500 : 1200, minSeconds: s.seconds - 2 }]));
