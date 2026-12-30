# KairosFlow Android App — Master Setup Prompt

> Copy and paste the prompt below into a **new chat** opened inside `D:\Coding-Cosmos\KairosFlow-Android`.

---

## Prompt to Copy

```markdown
I want to build a native Android app for my existing Pomodoro & study tracker web app **KairosFlow** (web codebase is located at `D:\Coding-Cosmos\Pomodoro`, live site: `https://mrjiyadkhalil.me`).

Please set up this new standalone Android repository here in `D:\Coding-Cosmos\KairosFlow-Android` using **Expo (React Native)** with the following requirements:

### 1. Project & Git Setup
- Initialize a clean **Expo (React Native)** project in this folder (note: `START_PROMPT.md` is already here, so scaffold safely without failing on non-empty directory, or scaffold and merge cleanly).
- Initialize a fresh **Git repository** (`git init`) with a clean `.gitignore`.
- Inspect `D:\Coding-Cosmos\Pomodoro` (read-only) to match:
  - Branding: **KairosFlow**, dark theme (`#050505` / `#121210`), clean minimalist aesthetic.
  - Core features: Pomodoro timer (with reliable background/notification support & local sound/vibration), session intention, ambient sounds, daily/weekly focus stats & analytics, goal tracker, and offline-first local storage.
  - Auth & Sync: Same **Clerk** (`@clerk/clerk-expo`) and **Firebase Firestore** data schema as `D:\Coding-Cosmos\Pomodoro` (read `src/lib/firebase.js`, `src/lib/productivityStorage.js`, `src/lib/sessionData.js`, etc. to match collection/document structures). Use `.env` / `EXPO_PUBLIC_*` variables (never hardcode secrets).
  - **Mobile Login Flow (Clerk Expo):**
    - Support **Google Sign-In** (via Clerk `useSSO` with `expo-web-browser` / Chrome Custom Tab so the user can pick their phone's Google account and return to the app automatically — no complex Play Store setup needed; optionally note how to upgrade to native Google One-Tap later) AND **Email + Password / Email OTP** natively inside the app.
    - Persist the Clerk session token securely using `expo-secure-store` so the user only logs in once.
    - Also allow using the Pomodoro timer offline / as a guest and syncing with Firebase once signed in.

### 2. Strict APK Size Optimization (Target: ~18–25 MB, strictly under 50 MB)
I will NOT publish to Google Play Store right now; I will distribute direct `.apk` files via GitHub Releases and my website's `/download` page. Therefore, configure **release APK size optimization from day one**:
- Install and configure `expo-build-properties` in `app.json` / `app.config.js`:
  - `android.enableProguardInReleaseBuilds: true`
  - `android.enableShrinkResourcesInReleaseBuilds: true`
  - `android.useLegacyPackaging: true` (compresses `.so` native libraries inside the APK)
- Configure Android Gradle (via config plugin or `gradle.properties` patch during prebuild) to:
  - Build **ABI-specific APKs** targeting `arm64-v8a` (primary, for 98%+ modern phones) and optionally `armeabi-v7a` — **exclude `x86` and `x86_64`** from release builds.
  - Limit `resConfigs` to `"en", "bn"` to strip unused dependency locales.
- Keep Hermes enabled, avoid bloated dependencies, use WebP for images, and lightweight `.mp3`/`.ogg` (or on-demand download) for ambient sounds.

### 3. Free Automated APK Build via GitHub Actions (No EAS Cloud)
Create `.github/workflows/build-android-apk.yml` that builds a **signed Release `.apk`** completely free on GitHub's `ubuntu-latest` runner (without using Expo's EAS Cloud):
- Triggers on pushing version tags (`v*`) and manual `workflow_dispatch`.
- Sets up Node.js, Java 17, and Android SDK.
- Runs `npm ci`, then `npx expo prebuild --platform android --clean`.
- Decodes my Android release Keystore from GitHub Secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and configures release signing.
- Runs `./gradlew assembleRelease` to produce the optimized, signed `.apk` (e.g., `KairosFlow-arm64-v8a.apk`).
- Uploads the APK as a workflow artifact AND automatically attaches it to a **GitHub Release** when triggered by a tag.
- Also provide the exact one-line `keytool` command to generate my `.jks` keystore and convert it to Base64 for GitHub Secrets.

### 4. Step-by-Step Execution
Start by:
1. Scaffolding the Expo project + size optimization config (`app.json` + custom config plugin if needed).
2. Creating `.github/workflows/build-android-apk.yml` and a short `BUILD_AND_RELEASE.md` with keystore & GitHub Secrets instructions.
3. Inspecting `D:\Coding-Cosmos\Pomodoro` to outline the exact shared Firebase/Clerk integration plan before building the screens.
```
