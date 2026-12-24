---
name: release-aab
description: >-
  Love Match 100 closed-test Android release pack: build internal AAB, download
  path, Play Console title and notes (character limits), Notion bullet changelog.
  Use when the user says релиз, release pack, release-aab, AAB, закрытый тест,
  Play internal, or asks for release notes for Notion after a build.
---

# Release AAB (Love Match 100)

## Вызов

Достаточно написать: **`релиз`** или **`release pack`**.

Не спрашивать лишнего: если версия в `app.json` уже поднята, брать её. Если пользователь просит только тексты без сборки, пропустить шаг build.

## Что отдать в одном ответе

1. **AAB:** путь для скачивания (Windows + WSL), размер, `version` / `versionCode`, подпись ок/не ок.
2. **Play Console (закрытый тест):** название выпуска, примечания к выпуску (счётчик символов).
3. **Notion:** один блок Markdown только с `-` буллетами (без `[ ]`, без чекбоксов). Не создавать и не коммитить `docs/RELEASE_*_NOTION.md`.
4. Кратко: что вошло в билд (из git log или PR с base `main`).

Правило тире: в текстах для пользователя не использовать длинное тире `—`, только `-` или короткое `–`.

## Версия

Из `app.json`:

- `expo.version` → строка вида `1.0.0 (N)` для Play и футера.
- `expo.android.versionCode` → число **N** для имени файла и проверки.

Имя файла: `dist-aab/love-match-100-1.0.0-{N}.aab`

## Сборка AAB

Профиль: `eas.json` → `internal` (AAB, `EXPO_PUBLIC_TESTER_TOOLS=1`).

1. Cloud: `npx eas-cli build -p android --profile internal --non-interactive`
2. Если квота/ошибка плана, локально (WSL):

```bash
export JAVA_HOME=/home/tonya-linux/tools/jdk-17.0.21.1+2
export ANDROID_HOME=/home/tonya-linux/Android/Sdk
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
mkdir -p dist-aab
cd /home/tonya-linux/workspace/love-match-100
npx eas-cli build -p android --profile internal --local --non-interactive \
  --output "dist-aab/love-match-100-1.0.0-${N}.aab"
```

3. Скопировать для пользователя:

- `C:\Users\tonya\Downloads\love-match-100-1.0.0-{N}.aab`
- `\\wsl.localhost\Ubuntu\home\tonya-linux\workspace\love-match-100\dist-aab\...`

Облачной ссылки Expo часто нет при исчерпанной квоте: писать явно «файл локальный», не выдумывать URL.

`dist-aab/` не коммитить.

## Play Console

| Поле | Лимит | Откуда |
| --- | --- | --- |
| Название выпуска | коротко | `1.0.0 (N)` |
| Примечания к выпуску | **500** символов | буллеты, футер `Внизу: v1.0.0 (build N)` |
| Краткое описание (карточка) | **80** | `docs/store-metadata/ru.md` Promo, обрезать |
| Полное описание | **4000** | `docs/store-metadata/ru.md` Description |

В пакет для Notion **не** дублировать полное описание карточки, если пользователь не просит.

Шаблон примечаний:

```text
Сборка 1.0.0 (N) для закрытого теста.

• …
• …

Внизу: v1.0.0 (build N)
```

После текста указать: `N символов / 500`.

## Notion

- Только `-` буллеты, без task list.
- Секции: сводка (версия, цель), что нового, что проверить тестеру (по желанию коротко из `docs/TESTER_REQUIREMENTS.md`).
- Без раздела «Карточка в Play», если пользователь не просит.

## Git

Коммит и push только по явной просьбе. Для списка изменений: `git log origin/main..HEAD --oneline` или merged PR.

## Дополнительно

Подробные лимиты и поля локалей: [play-limits.md](play-limits.md)