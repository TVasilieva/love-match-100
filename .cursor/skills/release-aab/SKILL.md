---
name: release-aab
description: >-
  Love Match 100 closed-test Android release pack: build internal AAB, download
  path, three copy-paste blocks (Notion, Play release name, Play release notes).
  Use when the user says релиз, release pack, release-aab, AAB, закрытый тест,
  Play internal, or asks for release notes for Notion after a build.
---

# Release AAB (Love Match 100)

## Вызов

Достаточно написать: **`релиз`** или **`release pack`**.

Не спрашивать лишнего: если версия в `app.json` уже поднята, брать её. Если пользователь просит только тексты без сборки, пропустить шаг build.

**versionCode:** совпадает с числом в скобках в `expo.version` (`1.0.0 (N)` → **N**). Не поднимать **N**, если правки относятся к тому же выложенному релизу (шрифты + багфиксы в одной загрузке = один **N**). Следующий **N** только когда сознательно готовим новую сборку для Play после предыдущей.

## Что отдать в одном ответе

Кратко в prose: **AAB** (пути, размер, version / versionCode, подпись), **git** (что вошло), **локальная сборка** (без EAS cloud по умолчанию).

Затем **ровно три отдельных блока для копирования** (см. ниже). Это обязательный формат, не один «комбайн».

**Не выводить** (если пользователь сам не попросил): краткое/полное описание карточки магазина (80 / 4000 символов).

Правило тире: в текстах для пользователя не использовать длинное тире `—`, только `-` или короткое `–`.

## Три блока в чате (порядок и правила)

Каждый блок: **заголовок уровня 3 в чате** (`### …`) + **один** fenced code block. **Запрещено** вкладывать второй `` ``` `` внутри первого: из‑за этого в Cursor ломается разметка (название и примечания «разъезжаются», куски Play оказываются внутри Notion).

| № | Заголовок в чате | Содержимое fence | Куда вставляет пользователь |
| --- | --- | --- | --- |
| 1 | `### Notion` | Markdown **без** секции Play Console, **без** вложенных code fence | страница релиза в Notion |
| 2 | `### Название` | **одна строка** plain text | Play Console → название выпуска |
| 3 | `### Описание` | plain text примечаний (**≤ 500** символов) | Play Console → примечания к выпуску |

После блока **Описание** одна строка в prose: `Описание: N / 500 символов` (считать только текст внутри fence, без заголовка).

Буллеты в Notion: только `-`. В **Описании** для Play можно `•` или `-`, как в прошлых релизах.

---

### 1. Notion

Fence с языком `markdown`. Только заметка для тестеров: заголовок, versionCode, сводка, секции `##` по темам. **Не** дублировать сюда поля Play и **не** писать «Название выпуска» / «Примечания».

Шаблон:

```markdown
# Love Match 100 – 1.0.0 (N)
versionCode: **N**

---

## Сводка

- Версия в Play / футере: `1.0.0 (N)` / `v1.0.0 (build N)`
- Цель: … (1–2 строки)

---

## …

- …
- …

(ещё `##` по факту релиза)

---

Проверьте футер на главной: `v1.0.0 (build N)`.
```

Содержимое буллетов: из `git log` / диффа с прошлым билдом, языком для тестеров.

Не создавать и не коммитить `docs/RELEASE_*_NOTION.md`.

---

### 2. Название

Fence **без** языка или с `text` — **только** строка версии, без кавычек и без markdown:

```
1.0.0 (N)
```

---

### 3. Описание

Fence **без** языка или с `text` — **только** текст для поля «Примечания к выпуску». Без заголовков markdown, без `` ``` `` внутри.

```
Сборка 1.0.0 (N) для закрытого теста.

• …
• …

Внизу: v1.0.0 (build N)
```

Лимит Play: **500** символов. Справка: [play-limits.md](play-limits.md), `docs/store-metadata/ru.md`.

---

## Пример оформления в ответе (скелет)

Текст вне fence — обычный markdown чата. Порядок:

1. Кратко про AAB и git.
2. Строка `### Notion` → закрыть fence → снова открыть fence только с телом Notion.
3. Строка `### Название` → отдельный fence, одна строка `1.0.0 (N)`.
4. Строка `### Описание` → отдельный fence, только plain text примечаний.
5. Строка `Описание: N / 500 символов`.

Между заголовком `### …` и его fence — пустая строка. Между закрытием одного fence и следующим `###` — пустая строка. Никогда не оборачивать все три блока в один общий fence.

## Версия

Из `app.json`:

- `expo.version` → `1.0.0 (N)` для Play и футера.
- `expo.android.versionCode` → число **N** (должно совпадать с **N** в скобках).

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
chmod +x scripts/copy-aab-to-downloads.sh
./scripts/copy-aab-to-downloads.sh "dist-aab/love-match-100-1.0.0-${N}.aab"
```

EAS cloud (только по запросу): `npx eas-cli build -p android --profile internal --non-interactive`.

**Обязательно после успешной local-сборки** скопировать AAB в Downloads (иначе файл только в WSL):

- WSL: `./scripts/copy-aab-to-downloads.sh dist-aab/love-match-100-1.0.0-{N}.aab`
- или Windows: `Copy-Item` из `\\wsl.localhost\Ubuntu\...\dist-aab\...` в `C:\Users\tonya\Downloads\`

В ответе пользователю **первым** путём указывать:

- `C:\Users\tonya\Downloads\love-match-100-1.0.0-{N}.aab`

Дубль: `\\wsl.localhost\Ubuntu\home\tonya-linux\workspace\love-match-100\dist-aab\...`

В ответе писать «файл локальный», облачный URL не выдумывать.

`dist-aab/` не коммитить.

## Git

Коммит и push только по явной просьбе. Для списка изменений: `git log` с прошлого `versionCode` или `git log origin/main..HEAD --oneline`.

## Дополнительно

Подробные лимиты карточки Play: [play-limits.md](play-limits.md)