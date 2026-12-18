# Android-приложение «БеларусьГид» (APK / Android Studio)

Папка `android/` содержит полноценный нативный Kotlin-проект для Android Studio (Android 7.0 – 15, API 24–35) со встроенными офлайн-ресурсами.

## Что уже настроено в проекте
- **Офлайн-запуск через `WebViewAssetLoader`**: весь сайт, 19 архивных фото, все 6 сгенерированных открыток из `postcards/`, аудиогид и 3D-зубр открываются прямо из встроенных `assets/www/` без интернета.
- **Усиленная защита WebView и сети**: только HTTPS (`network_security_config.xml`), запрет `file://` и смешанного контента, отключён бэкап данных (`allowBackup="false"`), проверка доверенного домена для GPS/микрофона/моста загрузок и строгая отмена при ошибках SSL.
- **Живой GPS, камера и микрофон**: нативные runtime-разрешения `ACCESS_FINE_LOCATION`, `CAMERA`, `RECORD_AUDIO`.
- **Скачивание и отправка**: открытки, паспорта, грамоты и `.gpx` маршруты сохраняются с точными именами в папку «Загрузки», а кнопка «Поделиться» открывает системное меню Android с изображением.

## Два способа получить готовый `.apk`

### Способ 1 — локально в Android Studio
1. Установите **Android Studio** (или Android SDK + JDK 17).
2. Перед сборкой при необходимости обновите офлайн-копию сайта в корне проекта:
   ```bash
   npm run android:sync
   ```
3. Откройте папку `android/` в Android Studio (**File → Open**).
4. Дождитесь Gradle Sync и нажмите **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. Готовый `.apk` появится в `android/app/build/outputs/apk/debug/app-debug.apk`.

### Способ 2 — автоматически через GitHub Actions
При отправке проекта в репозиторий GitHub (ветка `main` или `master`) workflow `.github/workflows/build-android-apk.yml` сам синхронизирует ресурсы, соберёт `app-debug.apk` на облачном сервере и приложит файл во вкладке **Actions → Artifacts**.
