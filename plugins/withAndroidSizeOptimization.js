const { withAppBuildGradle, withGradleProperties } = require("expo/config-plugins");

/**
 * Custom Expo Config Plugin for KairosFlow Android release optimization:
 * 1. Restricts reactNativeArchitectures in gradle.properties to arm64-v8a & armeabi-v7a (excludes x86/x86_64).
 * 2. Configures ABI splits in android/app/build.gradle to emit separate arm64-v8a & armeabi-v7a APKs (no universalApk).
 * 3. Restricts Android resources to "en" and "bn" via resConfigs to strip unused dependency locales.
 * 4. Configures release signing from environment variables (used by GitHub Actions CI) with safe fallback.
 */
function withAndroidSizeOptimization(config) {
  // 1. Patch gradle.properties: restrict architectures & ensure Hermes + R8/shrinker properties
  config = withGradleProperties(config, (cfg) => {
    const upsertProp = (key, value) => {
      const existing = cfg.modResults.find(
        (item) => item.type === "property" && item.key === key
      );
      if (existing) {
        existing.value = value;
      } else {
        cfg.modResults.push({ type: "property", key, value });
      }
    };

    upsertProp("reactNativeArchitectures", "arm64-v8a,armeabi-v7a");
    upsertProp("hermesEnabled", "true");
    upsertProp("android.enablePngCrunchInReleaseBuilds", "true");

    return cfg;
  });

  // 2. Patch android/app/build.gradle
  config = withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== "groovy") {
      throw new Error(
        "withAndroidSizeOptimization expects Groovy android/app/build.gradle"
      );
    }

    let contents = cfg.modResults.contents;

    // 2a. Add resConfigs "en", "bn" inside defaultConfig
    if (!contents.includes('resConfigs "en", "bn"')) {
      contents = contents.replace(
        /(defaultConfig\s*\{)/,
        `$1\n        resConfigs "en", "bn"`
      );
    }

    // 2b. Configure ABI splits inside android { ... }
    if (!contents.includes("KairosFlow ABI splits")) {
      const abiSplitsBlock = `
    // KairosFlow ABI splits — produce lean per-ABI APKs (excludes x86/x86_64)
    splits {
        abi {
            reset()
            enable true
            universalApk false
            include "arm64-v8a", "armeabi-v7a"
        }
    }
`;
      contents = contents.replace(/(android\s*\{)/, `$1${abiSplitsBlock}`);
    }

    // 2c. Add release signingConfig reading from CI environment variables
    if (!contents.includes("KairosFlow release signing")) {
      const releaseSigningBlock = `
        // KairosFlow release signing (populated via GitHub Actions Secrets / env vars)
        release {
            if (System.getenv("ANDROID_KEYSTORE_PATH")) {
                storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
`;
      contents = contents.replace(
        /(signingConfigs\s*\{)/,
        `$1${releaseSigningBlock}`
      );
    }

    // 2d. Point release buildType to release signingConfig when keystore env is present
    if (!contents.includes("System.getenv(\"ANDROID_KEYSTORE_PATH\") ? signingConfigs.release")) {
      contents = contents.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
        `$1signingConfig System.getenv("ANDROID_KEYSTORE_PATH") ? signingConfigs.release : signingConfigs.debug`
      );
    }

    cfg.modResults.contents = contents;
    return cfg;
  });

  return config;
}

module.exports = withAndroidSizeOptimization;
