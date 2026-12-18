# Релиз (тест / Play)

Перед каждой загрузкой AAB:

- [ ] В [`app.json`](../app.json): `expo.version` = **`1.0.0 (N)`** (то же, что в Play и внизу профиля)
- [ ] `expo.android.versionCode` = **N** (монотонно вверх)
- [ ] В Play Console: **название выпуска** = то же, что `version`
- [ ] `npx tsc --noEmit`
- [ ] `eas build -p android --profile internal`

Тестеры сравнивают номер в **Профиль → внизу** и в Play / «О приложении» на телефоне.