import './styles/main.css';
import './styles/ornate-button.css';
import './styles/menu.css';
import { saveSettings, settings } from './config/settings';
import { DIFFICULTY } from './config/balance';
import { Game } from './core/Game';
import { SECRETS } from './levels/secrets';
import { locale, setLang, t, translatePage, type Lang } from './i18n';
import { records, type Result } from './core/score';
import { Dialogue } from './ui/Dialogue';
import { renderPortraits } from './ui/portraits';
import { Prologue } from './ui/Prologue';
import { sparkleTrail } from './ui/sparkles';
import { isTouch, touchControls } from './ui/TouchControls';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>('game-canvas');
const screens = {
  loading: $('loading'),
  menu: $('menu'),
  hud: $('hud'),
  pause: $('pause'),
  defeat: $('defeat'),
  victory: $('victory'),
  ending: $('ending'),
  intro: $('intro'),
};
const show = (el: HTMLElement, on: boolean) => el.classList.toggle('hidden', !on);


const prologue = new Prologue(screens.intro, (i) => game.setShot(i));
const dialogue = new Dialogue($('talk'));
let lastHp = Infinity;
const flash = (el: HTMLElement, cls: string) => {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
};

const game = new Game(canvas, {
  onStateChange: (s) => {
    show(screens.loading, s === 'loading');
    show(screens.menu, s === 'menu');
    show(screens.hud, s === 'playing' || s === 'paused');
    show(screens.pause, s === 'paused');
    show(screens.defeat, s === 'defeat');
    show(screens.victory, s === 'victory');
    if (s !== 'victory') show(screens.ending, false);
    show(screens.intro, s === 'intro');
    if (s === 'paused') $('pause-goal').textContent = $('hud-goal-text').textContent;
    if (s === 'intro') prologue.start(game.cutscene, () => game.play());
  },
  onStats: (hp, maxHp, snow) => {
    if (hp < lastHp) flash($('hud-hurt'), 'is-on');
    lastHp = hp;
    $('bar-hp').style.width = `${(hp / maxHp) * 100}%`;
    $('bar-hp-text').textContent = `${hp}`;
    $('bar-snow').style.width = `${snow}%`;
    $('bar-snow-text').textContent = `${snow}`;
  },
  onPrompt: (text) => {
    $('hud-prompt').textContent = text ? t(text) : '';
  },
  onLesson: (lines) => {
    const letter = $('hud-letter');
    letter.classList.toggle('is-on', !!lines);
    if (!lines) return;
    $('hud-lesson').replaceChildren(
      ...lines.map(([key, action]) => {
        const li = document.createElement('li');
        if (key) li.append(Object.assign(document.createElement('b'), { textContent: t(key) }), ' ');
        li.append(t(action));
        return li;
      }),
    );
    flash(letter, 'is-new');
  },
  onGoal: (text, hint) => {
    const panel = $('hud-goal');
    show(panel, text !== null);
    $('hud-goal-text').textContent = text ? t(text) : '';
    $('hud-goal-hint').textContent = hint ? t(hint) : '';
    flash(panel, 'is-new');
  },
  onBoss: (health) => {
    show($('boss'), health !== null);
    $('boss-fill').style.width = `${(health ?? 0) * 100}%`;
  },
  onVictory: (result) => showResult(result),
  onSay: (line, waiting) => dialogue.show(line, waiting),
  finishLine: () => dialogue.finish(),
  onFps: (fps) => {
    $('hud-fps').textContent = import.meta.env.DEV ? `${fps} FPS` : '';
  },
});

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

function showResult(r: Result): void {
  const rows: [string, string][] = [
    ['Время', clock(r.time)],
    ['Повержено мышей', String(r.kills)],
    ['Ключи', `${r.keys} / 1`],
    ['Капитан стражи', r.captain ? t('повержен') : '—'],
    ['Секреты', `${r.secrets ?? 0} / ${SECRETS.length}`],
    ['Сложность', t(DIFFICULTY[r.difficulty].name)],
  ];
  $('result').replaceChildren(
    ...rows.flatMap(([k, v]) => [Object.assign(document.createElement('dt'), { textContent: t(k) }), Object.assign(document.createElement('dd'), { textContent: v })]),
    Object.assign(document.createElement('dt'), { className: 'result__total', textContent: t('Очки') }),
    Object.assign(document.createElement('dd'), { className: 'result__total', textContent: r.score.toLocaleString(locale()) }),
  );
  $('records').replaceChildren(
    ...records().map((rec, i) => {
      const li = document.createElement('li');
      li.classList.toggle('is-new', i === r.place);
      li.append(`${i + 1}. ${rec.score.toLocaleString(locale())}`, Object.assign(document.createElement('span'), { textContent: `${clock(rec.time)} · ${t(DIFFICULTY[rec.difficulty].name)}` }));
      return li;
    }),
  );
}

game.loader.manager.onProgress = (_url, loaded, total) => {
  $('loading-fill').style.width = `${Math.round((loaded / Math.max(total, 1)) * 100)}%`;
};

$('btn-play').addEventListener('click', () => {
  // На телефоне без полного экрана панели браузера съедают треть и так невысокого экрана
  if (isTouch()) {
    document.documentElement
      .requestFullscreen?.({ navigationUI: 'hide' })
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => {});
  }
  game.play();
});

for (const btn of document.querySelectorAll<HTMLElement>('[data-sheet]')) {
  btn.addEventListener('click', () => show($(btn.dataset.sheet!), true));
}
for (const btn of document.querySelectorAll<HTMLElement>('[data-close]')) {
  btn.addEventListener('click', () => show(btn.closest<HTMLElement>('.menu__sheet')!, false));
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') document.querySelectorAll<HTMLElement>('.menu__sheet').forEach((s) => show(s, false));
  if (e.code === 'Tab' && game.state === 'playing') {
    e.preventDefault();
    flash($('hud-goal'), 'is-new');
    flash($('hud-letter'), 'is-new');
  }
});

translatePage();
const language = $<HTMLSelectElement>('set-lang');
const langButtons = document.querySelectorAll<HTMLButtonElement>('[data-lang]');
const pickLang = (lang: Lang) => {
  setLang(lang);
  language.value = lang;
  langButtons.forEach((b) => b.classList.toggle('is-on', b.dataset.lang === lang));
};
pickLang(settings.lang);
language.addEventListener('change', () => pickLang(language.value as Lang));
langButtons.forEach((b) => b.addEventListener('click', () => pickLang(b.dataset.lang as Lang)));

const difficulty = $<HTMLSelectElement>('set-difficulty');
difficulty.value = settings.difficulty;
difficulty.addEventListener('change', () => {
  settings.difficulty = difficulty.value as typeof settings.difficulty;
  saveSettings();
});

const sensitivity = $<HTMLInputElement>('set-sensitivity');
const quality = $<HTMLSelectElement>('set-quality');
sensitivity.value = String(settings.sensitivity);
quality.value = settings.quality;
sensitivity.addEventListener('input', () => {
  settings.sensitivity = Number(sensitivity.value);
  saveSettings();
});
quality.addEventListener('change', () => {
  settings.quality = quality.value as typeof settings.quality;
  saveSettings();
});
for (const key of ['music', 'sfx'] as const) {
  const slider = $<HTMLInputElement>(`set-${key}`);
  slider.value = String(settings[key]);
  slider.addEventListener('input', () => {
    settings[key] = Number(slider.value);
    saveSettings();
  });
}
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('button:not(.touch__btn)')) game.sound.play('click');
});
sparkleTrail(screens.menu);
if (isTouch()) touchControls(screens.hud, game.input, () => game.pause());
$('btn-resume').addEventListener('click', () => game.play());
$('btn-menu').addEventListener('click', () => game.toMenu());
$('btn-retry').addEventListener('click', () => game.retry());
$('btn-again').addEventListener('click', () => location.reload());
$('btn-ending').addEventListener('click', () => {
  show(screens.victory, false);
  show(screens.ending, true);
});
canvas.addEventListener('click', () => {
  if (game.state === 'playing') game.input.requestLock();
});

game
  .init()
  .then(async () => {
    dialogue.portraits = await renderPortraits(game.loader);
  })
  .catch((err: unknown) => {
    console.error(err);
    $('loading-text').textContent = t('Не удалось запустить игру. Обновите страницу.');
  });

if (import.meta.env.DEV) {
  (window as unknown as { game: Game }).game = game;
}
