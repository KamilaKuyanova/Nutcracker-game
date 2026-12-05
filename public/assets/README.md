# Ассеты игры «Щелкунчик и Мышиный король: Снежная ночь»

Положите файл в нужную папку с нужным именем — игра подхватит его сама (в режиме `npm run dev` страница перезагрузится).
Если файла нет, на его месте остаётся временная процедурная модель.

Формат — **GLB** (текстуры внутри файла). FBX / OBJ / BLEND тоже можно класть: игра предупредит в консоли,
что их нужно сконвертировать, оригиналы не трогаем — GLB-копия создаётся рядом.

## Персонажи

| Файл | Кто | Рост в игре |
|---|---|---|
| `characters/nutcracker.glb` | Щелкунчик (игрок) | 1,8 м |
| — (процедурная, `src/characters/BallerinaMarie.ts`) | Мари-балерина | 2,4 м |
| `bosses/mouse-king.glb` | Мышиный король | 2,6 м |
| `enemies/mouse-soldier.glb` | Мышь-солдат (крыса на четырёх лапах) | 0,85 м в холке |

Требования: скелет (rig), T- или A-поза, взгляд вдоль +Z. Масштаб не важен — модель подгоняется под рост.

**Анимации** — отдельными GLB в папке персонажа, **имя файла = анимация**:

```
animations/nutcracker/idle.glb  walk.glb  run.glb  jump.glb  attack.glb  special.glb  hit.glb  death.glb
animations/mouse-soldier/…   animations/mouse-king/…   animations/marie/…
```

Анимации, встроенные в сам GLB персонажа, тоже подхватываются (ищутся по словам idle / walk / run / jump / attack / hit / death в имени клипа).

## Окружение — Рождественский лес (`environment/forest/`)

Несколько вариантов одной модели: `pine-1.glb`, `pine-2.glb`, `pine-3.glb`… — расставятся вперемешку.

| Имя | Что | Подгоняется под |
|---|---|---|
| `pine` | Ель (рощи, 110–170 штук, InstancedMesh) | натуральный размер (× 0,8–1,25) |
| `pine-far` | Упрощённая ель для дальнего леса, без теней | натуральный размер |
| `bare-tree` | Голое дерево | натуральный размер |
| `rock` | Камень | размер 2 м (× 1,4–2,6) |
| `snowdrift` | Сугроб | размер 3 м |
| `lantern` | Фонарь | высоту 3,4 м |
| `bridge` | Пешеходный мост через ручей | натуральный размер (сам развернётся поперёк ручья; по нему можно пройти) |
| `log-bridge` | Мост-бревно | натуральный размер |
| `cliff` | Скалы у водопада (порядок файлов важен) | натуральный размер |
| `hill` / `snowbank` | Снежные холмы / сугробы вдоль ручья | натуральный размер |
| `pond` / `waterfall` / `cave` | Замёрзший пруд, водопад, вход в пещеру | натуральный размер |
| `log` / `bush` / `camp` / `fence` | Брёвна, кусты, лагерь, забор | натуральный размер |
| `christmas-tree` | Большая наряженная ёлка | высоту 11 м |

Если не указано иное, модель не масштабируется: она центрируется и ставится основанием на землю.

### Подключённый пак: Cenji — Low Poly Winter Nature Pack

`environment/winter-pack/` — модели пака под авторскими именами (`TREE_01_PineLargeSnowy.glb`…), лицензия в `winter-pack/LICENSE.txt`.
Источник: https://cenjiyt.itch.io/low-poly-winter-nature-pack-100-free-assets. Какие файлы куда идут — `files` в `src/config/assets.ts`.
Если в слоте указан файл пака, он важнее файла `pine.glb` / `rock.glb` в `forest/`.

### Модели со Sketchfab (CC-BY 4.0 — автора нужно указать)

Оригиналы лежат в `_source-assets/sketchfab/` (в git не попадают). В `public/` — копии со сжатыми текстурами
(до 1024 px, JPEG там, где нет прозрачности); геометрия не менялась.

| Файл | Что | Автор, источник |
|---|---|---|
| `environment/forest/christmas_tree_low_poly_2021.glb` | Большая наряженная ёлка на поляне (слот `christmasTree`) | «Christmas Tree Low Poly 2021» — Thunder_Owl (@Thunder_Owl), https://sketchfab.com/3d-models/christmas-tree-low-poly-2021-ee1024bde6dd4162ba4407bd890e5838 |
| `environment/marie-room/lowp_-_christmas_-_cc0_asset_pack.glb` | Комната Мари — стартовая локация (осмотр модели — `docs/room-preview.html`). Вывеска `Panel` и подставка с QR-кодом `Plane…` в игре скрываются | «LOWP — Christmas — CC0 Asset Pack» — Polygonal Mind (@polygonalmind), https://sketchfab.com/3d-models/lowp-christmas-cc0-asset-pack-debacc83c8ee421ebd222969a74aca63. В названии «CC0», но на странице указана CC-BY — указываем автора |
| `environment/forest/winter_fortress.glb` | Крепость Мышиного короля в конце лесной долины. Диорама: снежный диск-основание в игре убирается, мелкие ёлочки на проходе между холмами тоже; текстур нет, копия без изменений | «Winter Fortress» — Joshua Eiten (@joshuu), https://sketchfab.com/3d-models/winter-fortress-1439316e697f4bc8a1f193646e89b534 |
| `environment/castle/castle_hallway_02.glb` | Коридор замка (акт III): от ворот крепости к тронному залу. Текстуры ужаты до 512 px | «Castle Hallway 02» — jimbogies, https://sketchfab.com/3d-models/castle-hallway-02-d6ab317e4bc94c078782efcbc85cc7be |
| `enemies/mouse-soldier.glb` | **Не используется** — мыши-солдаты теперь свои, процедурные (`src/characters/MouseSoldier.ts`). Крыса: стойка, шаг, бег, атака (клип `shoot`) | «Rat (SYNM)» — MakeCrow (@PixelDynamix), https://sketchfab.com/3d-models/rat-synm-6101daf2dc864237a5943f2b141359a4. В описании сказано, что модель из игры «Slash Your Nightmares» |
| `environment/castle/throne_room.glb` | Тронный зал Мышиного короля (акт III). Текстуры ужаты до 512 px | «Throne Room» — Uğur Yakışık, https://sketchfab.com/3d-models/throne-room-247c37e6a9694ae891398911876f0c14 |
| `characters/marie.glb` | **Сейчас не в игре** (файла нет в public, Мари — процедурная балерина). Была: Мари — стоит в своей комнате, с ней можно поговорить; её же снимок — портрет в диалогах. Модель в T-позе, руки опускает код. Текстуры до 1024 px | «Toon Girl Character» — silentsheri, https://sketchfab.com/3d-models/toon-girl-character-972a7385a44f40179868adcad7055165 |
| `props/key-ice.glb` | Ледяной ключ (на льдине в полынье). Текстура до 512 px | «Frost Ice Magic Glow Key» — MisterM4n, https://sketchfab.com/3d-models/frost-ice-magic-glow-key-ed4d06dfd9244481aa5eb935b95b439f |
| `props/key-ornate.glb` | Ключ террикона (в мышином тайнике) | «Ornate Key - Daily 2» — claudia miranda (@ghostmeat), https://sketchfab.com/3d-models/ornate-key-daily-2-1ba01be52a3a4b8fae098afd661739e5 |
| `props/key-christmas.glb` | Ключ фонарщика (у большого фонаря). Текстуры до 512 px | «Christmas Key-leo» — LEO (@1hexagon), https://sketchfab.com/3d-models/christmas-key-leo-3e59952100ff4429812c4544e24cff9d |

### Модель с itch.io (своя лицензия, не CC)

| Файл | Что | Автор, источник |
|---|---|---|
| `environment/forest/refuge_hut_complete.glb` | Дом Мари в лесу: из его двери герой выходит в лес, у двери — вход обратно в комнату (слот `hut`) | «PSX Mountains & Alpine — Free Sampler» — Lowbit Lab, https://lowbitlab.itch.io/free-psx-mountains-alpine-sampler. Можно в коммерческих и некоммерческих играх, указывать автора не обязательно; **нельзя раздавать сами файлы моделей** (в т. ч. в открытом репозитории). Это не CC0/CC-BY, как требует ТЗ. Оригинал архива — `_source-assets/itch/psx-mountains-alpine/` |

## Интерфейс (`fonts/`, `ui/`)

| Файл | Что | Автор, лицензия |
|---|---|---|
| `fonts/kurale-*.woff2` | Сейчас не используется: вся игра на Oranienbaum | Kurale — Eduardo Tunni, SIL Open Font License 1.1 (Google Fonts) |
| `ui/hearts.svg` | Иконка здоровья | «Hearts» — Skoll, game-icons.net, CC BY 3.0 |
| `ui/snowflake-2.svg` | Иконка снега | «Snowflake 2» — Lorc, game-icons.net, CC BY 3.0 |
| `ui/crown.svg` | Корона на полосе здоровья Мышиного короля | «Crown» — Lorc, game-icons.net, CC BY 3.0 |
| `ui/frame.svg`, `ui/flourish-divider.svg` | Орнаментальная рамка и разделитель | нарисованы для игры |
| `fonts/oranienbaum-*.woff2` | Кнопки, заголовки окон, заглавная буква пролога | Oranienbaum — Oleg Pospelov, Jovanny Lemonad, SIL Open Font License 1.1 (Google Fonts) |
| `ui/menu-background.webp`, `ui/button-frame.webp` | Фон главного меню (сцена, снежный шар, название) и рамка кнопок | сгенерированы автором проекта в Nano Banana; у рамки убрана нарисованная «шахматка» и удлинены прямые участки. Исходники — `_source-assets/menu/` |
| `ui/panel-frame.webp`, `ui/panel-crest.webp` | Рамка окон паузы и меню и вензель над ней | сгенерированы автором проекта в Nano Banana; зелёный фон и пергамент внутри убраны, вензель отделён, чтобы рамка тянулась без искажений. Исходник — `_source-assets/menu/panel-green.jpg` |
| `ui/dialogue-frame.webp` | Диалоговое окно: лента для имени, стрелка «дальше» | сгенерировано автором проекта в Nano Banana; зелёный фон убран. Исходник — `_source-assets/menu/dialogue-frame-2.jpg` |
| `ui/story-frame.webp` | Рамка рассказа в прологе | сгенерировано автором проекта в Nano Banana; зелёный фон убран. Исходник — `_source-assets/menu/story-frame.jpg` |
| `ui/bar-frame.webp` | Рамка шкал здоровья и снега | сгенерировано автором проекта в Nano Banana; зелёный фон убран. Исходник — `_source-assets/menu/bars.jpg` |
| `ui/loading-bar.webp` | Рамка шкалы загрузки | сгенерировано автором проекта в Nano Banana; зелёно-белый фон убран. Исходник — `_source-assets/menu/loading-bar.jpg` |
| `ui/cursor.svg` | Курсор-волшебная палочка в меню | нарисован для игры |

## Звук (`audio/`)

Подобраны автором проекта; оригиналы — в папке «Музыка для игры», в игре — копии под латинскими именами
(кириллица и пробелы в путях ломаются на некоторых хостингах). Музыка пережата в AAC 128 кбит/с (m4a), чтобы сборка уложилась в 100 МБ; несжатые mp3 — в `assets-src/music`. Источник и лицензию каждого трека нужно дописать сюда.

| Файл | Оригинал | Где звучит |
|---|---|---|
| `music/menu.m4a` | «Музыка для главного меню для заставки» | главное меню и загрузка |
| `music/victory.m4a` | «Звук после победы Щелкунчика над мышиным королём» | концовка и экран победы |
| `music/home.m4a` | «Домашний трек» | комната Мари |
| `music/alarm.m4a` | «Тревожная песня» | пролог |
| `music/forest.m4a` | «В лесу песня на фоне» | зимний лес |
| `music/castle.m4a` | «песня в замке» | коридор и тронный зал |
| `sfx/steps-wood.mp3` | «По полу ходит в доме щелкунчик» | шаги в доме |
| `sfx/steps-snow.mp3` | «Ходьба по снегу» | шаги в лесу |
| `sfx/steps-stone.mp3` | «Шаги в замке с эхо» | шаги в замке |
| `sfx/swing.mp3` | «Взмах палкой щелкунчика» | удар саблей и морозный взмах |
| `sfx/snow-dig.mp3` | «Звук берет снег щелкунчик» | пока копаешь сугроб |
| `sfx/door.mp3` | «Звук двери открытия двери…» | дверь между домом и лесом |
| `sfx/castle-gate.mp3` | «Звук входа в замок» | ворота крепости и тронного зала |
| `sfx/click.mp3` | «Звук нажатия кнопок в меню и тд» | кнопки |
| `sfx/squeak.mp3` | «Писк крысы» | мыши в прологе, упавшее чучело, крысы |
| `sfx/key.mp3` | «Ключи подбирает щелкун» | подбор ключа |
| `sfx/hurt.mp3` | «Звук нанесения ударов по щелкунчику» | Щелкунчика ударили |

Не из папки автора — «Impact Sounds», Kenney (kenney.nl), CC0; архив — `_source-assets/kenney/`:

| Файл | Оригинал | Где звучит |
|---|---|---|
| `sfx/hit.ogg` | impactPunch_medium_000 | сабля попала по врагу |
| `sfx/fall.ogg` | impactWood_heavy_002 | Щелкунчик повержен |

## Скоро (уровни ещё не подключены)

| Папка | Что класть |
|---|---|
| `environment/marie-room/` | Комната Мари: основа уже есть (см. выше); не хватает `wardrobe`, `chest`, `bookshelf`, `window` |
| `environment/castle/` | Замок: `wall`, `floor`, `column`, `gate`, `throne`, `brazier` |
| `props/` | `chest`, `star`, `baursak`, `irbis`, `dombra`, `coal-sack` |
| `textures/` | Отдельные текстуры |

`concept-art/` — 2D-концепты (референсы стиля, не модели). `winter-forest.webp` — фон главного меню.

## Лицензии

Только свои ассеты или CC0 / CC-BY. Источник каждого файла записывается в README проекта (требование ТЗ хакатона).
