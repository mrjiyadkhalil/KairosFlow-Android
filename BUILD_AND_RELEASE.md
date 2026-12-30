# KairosFlow Android — Build & Release Guide

This repository builds signed, size-optimized Android `.apk` files **100% free** using GitHub Actions (`ubuntu-latest`) — no Expo EAS Cloud required.

---

## 1. Generate Your Android Release Keystore (One-Time Setup)

Run this single command (requires Java JDK `keytool` in your PATH) to generate `kairosflow-release.jks` **outside** the git repo (never commit `.jks` files!):

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore ../kairosflow-release.jks -alias kairosflow -keyalg RSA -keysize 2048 -validity 10000
```

> Remember the **keystore password**, **key alias** (`kairosflow`), and **key password** you enter. Keep a safe backup of `kairosflow-release.jks` — if you lose it, existing users won't be able to install future updates over their current app without uninstalling first.

---

## 2. Convert Keystore to Base64 for GitHub Secrets

### Windows (PowerShell)
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("..\kairosflow-release.jks")) | Set-Clipboard
```
*(The Base64 string is now copied to your clipboard!)*

### macOS / Linux
```bash
base64 -w 0 ../kairosflow-release.jks
```

---

## 3. Add GitHub Repository Secrets

Go to your GitHub repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, and add:

### Android Signing Secrets
| Secret Name | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Base64 output from Step 2 |
| `ANDROID_KEYSTORE_PASSWORD` | Your keystore password |
| `ANDROID_KEY_ALIAS` | `kairosflow` (or whatever alias you used) |
| `ANDROID_KEY_PASSWORD` | Your key password |

### App Runtime Environment Secrets (Shared with Web `KairosFlow`)
| Secret Name | Value |
|---|---|
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Same `pk_live_...` / `pk_test_...` key as `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Same as `NEXT_PUBLIC_FIREBASE_API_KEY` |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Same as `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Same as `NEXT_PUBLIC_FIREBASE_PROJECT_ID` |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Same as `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Same as `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Same as `NEXT_PUBLIC_FIREBASE_APP_ID` |

---

## 4. Triggering a Release Build

### Option A — Automated GitHub Release (Recommended)
Push a version tag starting with `v`:

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions will:
1. Run `npx expo prebuild --platform android --clean`
2. Apply size optimizations (`arm64-v8a` & `armeabi-v7a` ABI splits, R8/ProGuard minification, resource shrinking, `.so` compression via `useLegacyPackaging`, `en`/`bn` locale filtering)
3. Sign with your release keystore
4. Publish a **GitHub Release** with `KairosFlow-arm64-v8a.apk` (primary, ~18–25 MB) and `KairosFlow-armeabi-v7a.apk` attached!

### Option B — Manual Test Build
Go to **Actions** → **Build Android Release APK** → **Run workflow**. Download the APKs from the workflow run's **Artifacts** section.

---

## 5. Local Development Setup

1. Copy `.env.example` to `.env` and fill in your Clerk + Firebase keys.
2. Start Expo:
   ```bash
   npx expo start
   ```
