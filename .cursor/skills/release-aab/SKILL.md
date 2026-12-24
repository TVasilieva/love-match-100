---
name: release-aab
description: >-
  Love Match 100 closed-test Android release pack: build internal AAB, download
  path, Play Console title and release notes, one Notion-ready Markdown block.
  Use when the user says релиз, release pack, release-aab, AAB, закрытый тест,
  Play internal, or asks for release notes for Notion after a build.
---

# Release AAB (Love Match 100)

## Вызов

Достаточно написать: **`релиз`** или **`release pack`**.

Не спрашивать лишнего: если версия в `app.json` уже поднята, брать её. Если пользователь просит только тексты без сборки, пропустить шаг build.

## Что отдать в одном ответе

1. **AAB:** путь для скачивания (Windows + WSL), размер, `version` / `versionCode`, подпись ок/не ок.
2. **Notion (главный блок):** один цельный Markdown для копирования в Notion по шаблону ниже (включает сводку, буллеты по темам, блок **Play Console** с названием и примечаниями).
3. В чате кратко: git (что вошло), квота EAS / локальная сборка.

**Не выводить** в ответе на релиз (если пользователь сам не попросил):

- краткое описание карточки Play (80 символов);
- полное описание карточки;
- дублирование Play-полей отдельно от Notion-блока (они уже внутри него).

Правило тире: в текстах для пользователя не использовать длинное тире `—`, только `-` или короткое `–`.

## Версия

Из `app.json`:

- `expo.version` → строка вида `1.0.0 (N)` для Play и футера.
- `expo.android.versionCode` → число **N** для имени файла и проверки.

Имя файла: `dist-aab/love-match-100-1.0.0-{N}.aab`

## Сборка AAB

Профиль: `eas.json` → `internal` (AAB, `EXPO_PUBLIC_TESTER_TOOLS=1`).

**По умолчанию только локально (WSL).** Не вызывать EAS cloud: на Free квота на Android ограничена, upload занимает минуты, ссылка часто бесполезна. Cloud только если пользователь явно просит.

Локальная сборка (~15–25 мин на этой машине, Gradle + native deps; повторные быстрее):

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

EAS cloud (только по запросу): `npx eas-cli build -p android --profile internal --non-interactive`. Обычно дольше end-to-end (очередь + upload архива ~200+ MB), пока квота не кончилась.

Скопировать для пользователя:

- `C:\Users\tonya\Downloads\love-match-100-1.0.0-{N}.aab`
- `\\wsl.localhost\Ubuntu\home\tonya-linux\workspace\love-match-100\dist-aab\...`

В ответе писать «файл локальный», облачный URL не выдумывать.

`dist-aab/` не коммитить.

## Play Console (только внутри Notion-блока)

| Поле | Лимит | Значение |
| --- | --- | --- |
| Название выпуска | коротко | `1.0.0 (N)` в fenced block |
| Примечания к выпуску | **500** | буллеты + `Внизу: v1.0.0 (build N)` в fenced block |

Справка по карточке магазина (не вставлять в релиз-ответ): [play-limits.md](play-limits.md), `docs/store-metadata/ru.md`.

После примечаний в чате можно одной строкой: `N символов / 500` (считать только текст внутри блока примечаний).

## Notion: один блок для копирования

Не создавать и не коммитить `docs/RELEASE_*_NOTION.md`.

Собрать **один** документ по образцу. Заголовки `##` по смыслу изменений (игра, инструкция, i18n, звук, главная и т.д.), не обязательно все секции из старых релизов. Буллеты только `-`, без `[ ]` и task list.

Содержимое буллетов: из `git log` / merged PR / диффа с прошлым билдом, понятным языком для тестеров.

Шаблон (подставить **N**, буллеты заполнить по факту релиза):

```markdown
# Love Match 100 – 1.0.0 (N)
versionCode: **N**

---

## Сводка

- Версия в Play / футере: `1.0.0 (N)` / `v1.0.0 (build N)`
- Цель: … (1-2 строки, зачем этот билд)

---

## …

- …
- …

(ещё секции `##` по темам, сколько нужно)

---

## Play Console

**Название выпуска**

```
1.0.0 (N)
```

**Примечания к выпуску (до 500 символов)**

```
Сборка 1.0.0 (N) для закрытого теста.

• …
• …

Внизу: v1.0.0 (build N)
```

Проверьте футер на главной: должно быть `v1.0.0 (build N)`.
```

В конце ответа в чате дать этот блок целиком в одном markdown-fence, чтобы пользователь скопировал в Notion одним жестом.

## Git

Коммит и push только по явной просьбе. Для списка изменений: `git log` с прошлого `versionCode` или `git log origin/main..HEAD --oneline`.

## Дополнительно

Подробные лимиты карточки Play: [play-limits.md](play-limits.md)