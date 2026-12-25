---
name: expo-dev-qr
description: >-
  Generate the correct Expo Go QR for Love Match 100 dev testing (exp:// project
  URL, not expo.dev/go). Use when the user asks for QR, expo go, протестить в expo,
  локально открыть, tunnel, npm run expo:qr, or is angry about wrong QR / Expo download page.
---

# Expo Go QR (Love Match 100)

## Что нужно пользователю

QR и ссылки, которые **открывают это приложение** в уже установленном **Expo Go**, а не страницу скачивания Expo.

| Правильно | Неправильно (не давать как основной QR) |
| --- | --- |
| `exp://…` (tunnel или LAN) | `https://expo.dev/go?url=…` |
| Файл `.expo/expo-go-qr.png` | `.expo/expo-go-qr-expo-dev.png` |

Ссылка `expo.dev/go` нужна только как **запасной текстовый URL**, если пользователь сам просит «через браузер». **Не** встраивать её в QR в ответе.

## Алгоритм

1. Убедиться, что Metro запущен с tunnel (из WSL, каталог проекта):

```bash
cd /home/tonya-linux/workspace/love-match-100
npx expo start --tunnel --port 8081 -c
```

2. В **другом** терминале, когда `Waiting on http://…on.expo.app` появился:

```bash
cd /home/tonya-linux/workspace/love-match-100
npm run expo:qr
```

3. В ответе пользователю:
   - Показать **картинку** `.expo/expo-go-qr.png` (Read tool) или путь для открытия в IDE.
   - Продублировать **одну строку** `exp://…` из `.expo/expo-go-url.txt`.
   - Опционально LAN `exp://192.168.x.x:8081`, если тот же Wi‑Fi.
   - **Не** отправлять QR с `expo.dev/go` первым и не называть его «fallback» без явной просьбы.

4. Если Metro не готов: запустить tunnel в фоне, подождать, затем `npm run expo:qr`. Не выдумывать URL.

## Зависимости

- `qrcode` в devDependencies (для `npm run expo:qr`).
- Tunnel требует сеть; без tunnel на телефоне вне LAN используй только tunnel URL.

## Триггеры

`qr`, `QR code`, `expo go`, `протестить`, `tunnel`, `expo:qr`, «не тот qr», «скачивание expo».