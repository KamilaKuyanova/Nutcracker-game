import { DIFFICULTY } from '../config/balance';
import { settings } from '../config/settings';

const POINTS = { mouse: 100, key: 500, captain: 1000, king: 3000, secret: 250 };
const FAST = 600;
const SLOW = 2400;
const TIME_BONUS = 3000;

const KEY = 'nutcracker.records';
const KEEP = 10;

export interface Result {
  score: number;
  time: number;
  kills: number;
  keys: number;
  captain: boolean;
  secrets: number;
  difficulty: keyof typeof DIFFICULTY;
  date: number;
  place: number;
}

export function score(run: { time: number; kills: number; keys: number; captain: boolean; secrets: number }): Result {
  const bonus = Math.round(TIME_BONUS * Math.min(1, Math.max(0, (SLOW - run.time) / (SLOW - FAST))));
  const base = run.kills * POINTS.mouse + run.keys * POINTS.key + (run.captain ? POINTS.captain : 0) + run.secrets * POINTS.secret + POINTS.king + bonus;
  const result: Result = { ...run, score: Math.round(base * DIFFICULTY[settings.difficulty].score), difficulty: settings.difficulty, date: Date.now(), place: -1 };
  const list = [...records(), result].sort((a, b) => b.score - a.score).slice(0, KEEP);
  result.place = list.indexOf(result);
  localStorage.setItem(KEY, JSON.stringify(list.map(({ place: _, ...r }) => r)));
  return result;
}

export function records(): Result[] {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as Result[]).map((r) => ({ ...r, place: -1 }));
  } catch {
    return [];
  }
}
