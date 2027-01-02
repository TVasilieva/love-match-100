---
name: landscape-ui-redesign
description: >-
  Love Match 100 landscape UI: designer pass from live screenshots, then one
  composition that matches the current portrait. Use when the user asks to
  redesign a horizontal/landscape screen, write to a designer LLM, or mentions
  ландшафт, горизонталь, как магазин монет, Word, растянуто, designer pass,
  landscape-ui-redesign.
---

# Landscape UI redesign (Love Match 100)

Не двигать флексы «на глаз». Сначала живой портрет, потом один дизайнерский проход, потом код.

## Как запустить

Пользователь в чате (любой из вариантов):

- `переработай ландшафт [экран]`
- `дизайнерский проход для горизонтали [экран]`
- `как магазин монет, но для [экран]`
- `landscape-ui-redesign` + имя экрана

Агент **сам** читает этот скилл и идёт по шагам. Не спрашивать «какой макет нарисовать», пока нет живых скринов текущего UI.

## Откуда брать дизайн

| Источник | Да / нет |
| --- | --- |
| Живой портрет экрана (браузер / Expo, **сейчас**) | да, истина |
| Живой ландшафт (как сломано сейчас) | да, список проблем |
| Код экрана + `src/theme` + соседние **готовые** ландшафты как процесс | да |
| Правила `ui-interaction-theme`, `i18n-all-locales`, `no-em-dash` | да |
| `docs/store-assets`, Play-скрины, старые jpg | **нет** |
| GenerateImage / выдуманные аватарки, графики, чужой chrome | **нет** в продукт |

Магазин монет – эталон **процесса** (портрет A над B → ландшафт A | B, те же плитки). Не копировать витрину магазина на Home, игру, инструкцию.

## Почему магазин зашёл с первого раза

1. Инвентарь **текущего** портрета: траты, потом пакеты.
2. Дизайнерский бриф: витрина, не Word. Ширина = те же блоки рядом.
3. Одна композиция в код. Без трёх сеток «на всякий случай».
4. Проверка 844×390 в живом приложении.

Повторять это для любого экрана. Не повторять неудачный Home-цикл (3 колонки, сайдбар, гибрид карточек, обрезка справа).

## Шаги

### 1. Ветка

Не `main`. `git fetch`; если `main` – `checkout -b fix/landscape-…`. Не коммитить, пока не попросили.

### 2. Живые скрины

Metro: `http://192.168.250.214:8081/` (WSL IP, не `127.0.0.1`).

1. Браузер: lock.
2. `Emulation.setDeviceMetricsOverride` **390×844** – скрин **портрета** (истина).
3. То же **844×390** – скрин **ландшафта** (проблема).
4. Unlock после съёмки, если дизайнерскому субагенту браузер не нужен сразу.

Сохранить файлы с понятными именами (`home-live-portrait.png`, `home-live-landscape.png`). Их же аттачить в бриф.

### 3. Инвентарь портрета (письменно, до кода)

Список блоков сверху вниз, как на живом скрине. Для каждого: что нельзя менять визуально (тип карточки, полоска play, пилюля, золотой блок).

Пример магазина: A = траты, B = пакеты.  
Пример Home: герой, незаконченные, CTA, партнёры, история.

### 4. Дизайнерский LLM

Отдельный субагент, не родитель «сам подвигает View».

- `subagent_type`: `generalPurpose`
- `model`: `grok-4.7-high` (как магазин)
- `file_attachments`: оба живых скрина
- Роль: senior mobile UI/UX **и** RN-реализатор Love Match 100

Бриф (подставить экран и инвентарь):

```
You are a senior mobile UI/UX designer AND React Native implementer for Love Match 100 (Expo, pink/gold/lilac).

Process (do not skip):
1. Inventory CURRENT live portrait from the attached screenshot. Ignore docs/store-assets.
2. Write a designer pass: portrait sections → ONE landscape composition using the same visual language (not a shrunk Word page, not a copied coin-shop storefront unless this IS the shop).
3. Implement only that composition. Do not iterate random grids (no 3-col squeeze, no sidebar rail unless the portrait already is a rail).
4. Verify live: landscape 844x390 and portrait 390x844.

Constraints:
- Branch fix/…, never main, no commit.
- Portrait layout stays as the attached portrait.
- colors from src/theme only. Pressable/Button + HoverPress + playKeyClick.
- i18n: all 7 locales if keys change. No em dash.
- Flex: minWidth 0 on every shared-width row/column. Do not use maxWidth 50% + gap.
- MaskedName slot is width 100% – constrain the column, do not invent new star UI.
- Git/commands via WSL: wsl -d Ubuntu --cd /home/tonya-linux/workspace/love-match-100
- Metro http://192.168.250.214:8081/

Deliver: 2–4 bullet rationale, files changed, what you verified, limitations.
Implement fully.
```

Родитель **не** пишет код ландшафта параллельно с этим субагентом.

### 5. Одно решение

Ландшафт = перестановка тех же блоков, что в портрете.

- Кнопки на всю ширину портрета в ландшафте – компактные пилюли, не растянутый Word.
- Списки/карточки – колонки или сплит **существующих** секций, не новый тип карточки.
- Ничего не обрезать справа: цепочка `minWidth: 0`, `overflow: 'hidden'` на карточке, без `maxWidth: '50%'` + gap.

### 6. Проверка

Обязательно оба режима в браузере, не один скрин «похоже»:

1. Ландшафт 844×390: нет горизонтальной обрезки; интерактив с краю экрана виден целиком.
2. Портрет 390×844: как живой портрет до правок.
3. Связанные модалки этого экрана (если открываются) тоже влезают и скроллятся.

Поломка в проверке – чинить ту же композицию, не изобретать третью сетку.

## Триггеры

`ландшафт`, `горизонталь`, `горизонтальный`, `как магазин`, `дизайнер`, `LLM`, `Word`, `растянут`, `переработай экран`, `landscape-ui-redesign`.
