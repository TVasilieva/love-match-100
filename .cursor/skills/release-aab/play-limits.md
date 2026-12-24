# Play / store copy limits (Android)

Love Match 100, русская карточка по умолчанию: `docs/store-metadata/ru.md`.

| Play field | Max chars | Notes |
| --- | --- | --- |
| Release name | ~50 practical | `1.0.0 (build N)` style |
| Release notes (internal) | **500** | Bullets + footer build line |
| Short description | **80** | Promo in ru.md; **не** в пакете release-aab (только справка) |
| Full description | **4000** | Description in ru.md; **не** в пакете release-aab |
| App name | **30** | Love Match 100 |

Package: `app.lovematch100` from `app.json`.

Internal track uses AAB from profile `internal`, not `preview` (APK).