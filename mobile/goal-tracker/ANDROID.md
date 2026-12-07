# Goal Tracker for Android

The app opens the planner from the APK and saves goals on the device. The Coding with Tom links open the website. The app ID is `com.codingwithtom.goaltracker`.

## Build a test APK

Use Node.js 22, JDK 21 and the Android SDK with Platform 35 and Build Tools 34.0.0. Set `JAVA_HOME` to the JDK and `ANDROID_HOME` to the SDK. The first build downloads Gradle and its dependencies.

From the folder with this file, run

```sh
npm ci
npm run apk
```

The test APK is `android/app/build/outputs/apk/debug/app-debug.apk`. Transfer it to your phone and open it, or install it on a connected test device with

```sh
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Android signs debug builds with the local development key. Android updates require the same signing key. Removing the app clears its local planner data.

## Build a release APK

Bump `version` in this package before distributing an update. Use `major.minor.patch` with minor and patch below 100. Run `npm install --package-lock-only` to update the lockfile. Then run

```sh
npm ci
npm run apk:release
```

This produces `android/app/build/outputs/apk/release/app-release-unsigned.apk`. Put the Android SDK Build Tools directory on your PATH. Sign with your release keystore and enter its passwords when prompted.

```sh
apksigner sign --ks /path/to/your-release.jks --ks-key-alias your-alias --out goal-tracker.apk android/app/build/outputs/apk/release/app-release-unsigned.apk
apksigner verify --verbose --print-certs goal-tracker.apk
```

Keep the release key for future updates. On Windows, use `apksigner.bat`. Android Studio can also create a key and sign the APK using **Build > Generate Signed Bundle / APK** after `npm run android:sync`.

## Where the files come from

The same scripts accept either project layout.

| Layout | Planner entry point |
| --- | --- |
| Standalone project | `web/index.html` |
| Site repo with this package in `mobile/goal-tracker/` | `public/goal-tracker/view.html` |

The build copies static web assets to `dist/mobile/`, names the entry point `index.html`, and syncs them into the Android app. PHP stays on the web server. The native `android/` project is generated from the pinned Capacitor version. Keep custom launcher and theme resources in `android-assets/`.
