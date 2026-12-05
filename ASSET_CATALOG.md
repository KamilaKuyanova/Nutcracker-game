# ASSET_CATALOG — «Щелкунчик и Мышиный король»

Дата сканирования: 2026-12-04
Папка: `public/assets/` (все вложенные папки)
Репозиторий: https://github.com/KamilaKuyanova/Nutcracker-game (на момент сканирования содержит только `LICENSE`, MIT)

## 1. Сводка

| Показатель | Значение |
|---|---|
| Всего файлов в `public/assets/` | 5 (4 изображения + README) |
| 3D-моделей (GLB/GLTF/FBX/OBJ) | **0** |
| Моделей со скелетом (rig) | **0** |
| Анимаций | **0** |
| Текстур / материалов | 0 |
| Звуков и музыки | 0 |
| Готово к подключению в Three.js как 3D | **ничего** |

## 2. Найденные файлы

| Файл | Формат | Размер | Что это | Rig | Анимации | Состояние |
|---|---|---|---|---|---|---|
| `concept-art/nutcracker.webp` | WebP (изображение) | 72 KB | Концепт Щелкунчика: вид сбоку/спереди/сзади, Т-поза, красный мундир, кивер, сабля | — | — | Референс. **Не 3D-модель** |
| `concept-art/marie.webp` | WebP | 75 KB | Концепт Мари: синее бархатное платье, Т-поза, 3 ракурса | — | — | Референс. **Не 3D-модель** |
| `concept-art/mouse-king.webp` | WebP | 109 KB | Концепт Мышиного короля: корона, мантия, скипетр, хвост, 3 ракурса | — | — | Референс. **Не 3D-модель** |
| `concept-art/winter-forest.webp` | WebP | 270 KB | Концепт-арт зимнего леса: ели с гирляндами, замёрзшая река, мост, кристаллы, домики, фонари | — | — | Можно использовать как **фон главного меню** (2D). Ориентир палитры и освещения |
| `README.md` | Markdown | 2 KB | Описание структуры папок | — | — | Служебный |

Пустые папки (подготовлены под ассеты): `characters/`, `enemies/`, `bosses/`, `environment/bedroom/`, `environment/forest/`, `environment/castle/`, `props/`, `textures/`, `animations/`, `audio/music/`, `audio/sfx/`.

## 3. По категориям

| Категория | Что есть | Статус |
|---|---|---|
| Главные персонажи (Щелкунчик, Мари) | только 2D-концепты | ❌ нет 3D-моделей |
| Враги (мыши-солдаты, рыцарь, маг, ассасин, громила, капитан) | ничего | ❌ нет ни концептов, ни моделей |
| Босс (Мышиный король) | 2D-концепт | ❌ нет 3D-модели |
| Окружение: спальня | ничего | ❌ |
| Окружение: зимний лес | 2D-концепт | ❌ нет 3D-моделей (ели, сугробы, мост, фонари, лёд) |
| Окружение: замок | ничего | ❌ |
| Предметы (ключи, сундуки, звезда, меч, снежки) | ничего | ❌ |
| Текстуры и материалы | ничего | ❌ |
| Анимации (Idle, Walk, Run, Jump, Attack, Hit, Death) | ничего | ❌ |
| Звуки и музыка | ничего | ❌ |

## 4. Ресурсы вне проекта (найдены на диске, в проект не добавлены)

| Где | Файлы | Возможная польза |
|---|---|---|
| `Desktop\Unity\` | `Ch46_nonPBR@Running.fbx` (27.7 MB), `Jump.fbx`, `Falling Down.fbx`, `Orc Idle.fbx` | Mixamo-анимации Run / Jump / Fall / Idle. Скелет Mixamo: подходят для ретаргета на любого персонажа, прошедшего авто-риг в Mixamo. Ch46 — сторонний персонаж Mixamo, как Щелкунчик не подходит. Не проверены, в проект не скопированы |
| `D:\blender-5.3.0-beta…\` | Blender 5.3 | Конвертация FBX → GLB, правка масштаба/материалов |

## 5. Чего не хватает для полноценной игры

Обязательно (без этого 3D-игру не собрать):
1. **Щелкунчик** — GLB со скелетом + Idle, Walk, Run, Jump, Attack (2 вида), Hit, Death.
2. **Мышь-солдат** — минимум 1 модель GLB со скелетом + Idle, Walk/Run, Attack, Hit, Death. Остальные типы мышей можно сделать из неё же (масштаб, цвет, броня/оружие как отдельные меши).
3. **Мышиный король** — GLB со скелетом + Idle, Walk, Attack (скипетр), Cast (магия), Summon, Hit, Death.
4. **Окружение** — наборы модулей: спальня (кровать, ёлка, камин, подарки, мебель), лес (ели, сугробы, камни, мост, фонари, лёд), замок (стены, пол, колонны, ворота, трон).
5. **Предметы** — ключ, сундук, рождественская звезда, сабля, снежок/снеговик.
6. **Звук** — 3 музыкальные темы (комната/лес/замок + босс) и ~10 SFX (шаги по снегу, взмах сабли, удар, магия, писк мыши, сбор ключа, победа, поражение).

Желательно: Мари (сюжетные сцены), эффекты (снег, искры, магия — можно сделать частицами в коде, модели не нужны).

### Как получить недостающее

| Что | Способ |
|---|---|
| Щелкунчик, Мари, Мышиный король | Генерация 3D по нашим концептам (Meshy / Tripo / Hunyuan3D → GLB) → авто-риг и анимации в Mixamo → экспорт → Blender → GLB |
| Мыши-враги | Тот же путь из одного концепта мыши-солдата, либо готовая CC0/CC-BY модель |
| Анимации | Mixamo (бесплатно, FBX) → Blender → GLB; часть уже есть в `Desktop\Unity` |
| Окружение и предметы | Готовые CC0-паки (Quaternius, Kenney, Poly Pizza) — **проверить совпадение стиля** со стилизованными персонажами |
| Звук | CC0: Freesound (фильтр CC0), OpenGameArt, Kenney Audio. Источник каждого файла — в README (требование ТЗ) |

## 6. Рекомендуемый порядок подключения

1. **Щелкунчик** (GLB + анимации) — без него нельзя проверить загрузчик, камеру и управление.
2. **Модули зимнего леса** — первая играбельная локация: бой, снег, ключи.
3. **Мышь-солдат** — враги и боевая система.
4. **Предметы**: ключ, сундук, снежок — задания и механика снега.
5. **Мышиный король** — босс.
6. **Спальня** (обучение) и **замок** (финал).
7. **Звук и музыка**.
8. Мари и сюжетные сцены.

Временное решение до появления моделей — **только после согласования**: модели-заглушки на время разработки систем (камера, бой, AI), с заменой на настоящие GLB.

---

## 7. Выбрано к скачиванию (Sketchfab, CC-BY) — 2026-12-04

Критерий: мультяшный гладкий стиль, как на концептах. Реалистичные (фото-текстуры) и угловатые low-poly модели **не берём**.
Скачивать в формате **glTF** → класть архивы в `_source-assets/` (в git не попадает), дальше конвертация и подключение.

| № | Модель | Автор | Лицензия | Куда в игре | Ссылка |
|---|---|---|---|---|---|
| 2 | Stylized Nutcracker | fccooper | CC-BY 4.0 | `characters/nutcracker.glb` (запасной вариант, если генерация не получится; нужен риг) | https://sketchfab.com/3d-models/stylized-nutcracker-bc19e5b8e25b41499b7ae271301acde6 |
| 15 | Winter Medieval Fantasy Tavern | Rixael | CC-BY 4.0 | Домик в лесу | https://sketchfab.com/3d-models/winter-medieval-fantasy-tavern-256412b58c9b4d6a93d6b4c593901654 |
| 18 | Game Ready Free Christmas Gifts | Saritasa | CC-BY 4.0 | Подарки (комната, лес) | https://sketchfab.com/3d-models/game-ready-free-christmas-gifts-ad99e7faf07c45d9b57324b4a0e94c53 |
| 20 | Game Ready Free Christmas Candy Canes | Saritasa | CC-BY 4.0 | Декор комнаты | https://sketchfab.com/3d-models/game-ready-free-christmas-candy-canes-b9582312f4594a13b31aab0e4470e479 |
| 21 | Christmas Stocking | Duznot | CC-BY 4.0 | Носки у камина | https://sketchfab.com/3d-models/christmas-stocking-b42b0ebf61cc436e88f8cfdebc3b463e |
| 25 | Gold Star | Roberto Chiaveri | CC-BY 4.0 | Рождественская звезда (цель игры) | https://sketchfab.com/3d-models/gold-star-af2dff37037f4b49815690b0039f20e0 |
| 28 | Snowman | sheana | CC-BY 4.0 | Снеговик-турель | https://sketchfab.com/3d-models/snowman-40866883e11240cdada7bd1ee1528df7 |

**Не берём** (не совпадает стиль): реалистичные ели, поваленное дерево, бревенчатая хижина, реалистичная ёлка; low-poly ёлки; замок из кубиков; мыши (не антропоморфные).

**Делаем сами в коде** (единый мультяшный стиль): ели, камни, сугробы, мост, фонари, снег на всех поверхностях.

**Генерация по концептам** (hyper3d / Meshy, один сервис для единого стиля): Щелкунчик, Мари, Мышиный король, мыши-солдаты, большая ёлка.

---

## 8. Второй поиск: готовая карта и дополнения (2026-12-04)

Просмотрено 148 + 56 моделей Sketchfab. Визуальная галерея отбора: `docs/asset-picks.html`.
Все отобранные: CC Attribution 4.0. Скачивать в **glTF** в `_source-assets/`.

**Вывод по картам:** большой готовой игровой зимней карты в нашем стиле на Sketchfab нет. «Карты» — это витринные диорамы 30–40 м.
Для компактной арены (tower defense) этого хватает. Лес остаётся нашей раскладкой, готовые модели расставляются по слотам.

| Модель | Автор | Треуг. | Роль в игре | Ссылка |
|---|---|---|---|---|
| Stylized Snowy Diorama, Low Poly Environment | Umar | 56 166 | **Главная карта**: деревня-остров. Башня — точка обороны, дорожки с заборами — пути мышей | https://sketchfab.com/3d-models/stylized-snowy-diorama-low-poly-environment-f5bb8843a04d49018e8d6e220480d79a |
| Wood Cabin | LowPolyBoy | 74 038 | Домик с горящими окнами в лесу | https://sketchfab.com/3d-models/wood-cabin-06fed686863447e5851e1a3250e81c5a |
| Hand-Painted Wooden Nutcracker Drummer | zvitamini | 9 204 | Щелкунчик-барабанщик, союзник (есть анимация) | https://sketchfab.com/3d-models/hand-painted-wooden-nutcracker-drummer-4bd567c1a06b43e5972707ea2e910b1d |
| Cozy Pastel Living Room – Christmas Diorama | HaadiyahUmar | 42 794 | Комната Мари (обучение) | https://sketchfab.com/3d-models/cozy-pastel-living-room-christmas-diorama-4868695bdc2f4ff9a55ff4c9b58a16d2 |
| Christmas Living Room – Miniature Winter Cabin | HaadiyahUmar | 3 670 | Запасной вариант комнаты | https://sketchfab.com/3d-models/christmas-living-room-miniature-winter-cabin-04f1c60fded54f45b788a3427d5d9922 |
| Cozy Christmas Reading Nook Diorama | HaadiyahUmar | 3 199 | Декор комнаты | https://sketchfab.com/3d-models/cozy-christmas-reading-nook-diorama-225a476adbd4445db8fd4e290c8c8c20 |
| Low-Poly Snow-Covered Pine Tree | Msls | 2 135 | Слот `pine` | https://sketchfab.com/3d-models/low-poly-snow-covered-pine-tree-b3ff9b8874304c35a54de99a1c55f271 |
| Stylised christmas tree | sam | 3 964 | Слот `christmas-tree` | https://sketchfab.com/3d-models/stylised-christmas-tree-8bc90676b9464068a65f324a553d81db |
| Cryo Defense Towers | GameAssetsFin | 21 542 | Снежные башни-турели (твист «строить») | https://sketchfab.com/3d-models/cryo-defense-towers-bb1e47ca188841ada4ec156875fa8ead |
| Stylized Crystal Gem pack – Handpainted | ashkan.fancy | 7 416 | Слот `crystal` | https://sketchfab.com/3d-models/stylized-crystal-gem-pack-handpainted-9aa1af6e18b24c99af00e850f9fd2658 |
| Candy House – Christmas Gingerbread Cottage | Arsyuta777 | 17 720 | Пряничный домик | https://sketchfab.com/3d-models/candy-house-christmas-gingerbread-cottage-28e553f038274167bde725fd1a7632fb |
| Log Cottage | Duznot | 366 | Маленькая хижина | https://sketchfab.com/3d-models/log-cottage-7bcfeb200af14a6da3ca0e20562bd930 |
| King's Throne Diorama | sakislaspas | 14 735 | Арена босса | https://sketchfab.com/3d-models/kings-throne-diorama-30e07a8f30f04badafb1b32fc10cda5c |
| Stylized Magic Tower | Alex.Latigun | 1 028 | Декор замка | https://sketchfab.com/3d-models/stylized-magic-tower-5c98a209e3b54912a87ef1d34f7b4be6 |
| Stylized Christmas Pack | WillowBoxArt | 293 354 | Подарки, пряники, игрушки (выборочно) | https://sketchfab.com/3d-models/stylized-christmas-pack-ea57b1cc9a1644229d2b1aef1901ca3a |
| Stylized Gingerbread Man | bezope | 24 922 | Пряничный человечек | https://sketchfab.com/3d-models/stylized-gingerbread-man-e3389630f0bf4ca7a0bace7f80c069a9 |
| Stylized Treasure Chest | Tom Verbeeck | 4 008 | Сундук | https://sketchfab.com/3d-models/stylized-treasure-chest-dbeae8db89eb433f832d0ef48f12480e |
| Stylized Sword And Shield (lowpoly) | Raystani E. de Oliveira | 3 480 | Трофей | https://sketchfab.com/3d-models/stylized-sword-and-shield-lowpoly-e076a1a9fae84c97b8a6cdd5c9162ca2 |

**Не берём:**
- угловатые и тёмные: Cozy Low Poly Winter Scene, Snowy Road Diorama;
- не по теме: Fairy-tale Winter World (пингвины и рыбы);
- реалистичные: шале, коттедж, деревья Ginkgo/Cedar;
- фанарт брендов: Ben 10, Camp Lazlo, Howl, Iron Throne;
- аниме-девушки и тяжёлые сцены замка (55–78 МБ).

---

## 9. Смена стиля окружения (2026-12-04)

Персонажи теперь из Meshy (детальные, PBR): Щелкунчик «The Worn Nutcracker Guard», Мышиный король «The Cheese King». Обе модели CC0.
Мультяшная диорама из раздела 8 по стилю к ним **не подходит** — отклонена. Остальной мультяшный список раздела 8 тоже под вопросом.

**Карта собирается из пака:** Cenji — Low Poly Winter Nature Pack (100 GLB/FBX). Источник: https://cenjiyt.itch.io/low-poly-winter-nature-pack-100-free-assets
- Состав: ели (12), голые деревья и брёвна (10), скалы (15), снег и тропы (17), лёд и замёрзшая вода (13), растения (17), постройки (12): заборы, мостики, фонарь, навес, костёр. Плюс 4 крупных объекта: древняя ель, замёрзший водопад, вход в пещеру, ледяная арка.
- Архив `Cenji_LowPoly_Winter_Nature_Pack_FREE.zip`, 25 МБ.
- Лицензия **CENJI ASSET LICENSE** (не CC0 / CC-BY). Можно использовать в коммерческих проектах и менять. Нельзя перепродавать и выкладывать сырые ассеты отдельным паком. Указывать автора не обязательно, но мы укажем.
- ⚠ ТЗ хакатона требует «свои или CC0 / CC-BY». Эта лицензия формально не из списка.

**Подключено 2026-12-04** — `public/assets/environment/winter-pack/` (30 GLB + `LICENSE.txt`, имена авторские), слоты в `src/config/assets.ts`.
- Ели (7 видов) облегчены в Blender до ~50% треугольников (только хвоя и снег, ствол не трогали). Дальние копии в `winter-pack/lod/` — ~3 тыс. треугольников, без теней. Оригиналы пака лежат нетронутыми в `_source-assets/cenji-winter-nature/`.
- Материалы пака (MeshPhysical из-за KHR_materials_ior, «стеклянный» лёд) при загрузке заменяются на MeshStandard и полупрозрачность.
- Замер на Intel UHD (встроенная видеокарта), окно 1600×1200: было 22 FPS (8 млн треугольников) → стало ~44 FPS в худшем направлении. Точечных источников света оставлено 3 (по ~1,5 мс каждый).
- Размер всех ассетов игры сейчас — 12 МБ.
