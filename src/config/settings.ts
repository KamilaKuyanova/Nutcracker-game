export interface Settings {
  sensitivity: number;
  quality: 'auto' | 'high' | 'low';
  music: number;
  sfx: number;
  difficulty: 'easy' | 'normal' | 'hard';
  lang: 'ru' | 'kk' | 'en';
}

const KEY = 'nutcracker.settings';

export const settings: Settings = { sensitivity: 1, quality: 'auto', music: 0.8, sfx: 0.9, difficulty: 'normal', lang: browserLang(), ...read() };

function browserLang(): Settings['lang'] {
  const l = navigator.language.slice(0, 2);
  return l === 'kk' ? 'kk' : l === 'en' ? 'en' : 'ru';
}

function read(): Partial<Settings> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
  } catch {
    return {};
  }
}

export function saveSettings(): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
