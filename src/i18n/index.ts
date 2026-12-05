import { saveSettings, settings } from '../config/settings';
import { en } from './en';
import { kk } from './kk';

export type Lang = 'ru' | 'kk' | 'en';

const DICT: Record<Lang, Record<string, string>> = { ru: {}, kk, en };
const LOCALE: Record<Lang, string> = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-US' };

export function t(text: string, vars?: Record<string, string | number>): string {
  let s = DICT[settings.lang][text] ?? text;
  if (vars) for (const k in vars) s = s.replace(`{${k}}`, String(vars[k]));
  return s;
}

export const locale = (): string => LOCALE[settings.lang];

const original = new WeakMap<Node, string>();

export function translatePage(): void {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const ru = original.get(n) ?? n.textContent ?? '';
    const key = ru.trim();
    if (!(key in en)) continue;
    original.set(n, ru);
    n.textContent = ru.replace(key, t(key));
  }
  for (const el of document.querySelectorAll<HTMLElement>('[title]')) {
    el.dataset.title ??= el.title;
    el.title = t(el.dataset.title);
  }
  document.title = t('Щелкунчик и Мышиный король: Снежная ночь');
  document.documentElement.lang = settings.lang;
}

export function setLang(lang: Lang): void {
  settings.lang = lang;
  saveSettings();
  translatePage();
}
