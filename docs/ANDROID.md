# Android guide

[← Back to the README](../README.md)

## Android app (APK)

The site is wrapped as a native app with **Capacitor** (`capacitor.config.ts`: id `app.kiroku.notebook`, name `Kiroku`, web dir `dist`). Your data stays on the phone, inside the app's WebView storage. Searching and loading anime still need internet.

### Requirements (one time)

- **Android Studio**, which installs the Android SDK. Set `ANDROID_SDK_ROOT` (or `ANDROID_HOME`) to the SDK path, for example `%LOCALAPPDATA%\Android\Sdk`.
- **JDK 21** (`JAVA_HOME`).

### Build a debug APK

```bash
npm run android:apk
```

This runs `npm run build`, then `cap sync android` (copies `dist/` and the plugins), then `gradlew assembleDebug` in `android/`. The output is:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

The first Gradle build downloads dependencies and takes a few minutes. Later builds take under a minute.

### Install on a phone

- Copy the APK over (USB, Drive or email), open it, and allow "install unknown apps" for the app you opened it from.
- Or, with USB debugging on, run `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.
- **Updating:** install the new APK _over_ the old one. Your data is kept. Uninstalling first deletes it, so Export a backup first if you need to.

### Release builds: `npm run release`

```bash
npm run release            # 1.3.0 → 1.3.1
npm run release -- minor   # 1.3.0 → 1.4.0
npm run release -- major   # 1.3.0 → 2.0.0
npm run release -- none    # rebuild the current version
```

`scripts/release.mjs` does the following:

1. Bumps the version in `package.json` and `android/app/build.gradle` (`versionName` plus `versionCode + 1`).
2. Runs `npm run check`.
3. Builds the site and runs `cap sync`.
4. Runs `gradlew assembleRelease`, signed with your release key.
5. Verifies the signature with `apksigner`.
6. Copies the result to `releases/kiroku-<version>-release.apk` and prints its SHA-256.

If the environment variable `KIROKU_DRIVE_DIR` points to a Google Drive for desktop folder (for example `G:\My Drive\Kiroku`), the APK is copied there too.

**The signing key** (`android/keystore/kiroku-release.jks` + `android/keystore.properties`, which holds the password) is git-ignored on purpose. **Back up both files somewhere private** (for example an encrypted USB drive or a password manager's file vault). Every future update must be signed with the same key: if it's lost, the phone won't accept updates, and you'd have to uninstall, which wipes the app's data unless you have a backup.

**Moving from the debug app to the release app (once):** the release APK is signed with a different key than the old debug builds, so Android won't install it over them.

1. In the old app, go to **Backup → Save a backup** and keep the file somewhere safe.
2. Uninstall the old Kiroku.
3. Install `kiroku-<version>-release.apk`.
4. Go to **Backup → Restore**.

From then on, every release installs over the previous one and keeps your data.

### Release / signed APK by hand (optional, for the Play Store)

`npm run release` already produces a signed APK. For the Play Store you'd need an App Bundle: open the project with `npm run android:open`, then **Build → Generate Signed App Bundle** with the same keystore. **Keep the keystore safe**, because updates must be signed with the same key. Don't commit it.

### Native details

- **Icons and splash screens:** generated from `assets/` (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`, `splash-dark.png`). To regenerate:
  ```bash
  npx capacitor-assets generate --android --iconBackgroundColor "#f7f4ee" --iconBackgroundColorDark "#14120f" --splashBackgroundColor "#f7f4ee" --splashBackgroundColorDark "#14120f"
  ```
- **Notification icon:** `android/app/src/main/res/drawable/ic_stat_kiroku.xml`, a vector that must be white on transparent.
- **Edge-to-edge:** `viewport-fit=cover` in `index.html`. Capacitor injects `--safe-area-inset-*`, which `.safe-top` and `.safe-bottom` use.
- **Permissions:** notifications (asked when you turn on alerts), exact alarms and boot-completed come from the Local Notifications plugin's manifest.
- After changing **native** config or adding a plugin, run `npm run android:sync`. After changing **web** code only, `npm run android:apk` is enough.
