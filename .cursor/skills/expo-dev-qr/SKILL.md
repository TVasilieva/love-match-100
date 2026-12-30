---
name: expo-dev-qr
description: >-
  Generate a working Expo Go QR for Love Match 100: start tunnel Metro, verify
  bundle, emit exp:// QR (not expo.dev/go). Use for QR, expo go, протестить,
  tunnel, expo:qr, Something went wrong after scan, or wrong download-page QR.
---

# Expo Go QR (Love Match 100)

## Цель

Пользователь сканирует QR в **уже установленном Expo Go** и видит приложение, **не** «Something went wrong» и не страницу скачивания Expo.

| Правильно | Неправильно |
| --- | --- |
| `exp://…on.expo.app` или LAN `exp://192.168.x.x:8081` | `https://expo.dev/go?url=…` в QR |
| `.expo/expo-go-qr.png` | `.expo/expo-go-qr-expo-dev.png` |

## Обязательный чеклист (агент делает сам, не «скинь QR»)

1. **Expo Go ≠ Play-сборка**
   - `expo-in-app-updates` в Expo Go нет: в dev Metro подменяет пакет на `src/updates/expoInAppUpdates.stub.ts` (`metro.config.js`, без `EXPO_UPDATES_NATIVE=1`).
   - `newArchEnabled` в `app.json` держать **`false`** для Expo Go (на `main` так и было). Реальный Play-модуль на EAS: `EXPO_UPDATES_NATIVE=1` в `eas.json` для `internal` / `production`.

2. **Запуск Metro** (WSL, каталог проекта). После смены `metro.config.js` или зависимостей всегда `-c`:

```bash
cd /home/tonya-linux/workspace/love-match-100
fuser -k 8081/tcp 2>/dev/null; sleep 1
npx expo start --tunnel --port 8081 -c
```

Дождаться строки `Waiting on http://…on.expo.app`.

3. **Проверка + QR** (отдельный терминал, Metro уже ждёт):

```bash
cd /home/tonya-linux/workspace/love-match-100
npm run expo:go:verify
```

Скрипт: manifest → `hostUri`, проба `AppEntry.bundle` для Android, затем `expo:qr`. Если exit ≠ 0, **не** отдавать QR пользователю, сначала починить Metro/bundle.

4. **Ответ пользователю**
   - Картинка `.expo/expo-go-qr.png` (Read) или открыть в IDE.
   - Одна строка `exp://…` из `.expo/expo-go-url.txt`.
   - LAN дубль только если тот же Wi‑Fi.
   - Напомнить: Reload в Expo Go после смены кода.

## Если после скана «Something went wrong»

1. Metro-лог в терминале (красный stack).
2. Частые причины в этом проекте:
   - Metro не перезапущен после `metro.config.js` → tunnel + `-c`.
   - `newArchEnabled: true` в `app.json` → вернуть `false` для Go.
   - Старый QR (другой tunnel host) → снова `npm run expo:go:verify`.
3. `expo:go:verify` должен проходить до отправки QR.

## Зависимости

- `qrcode` (dev), `npm run expo:qr` / `expo:go:verify`.
- Tunnel нужен вне LAN телефона.

## Триггеры

`qr`, Expo Go, `Something went wrong`, tunnel, `expo:qr`, `expo:go:verify`, протестить локально.