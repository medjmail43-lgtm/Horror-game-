# THE LAST SHIFT — Android Capacitor Build & APK Pipeline

This project packages the offline Three.js / WebGL horror game into a native Android APK using **Capacitor** and **GitHub Actions**.

## Build Android APK via GitHub Actions (Recommended)

1. Push this repository to GitHub.
2. Open the **Actions** tab in your GitHub repository.
3. Select the **Build Android APK** workflow (`.github/workflows/build.yml`).
4. Click **Run workflow** (`workflow_dispatch`).
5. Once the workflow completes, open the workflow run summary and download the **`the-last-shift-debug-apk`** artifact containing `app-debug.apk`.
6. Transfer `app-debug.apk` to your Android 11+ device, enable installation from unknown sources, and install.

## Local Capacitor Build (Optional)

Requires Node.js 20+, Java 17, and Android Studio / Android SDK:

```bash
npm install
npm run build
npm install --no-save @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

The debug APK will be generated at:
`android/app/build/outputs/apk/debug/app-debug.apk`

## Android Configuration Notes

- **Package ID:** `com.facility09.thelastshift`
- **Orientation:** Forced Landscape inside AndroidManifest during CI packaging
- **Offline Operation:** All textures, 3D geometries, and audio assets are generated locally in the bundle with zero remote network requirements.
