# Love Match 100: спецификация визуального редизайна

Реализация без Figma. Стек: React Native + Expo, iOS и Android, landscape на игре. Стили только через централизованный theme (`StyleSheet`). Светлая тема сейчас; токены готовы к будущей тёмной.

Продукт: романтическое гадание «Сотня». Человек, матрица цифр, пары, ответ. Ритуал, не форма в розовой обёртке.

Варианты `Button` не менять: `primary`, `secondary`, `ghost`, `danger`, `gold`. Отдельного `outline` в коде нет: роль outline несёт `secondary` (заливка + обводка).

Новые компоненты не плодить. Эволюционировать существующие: `Button`, `Card`, `Screen`, `TextField`, `SwitchRow`, `AppModal`, `HeaderIconButton` / `IconButton`, `UserMenu`, `DigitBoard`, `DigitCell`, `MaskedName`, `CoinBalancePill`, `LanguagePicker`, `HomeEmptySection`, строки партнёра и истории на Home.

В UI-копирайте запрещено длинное тире (символ U+2014). Допустимы дефис `-` и короткое тире `–`.

---

### A. Design direction (½ page)

**Направление: «Тихий лист».** Прилагательные: **бумажный, близкий, собранный**.

Метафора: вечерний лист бумаги, на котором выписывают имя и вычёркивают пары. Роза и сирень остаются семейством бренда, но уходят с «конфетного» Expo-розового на тёплую бумагу, глубокую розу и золотую нить. Display-шрифт даёт ощущение письма; body остаётся спокойным гротеском, чтобы 7 языков и игровое поле читались быстро.

**Что убираем из текущего bland-вида и почему**

- Системный sans 28/16/13 на всех заголовках: приложение выглядит как шаблон, ритуал не начинается с первого кадра.
- Сердечки как декор (`♡` на Welcome, `♥ · ♥ · ♥` и `♡  ♥  ♡` на Result и в `HistoryDetailModal`, сердце у muse-строки): китч и детский код, продукт не мультяшный.
- Белые карточки без иерархии на розово-сиреневом градиенте `Screen`: всё одного веса, глаз не знает, куда смотреть.
- Primary `#E56B9A` с белым текстом (контраст 3.04:1) и gold-кнопка с белым текстом (1.82:1): кнопки «кричат», но не проходят WCAG AA.
- `textMuted` `#8A7384` на фоне (3.87:1) и placeholder `#C9B4C3` (1.94:1): вторичный текст почти пропадает.
- Плоские hit-area ниже 44 pt: аватар меню 40, иконки игры 34, close в sheet 36, сегменты `OffOnPillRow` высотой 34.
- Двойной градиент (экран + hero) без сцены: «розовая заливка», а не лист.

**Три референса (что взять)**

1. **Things 3.** Композиция: много воздуха, один главный жест на экран, списки как тихие строки, не как плитки магазина. На Home главный жест: «Новое гадание».
2. **Day One / бумажный дневник.** Тип: serif только на имени ритуала, числе ответа и коротких muse-строках; остальное гротеск. Ощущение записи, которую хочется перечитать.
3. **Co–Star (сдержанная версия).** Цвет и тон: мистика без неона, золото как нить и акцент, не как заливка всего экрана. Берём атмосферу «сегодняшний лист», без гороскопного китча и без dating-карточек.

---

### B. Design tokens (tables, code-ready)

Источник правды: `/agent/repos/love-match-100/src/theme/index.ts`. Добавить `src/theme/fonts.ts` и загрузку в `App.tsx`. Палитра живёт в `palettes.light`; `colors` сейчас указывает на light. Для будущей dark достаточно второй карты с теми же ключами.

#### 1. Colors

Семантические токены light. HEX подобраны так, чтобы текст AA проходил на своих фонах.

| Token | HEX | Роль | Контраст (проверка) |
| --- | --- | --- | --- |
| `bg` | `#F7F1F4` | Фон приложения, бумага | `text` 13.31:1 |
| `bgWarm` | `#F8EEEA` | Тёплый край градиента, splash | `text` высокий |
| `bgElevated` | `#FFFBFC` | Приподнятая плоскость | = surface |
| `surface` | `#FFFBFC` | Карточки, поля, ячейки | `text` 14.45:1 |
| `surfaceSoft` | `#F1E8EF` | Hover строк, трек прогресса | `textMuted` 5.64:1 |
| `primary` | `#B34472` | Главные кнопки, selected cell, прогресс | белый текст 5.13:1 |
| `primaryDark` | `#8E2F56` | Текст на soft, pressed, иконки | на surface 7.60:1 |
| `primarySoft` | `#F4D6E2` | Чип имени, выбранный язык | `primaryDark` 5.78:1 |
| `onPrimary` | `#FFFBFC` | Текст и иконки на primary/danger | см. primary |
| `accent` | `#5E4588` | Сирень глубокая: labels, ссылки | на bg 7.02:1 |
| `lilac` | `#B79AD9` | Только декор SVG, не текст | не для текста |
| `lilacDeep` | `#5E4588` | Алиас `accent` (совместимость) | как accent |
| `gold` | `#A67C2E` | Обводки, нить, иконки золота | на surface 3.69:1 (UI) |
| `goldFill` | `#C4923A` | Заливка кнопки `gold` | текст `onGold` 5.31:1 |
| `goldSoft` | `#F8EFD8` | Hint cell, баннер этапа | `text` 12.95:1 |
| `goldGlow` | `#E8B86D` | Только мягкое свечение SVG | не для текста и обводок |
| `onGold` | `#2F2430` | Текст на `goldFill` | 5.31:1 |
| `text` | `#2F2430` | Основной текст | на bg 13.31:1 |
| `textMuted` | `#6B5564` | Вторичный текст, meta | на bg 6.06:1 |
| `textPlaceholder` | `#7A6574` | Placeholder в поле на `surface` | 5.19:1 |
| `textOnPrimary` | `#FFFBFC` | Алиас `onPrimary` | |
| `danger` | `#A33A52` | Удаление, ошибка | белый 6.23:1 |
| `success` | `#3F7A62` | Успех, если понадобится | на surface 4.90:1 |
| `border` | `#E4D5DE` | Волосяная линия карточек | декор |
| `borderStrong` | `#9A7A8A` | Поля, ячейки, outline кнопок | на surface 3.70:1 |
| `overlay` | `rgba(47, 36, 48, 0.48)` | Затемнение модалок | |
| `buttonSecondaryFill` | `#FFFBFC` | `secondary` | |
| `buttonSecondaryFillHover` | `#F8EEEA` | hover `secondary` | |

Градиент `Screen` (без header): `[bgWarm, bg, #EFE6F0]`. Градиент с header: плоский `bg`.

**Board cell colors**

| Token | Fill | Border | Text | Доп. признак (не только цвет) |
| --- | --- | --- | --- | --- |
| `cell` default | `#FFFBFC` | `#9A7A8A` 1 px | `#2F2430` | обычная цифра |
| `cellSelected` | `#B34472` | `#8E2F56` 2 px | `#FFFBFC` | `accessibilityState.selected` |
| `cellHint` | `#F8EFD8` | `#A67C2E` 2 px | `#2F2430` | золотая рамка + `hinted` |
| `cellCrossed` | `#E8DFE6` | `#E4D5DE` 1 px | `#6B5564` | зачёркивание цифры |
| `cellHover` | `#F4D6E2` | `#B34472` 1 px | `#2F2430` | |
| `cellPressed` | `#B34472` | `#8E2F56` 2 px | `#FFFBFC` | |

Совместимость: оставить ключи `cell`, `cellSelected`, `cellHint`, `cellCrossed`. `cellHint` теперь fill = `goldSoft`, обводка = `gold`.

Код-скелет:

```ts
export const palettes = {
  light: { /* таблица выше */ },
  dark: { /* те же ключи, значения позже */ },
} as const;
export const colors = palettes.light;
```

#### 2. Typography

Пара: **Cormorant Garamond** (display) + **Manrope** (body). Оба с Google Fonts, кириллица есть. Display несёт ритуал (имя, число ответа, muse). Manrope держит UI, цифры поля, 7 языков. Для `zh` / `ja` / `ko` Cormorant и Manrope не покрывают иероглифы: системный fallback, см. trade-off в F.

Загрузка только через `expo-font`. Положить файлы в `/agent/repos/love-match-100/assets/fonts/` (сейчас похожие файлы лежат лишь в `docs/store-assets/fonts/` и в рантайм не подключены).

| Family name в RN | Файл | Weight |
| --- | --- | --- |
| `CormorantGaramond-Medium` | `CormorantGaramond-Medium.ttf` | 500 |
| `CormorantGaramond-SemiBold` | `CormorantGaramond-SemiBold.ttf` | 600 |
| `CormorantGaramond-Bold` | `CormorantGaramond-Bold.ttf` | 700 |
| `CormorantGaramond-MediumItalic` | `CormorantGaramond-MediumItalic.ttf` | 500 italic |
| `Manrope-Regular` | `Manrope-Regular.ttf` | 400 |
| `Manrope-Medium` | `Manrope-Medium.ttf` | 500 |
| `Manrope-SemiBold` | `Manrope-SemiBold.ttf` | 600 |
| `Manrope-Bold` | `Manrope-Bold.ttf` | 700 |

`fontWeight` в стилях не смешивать с кастомным файлом: вес задаёт сам файл, `fontWeight` не указывать или ставить `'normal'`.

| Token | Family | Size | LineHeight | LetterSpacing | Где |
| --- | --- | --- | --- | --- | --- |
| `display` | CormorantGaramond-Bold | 34 | 40 | 0.2 | Welcome title, Result label |
| `displayLg` | CormorantGaramond-Bold | 64 | 68 | -0.5 | Число ответа, splash «100» |
| `title` | CormorantGaramond-SemiBold | 28 | 34 | 0.1 | Имя на Home, заголовки карточек |
| `titleSm` | CormorantGaramond-SemiBold | 22 | 28 | 0.1 | Имя в шапке Home |
| `body` | Manrope-Regular | 16 | 24 | 0 | Основной текст |
| `bodyStrong` | Manrope-SemiBold | 16 | 24 | 0 | Имена в списках |
| `subtitle` | Manrope-Medium | 16 | 22 | 0 | Подзаголовки, `textMuted` |
| `label` | Manrope-SemiBold | 13 | 16 | 0.6 | Секции, uppercase не обязателен |
| `caption` | Manrope-Medium | 12 | 16 | 0.2 | Meta истории, версия |
| `button` | Manrope-Bold | 16 | 20 | 0.2 | Кнопки |
| `buttonCompact` | Manrope-Bold | 14 | 18 | 0.1 | compact Button |
| `muse` | CormorantGaramond-MediumItalic | 15 | 20 | 0.1 | Строка музы на Game |
| `digit` | Manrope-Bold | 18 / 15 / 13 | = size | 0 | DigitCell: size≥42 / ≥36 / иначе |
| `navTitle` | Manrope-SemiBold | 17 | 22 | 0 | Native stack header |

Цвет: `title`/`display` = `text`; `label` = `accent`; `subtitle`/`caption` = `textMuted`.

Пока шрифты грузятся: держать `InitialSplash`, не показывать системный кадр.

#### 3. Spacing

Шкала 4/8. Текущие `xs: 6` и `sm: 10` заменить.

| Token | px |
| --- | --- |
| `xxs` | 4 |
| `xs` | 8 |
| `sm` | 12 |
| `md` | 16 |
| `lg` | 24 |
| `xl` | 32 |
| `xxl` | 40 |
| `xxxl` | 48 |

Экран: paddingHorizontal `lg` (24), landscape `xl` (32), maxWidth контента 920 как сейчас. Между секциями Home: `lg`. Внутри карточки: `md`–`lg`.

#### 4. Radii

| Token | px | Где |
| --- | --- | --- |
| `sm` | 12 | DigitCell, мелкие чипы |
| `md` | 16 | TextField, IconButton toolbar, list row |
| `lg` | 22 | Button, баннеры |
| `xl` | 28 | Card, modal, hero |
| `pill` | 999 | CoinBalancePill, чип имени, прогресс |

#### 5. Shadows

Тень тёплая, цвет `primaryDark` / `text`, не кислотная сирень.

| Level | shadowColor | offset | opacity | radius | elevation | Где |
| --- | --- | --- | --- | --- | --- | --- |
| `card` | `#8E2F56` | `{0, 8}` | 0.10 | 16 | 4 | Card, modal, hero |
| `floating` | `#2F2430` | `{0, 12}` | 0.16 | 24 | 8 | Drawer, shop, dropdown |
| `pressed` | `#8E2F56` | `{0, 2}` | 0.08 | 6 | 1 | Нажатая primary/gold |

`soft` из текущего theme слить в `card` для кнопок: primary/gold/danger используют `card` с opacity 0.12. Ghost и secondary без тени.

#### 6. Motion

Только opacity, scale, translate. Reanimated уже есть для поля; новые паттерны не требуют Lottie.

| Pattern | Duration | Easing | Что двигается |
| --- | --- | --- | --- |
| `press` | 90 ms | ease-out | scale 1 → 0.98 (кнопка), 0.96 (ячейка) |
| `hover` | 120 ms | ease-out | scale 1.02 кнопка; ячейка 1.04 |
| `fade` | 180 ms | ease-out | модалки, muse-смена, empty |
| `sheet` | 240 ms | ease-out | UserMenu translateX; GameSettingsSheet translateY |
| `reveal` | 320 ms | ease-out | Result: opacity 0→1 и translateY 8→0 у числа |

Имена RN: `Easing.out(Easing.cubic)` для ease-out, `Easing.inOut(Easing.quad)` только если уже есть цикл (пульс «Следующий этап»). Пульс gold-кнопки: scale 1→1.04, 520 ms, тот же inOut. Reduce Motion: отключать пульс и reveal-сдвиг, оставлять мгновенную смену состояния.

---

### C. Components (visual + states)

Общее: hit area ≥ 44×44 pt. Hover только на web (`hovered` в `press.ts`). Disabled: opacity 0.45, без scale. Focus web: обводка 2 px `primary`.

#### Button

Файл: `/agent/repos/love-match-100/src/components/ui/Button.tsx`.

База: minHeight 52, compact 44, paddingHorizontal 18 (compact 12), radius `lg` 22, typography `button`. Сохранить `forceState`, `loading`, `titleContent`, `compact`.

| Variant | Default bg | Border | Label | Hover bg | Pressed bg | Shadow |
| --- | --- | --- | --- | --- | --- | --- |
| `primary` | `primary` | none | `onPrimary` | `primaryDark` | `#7A284A` | card |
| `secondary` | `surface` | 1.5 `borderStrong` | `primaryDark` | `bgWarm` | `primarySoft` | none |
| `ghost` | transparent | none | `primaryDark` | `surfaceSoft` | `primarySoft` | none |
| `danger` | `danger` | none | `onPrimary` | `#8C3146` | `#74283A` | card |
| `gold` | `goldFill` | none | `onGold` | `#B38432` | `#A67C2E` | card |

`gold` больше не использует белый текст. `secondary` остаётся outlined-вариантом. Loading: `ActivityIndicator` цветом label. Pressed: shadow `pressed` + scale 0.98.

#### Card

Файл: `/agent/repos/love-match-100/src/components/ui/Card.tsx`.

bg `surface`, radius `xl` 28, padding `lg` 24, border 1 `border`, shadow `card`. Без цветной рамки `primarySoft` по умолчанию. Result-карточка может добавить border `gold` 1 px как ритуальный кант.

#### TextField

Файл: `/agent/repos/love-match-100/src/components/ui/TextField.tsx`.

Label: `label`, цвет `accent`, gap 8, marginBottom `md`. Input: bg `surface`, border 1.5 `borderStrong`, radius `md`, paddingHorizontal 14, paddingVertical 14, minHeight 52, текст `body` `text`, placeholder `textPlaceholder`. Focus: border 2 `primary`. Error: border `danger` + текст ошибки `caption` `danger` (не только цвет рамки: есть текст). Подсказки предложений имени: как сейчас, hover `primarySoft`.

#### Header / avatar menu

Файлы: `HeaderIconButton.tsx`, `IconButton.tsx`, `UserMenu.tsx`, `HeaderBack.tsx`.

- Header chip (`IconButton` variant `header`): min 44×44, radius `pill`, bg `surface`, border 1.5 `borderStrong`. Hover `surfaceSoft`. Pressed `primarySoft` + border `primary`.
- Avatar в `UserMenu`: 44×44, bg `primary`, border `primaryDark`, буква `Manrope-Bold` 16 `onPrimary`. Это единственная «роза» в шапке Home.
- Back: 44×44, иконка `primaryDark`.
- Game toolbar (`IconButton` variant `toolbar`): 48×48, radius `md`, те же бордеры. Disabled opacity 0.4.
- Иконки шапки Game (`metaEye` сейчас 34): увеличить до 44×44.

#### List row (partner / history)

Сейчас стили внутри `HomeScreen.tsx`. Визуально унифицировать, отдельные файлы не обязательны.

**Partner row:** minHeight 64, bg `surface`, radius `md`, padding 12×14, border 1 `border`. Слева имя `bodyStrong` + возраст `caption`. Справа две кнопки 44×44: Play заливка `primary`, Edit `surface` + `borderStrong`. Hover строки: `surfaceSoft`.

**History row:** та же плоскость. Тело: имя, `label` результата цветом `primaryDark`, meta `caption`. Справа колонка Play 52 шириной, minHeight 64, bg `primary`. Не полагаться на цвет полоски: у Play есть `accessibilityLabel` «Повторить гадание…».

#### CoinBalancePill

Файл: `/agent/repos/love-match-100/src/components/shop/CoinBalancePill.tsx`.

Pill: bg `goldSoft`, border 1 `gold`, radius `pill`. Размеры: sm высота ≥ 32 внутри hit 44 если pressable; md paddingVertical 6; lg как сейчас для магазина. Label `Manrope-Bold` 14 `primaryDark` (sm/md), 28 для lg. Hover bg чуть теплее `#F3E4C4`. Иконка монеты остаётся SVG из `CoinArt.tsx`. Не делать pill неоновым и не анимировать бесконечно.

#### DigitCell

Файл: `/agent/repos/love-match-100/src/components/game/DigitCell.tsx`.

Визуальный размер как сейчас: 44 default, 40 узкий экран, 38 compact landscape. Radius `sm`. Состояния из таблицы cell. Hint и tutorial: `goldSoft` + золотая рамка 2 px. Crossed: зачёркивание обязательно. Если визуальный размер 38–40, `hitSlop` добирает до 44. Сохранить кэш стилей и запрет native `disabled` на web.

Буквы колонок на `DigitBoard`: bg `primarySoft`, текст `primaryDark`, radius `sm`. Кнопка глаза:  как letter cell, min сторона = cell size, hitSlop 8.

#### Game progress indicator

Сейчас полоска 6 px в `GameScreen.tsx` без подписи. Сделать блок:

- Caption слева: `label`, текст из существующего смысла прогресса этапа (коротко, 7 языков). Число пар не прятать только в ширину полоски.
- Track: height 8, radius `pill`, bg `surfaceSoft`, border 1 `border`.
- Fill: `primary`, radius `pill`.
- Рядом caption `caption`: процент или «пары», чтобы прогресс читался без цвета.

Высота блока ≤ 28, landscape ещё компактнее (track 6).

#### Modal card

Файлы: `AppModal.tsx`, `HistoryDetailModal.tsx`, `AskDisplayNameModal.tsx`, `LanguagePicker` sheet, `GameSettingsSheet.tsx`, shop modals.

- Overlay `overlay`.
- Карточка: maxWidth 420, bg `surface`, radius `xl`, padding `lg`, shadow `floating`, gap `md`.
- Title: `title` 28 или `titleSm` 22 если compact.
- Message: `subtitle`.
- Кнопки в ряд, gap 12, `secondary` + `primary`. Compact minHeight 44.
- `GameSettingsSheet`: нижний sheet, верхние радиусы `xl`, handle 36×4 `borderStrong` по центру, close 44×44.
- `HistoryDetailModal`: убрать ряды сердец. Кант `gold` 1 px, число/label `display`, текст `body`. Close `primary`.

`SwitchRow`: трек off `#C9B8C2`, on `primary`, thumb белый. Высота строки ≥ 44. Состояние дублировать текстом label, не только цветом трека.

`LanguagePicker`: option minHeight 48. Active: bg `primarySoft` + галочка, не только цвет.

---

### D. Screens (word wireframe + hierarchy)

Общий фон: `Screen` с тёплым бумажным градиентом. Иллюстрации: SVG + `LinearGradient` + простые View. Без 3D.

#### 1. Home

Файл: `/agent/repos/love-match-100/src/screens/HomeScreen.tsx`.

Сверху вниз:

1. Шапка без отдельного «розового облака»: слева `label` «Привет» + имя `titleSm`; справа avatar 44.
2. Hero-лист: SVG-сцена 120–140 px высотой. Слои: (a) прямоугольник `surface` с лёгким градиентом `bgWarm` → `surface`; (b) тонкая золотая нить `gold` по верхнему краю; (c) 7–9 крошечных кругов-цифр `primarySoft` сеткой  как намёк на матрицу, без читаемых чисел; (d) одна точка `goldFill`. Без сердца. Под сценой blurb `subtitle`.
3. Daily anchor (см. E): узкая карточка «лист на сегодня».
4. CTA: если есть draft, `primary` «Продолжить…»; затем `primary` «Новое гадание»; `secondary` «Добавить партнёра». Вертикальный стек, gap 12. Landscape: ряд кнопок.
5. Секция партнёров: `label` + строки или empty.
6. Секция истории: то же, до 8 записей.
7. Версия `caption` по центру.

Фокус: кнопка нового гадания. Пустое место: между hero и CTA 24 px, между секциями 24. Landscape: партнёры и история в две колонки, как сейчас.

#### 2. Game

Файл: `/agent/repos/love-match-100/src/screens/GameScreen.tsx`. Поле: `DigitBoard.tsx`.

**Portrait, сверху вниз:**

1. Ряд: back 44, чип имени (`primarySoft`, pill, имя или `MaskedName`), coin pill, eye 44, help 44, settings 44.
2. Meta: возраст и дата, `caption`.
3. Баннер warmth, если first/early: `primarySoft`, текст `primaryDark`, без мигания.
4. Progress indicator с подписью.
5. Muse-слот minHeight 40: italic display-строка. Сердце в конце строки убрать. Когда этап закрыт: баннер `goldSoft` + border `gold`.
6. Поле на весь остаток. Фон поля = `bg`, без карточки-обёртки, чтобы матрица была «листом».
7. Toolbar снизу: undo, redo, hint, auto, more. Затем gold «Следующий этап» или secondary «Далее».

Фокус: поле. Декор минимальный: золотая нить только у кнопки следующего этапа (рамка `gold` + `goldSoft`, как сейчас).

**Landscape:** поле слева на всю высоту; toolbar справа колонкой шириной 120, как сейчас. Верхний chrome ужать: meta и muse в одну линию, progress 6 px. Compact cells 38. Не прятать hint и next.

#### 3. Result

Файл: `/agent/repos/love-match-100/src/screens/ResultScreen.tsx`.

1. Native header «Ответ».
2. Тихая шапка: «Для {имя}» `titleSm`, lead `subtitle`. Без `♥ · ♥ · ♥`.
3. Reveal `Card`: маленький SVG-знак (круг `goldSoft` + точка `gold`), число `displayLg` цветом `primaryDark` (не сырой primary на мелком: число крупное, `primary` `#B34472` на surface 5.13 допустим), label `display` 28 `primaryDark`, золотая нить 48×1 вместо сердца-разделителя, текст `body` по центру, extra `muse`. Нижний ряд сердец убрать.
4. `primary` «Гадать снова», `secondary` «На главную».

Фокус: число и label. Пустое место вокруг карточки 24. Landscape: карточка слева, кнопки справа. Появление: motion `reveal`.

#### 4. Welcome

Файл: `/agent/repos/love-match-100/src/screens/WelcomeScreen.tsx`.

1. Справа сверху `LanguagePicker` compact.
2. Hero-сцена вместо глифа `♡`. SVG, viewBox 320×280: нижний слой эллипс `bgWarm`; лист `surface` со скруглением; слабая сетка точек `lilac` opacity 0.35; две точки `primary` соединены дугой `gold`; сверху короткое слово бренда. Градиент карточки: `#FFFBFC` → `#F8EEEA` → `#F1E8EF`.
3. Title `display` 34 `text` (не lilacDeep на всём слове).
4. Hook `titleSm`, support `subtitle`.
5. CTA `primary` «Узнать сейчас».
6. Строка privacy `caption`, если вернёте ключ `welcome.privacy`.

Landscape: сцена слева, CTA справа. Фокус: hook + кнопка.

#### 5. FortuneSetup

Файл: `/agent/repos/love-match-100/src/screens/FortuneSetupScreen.tsx`.

1. Header «На кого гадаем?».
2. Subtitle `subtitle`.
3. Одна `Card`: имя, возраст, дата, hint даты `caption`, SwitchRow сохранения, `primary` «Начать гадание».
4. Подсказки имён: продолжение поля, radius снизу `md`.

Фокус: поле имени. Декор: тонкая золотая нить только по верху карточки,  без иллюстрации на весь экран (форма должна остаться быстрой). Пустое место снизу под клавиатуру как сейчас.

Повторить тот же каркас на `PersonEditorScreen.tsx`.

#### 6. UserMenu drawer

Файл: `/agent/repos/love-match-100/src/components/home/UserMenu.tsx`.

Ширина `min(320, 86% экрана)`. Фон `surface`, левая граница `border`, shadow `floating`. Motion `sheet` 240 ms.

Сверху вниз: заголовок «Меню» `titleSm` + close 44; строка профиля; строка монет + `CoinBalancePill`; инструкция; `LanguagePicker` row; блок privacy (иконка глаза, label, Switch, hint); звук; на Android divider + выход.

Строки minHeight 48, paddingVertical 12, radius `md`, hover `surfaceSoft`. Шеврон `primaryDark`. Не превращать drawer в сетку иконок.

#### Other screens, same style

- **Profile** (`ProfileScreen.tsx`): title `title`, карточки секций, строки настроек 48 pt, chevron.
- **PersonEditor**: как FortuneSetup, delete = `danger`.
- **HowToPlay**: coach-карточка с кантом `gold`, поле, кнопки в ряд. Landscape: coach 38% слева.
- **MusicSettings**: Card, `VolumeSpeakerRow`, `OffOnPillRow` с высотой сегмента 44, radio-строки 48.
- **PrivacyPolicy**: `title` + `body`, без декора.
- **InitialSplash** (`InitialSplash.tsx`): сцена ближе к Welcome. Сердце в бейдже можно оставить одним знаком бренда, плавающие глифы сердец сократить до точек и цифр. Число 100: `displayLg`.
- **Coin shop / not enough**: те же modal tokens, gold только на монетах.
- **NotFound**: как Welcome, без сердца.
- **Gallery** (`__DEV__`): после смены токенов прогнать все `forceState`.

---

### E. Content and micro-UX (not full copy)

Строки короткие, 7 языков. Ниже только примеры смысла, не полный словарь.

**Две muse-строки для Game (RU):**

1. «Держи имя в уме. Лист сам откроет пару.»
2. «Не спеши. Тишина тоже часть ответа.»

Текущий пул `game.muse` можно сохранить по смыслу, убрать хвостовое сердце в UI. Новые строки добавить в `ru.json` и зеркала `uk/en/es/zh/ja/ko`.

**Empty states на Home**

- Партнёры: карточка `HomeEmptySection`. Вместо `♥` маленький SVG: контур пустой строки имени + точка `gold`. Title и body как сейчас по смыслу. CTA `secondary` «Добавить партнёра». Не стыдить пустоту.
- История: SVG пустого листа с одной золотой точкой. Без CTA внутри empty, если primary «Новое гадание» уже на экране (иначе два одинаковых жеста). Body: закончить гадание, ответ появится здесь.

**Daily anchor на Home (только UI, без push)**

Карточка «Лист на сегодня»: слева дата устройства `caption`, справа короткий вопрос вроде «Есть имя на этот вечер?». Тап открывает `FortuneSetup` с датой = сегодня (дату по-прежнему можно сменить). Если сегодня уже есть запись в истории, карточка показывает label последнего ответа и ведёт в историю, не уговаривает гадать снова. Без streak, без красных точек, без уведомлений.

---

### F. Implementation plan for the developer (by PR)

Код приложения в этой задаче не менялся. Ниже нарезка для будущих PR.

**(1) Theme tokens + fonts**  
Файлы: `/agent/repos/love-match-100/src/theme/index.ts`, новый `/agent/repos/love-match-100/src/theme/fonts.ts`, `/agent/repos/love-match-100/App.tsx`, `/agent/repos/love-match-100/assets/fonts/*`, `/agent/repos/love-match-100/app.json` (splash `backgroundColor` = `bgWarm`).  
Сделать: палитры light (+ заготовка dark с теми же ключами), spacing 4/8, shadows, typography с `fontFamily`, `useFonts` / `expo-font`, splash пока шрифты не готовы.  
Done: все экраны читают новые токены; нет системного скачка после splash; контраст primary/gold/muted совпадает с таблицей B; Gallery открывается.

**(2) Button / Card / TextField**  
Файлы: `src/components/ui/Button.tsx`, `Card.tsx`, `TextField.tsx`, `SwitchRow.tsx`, `AppModal.tsx`, `IconButton.tsx`, `HeaderBack.tsx`, `OffOnPillRow.tsx`, `src/screens/GalleryScreen.tsx`.  
Сделать: варианты и `forceState` без переименований; gold с тёмным текстом; hit 44; modal card.  
Done: Gallery показывает 5 вариантов × 5 состояний; compact ≥ 44; secondary остаётся outlined.

**(3) Home**  
Файлы: `src/screens/HomeScreen.tsx`, `src/components/home/HomeEmptySection.tsx`, `src/components/home/UserMenu.tsx`, `src/components/home/HistoryDetailModal.tsx`, `src/components/shop/CoinBalancePill.tsx`, `src/components/ui/Screen.tsx`, `src/components/i18n/LanguagePicker.tsx`, локали `src/i18n/locales/*.json` (daily + empty, без символа U+2014).  
Сделать: hero SVG, иерархия CTA, строки списков, empty, daily card, drawer.  
Done: portrait и landscape Home; пустые и заполненные списки; скрытие имён; draft «Продолжить».

**(4) Game + cells**  
Файлы: `src/screens/GameScreen.tsx`, `src/components/game/DigitCell.tsx`, `DigitBoard.tsx`, `GameSettingsSheet.tsx`, `AutoFillOverlay.tsx`, `MatchBubbles.tsx`, `GameControlsCoach.tsx`.  
Сделать: cell tokens, progress с подписью, muse без сердца, hit 44 на chrome, landscape rail.  
Done: default/selected/hint/crossed различимы без опоры только на цвет; pinch/pan не сломаны; compact landscape; HowToPlay demo на тех же ячейках.

**(5) Result**  
Файлы: `src/screens/ResultScreen.tsx`, `src/components/home/HistoryDetailModal.tsx`, `src/i18n/fortuneCopy.ts` (только если правите обёртку UI, тексты значений не обязательны).  
Сделать: reveal без рядов сердец, число `displayLg`, CTA повтор/домой, landscape.  
Done: результат сохраняется в историю как сейчас; hideNames на истории; motion `reveal` и Reduce Motion.

**(6) Polish**  
Файлы: `WelcomeScreen.tsx`, `FortuneSetupScreen.tsx`, `PersonEditorScreen.tsx`, `ProfileScreen.tsx`, `HowToPlayScreen.tsx`, `MusicSettingsScreen.tsx`, `PrivacyPolicyScreen.tsx`, `InitialSplash.tsx`, `NotFoundScreen.tsx`, shop modals, оставшиеся локали.  
Сделать: Welcome SVG, формы, splash, sheet close 44, вычитка символа U+2014 если появится, CJK fallback.  
Done: первый вход Welcome → Home → FortuneSetup → Game → Result; 7 языков не обрезают кнопки; iOS и Android.

**Trade-off, retention vs ограничения**

- Затемнение primary с `#E56B9A` до `#B34472` нужно для AA. Экран станет спокойнее и чуть менее «конфетным». Узнаваемость держать золотой нитью и display-шрифтом, не возвращая светлый primary.
- Ячейки 38–40 на узком поле меньше 44. Визуал не увеличивать (поле перестанет влезать), hitSlop добирает 44. Иначе страдает ритуал вычёркивания.
- Cormorant/Manrope не рисуют `zh/ja/ko`. Для этих языков системный шрифт. Иначе квадраты вместо текста. Латиница/кириллица остаются на паре бренда.
- Daily card добавляет якорь без push. Если карточка спорит с CTA, CTA всегда выше и сильнее.
- Один знак сердца допустим только в иконке приложения / splash-бейдже. Повтор сердец на каждом экране снижает «ритуал» до dating-UI.

---

### G. Anti-patterns

1. Не делать dating UI: карточки «матчей», свайпы, розовые сердца пачками, анкеты привлекательности.
2. Не использовать неон, кислотный градиент, crypto-gold glow, стекло и неон-обводки магазина.
3. Не сыпать детские сердца, звёздочки-смайлы и мультяшные стикеры на каждый блок.
4. Не оставлять системный Inter/Roboto на display-заголовках после подключения пары шрифтов.
5. Не кодировать selected / hint / error только цветом: нужны рамка, зачёркивание, текст, a11y state.
6. Не ставить белый текст на текущий gold `#E8B86D` и на старый primary `#E56B9A`.
7. Не раздувать Home баннерами магазина, streak и пушами. Монеты живут в pill и drawer.
8. Не плодить новые Button variants и новые Card-виды под каждый экран.
9. Не подключать Lottie, 3D и тяжёлые PNG-иллюстрации как обязательный слой.
10. Не писать в UI длинное тире (U+2014) и длинные абзацы: 7 языков, короткие строки, кнопки в одну-две линии.

---

### Appendix. Карта текущих файлов

| Зона | Путь |
| --- | --- |
| Theme | `/agent/repos/love-match-100/src/theme/index.ts`, `press.ts` |
| Навигация | `/agent/repos/love-match-100/App.tsx` |
| Экраны | `/agent/repos/love-match-100/src/screens/*.tsx` |
| UI | `/agent/repos/love-match-100/src/components/ui/` |
| Home | `/agent/repos/love-match-100/src/components/home/` |
| Game | `/agent/repos/love-match-100/src/components/game/` |
| Shop | `/agent/repos/love-match-100/src/components/shop/` |
| i18n | `/agent/repos/love-match-100/src/i18n/locales/{ru,uk,en,zh,ja,ko,es}.json` |
| Шрифты store (ещё не в рантайме) | `/agent/repos/love-match-100/docs/store-assets/fonts/` |
