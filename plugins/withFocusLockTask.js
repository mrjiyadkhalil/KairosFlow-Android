const fs = require("fs");
const path = require("path");
const {
  withDangerousMod,
  withMainApplication,
} = require("expo/config-plugins");

const PACKAGE_NAME = "me.mrjiyadkhalil.kairosflow";
const PACKAGE_DIR = PACKAGE_NAME.replace(/\./g, "/");

const FOCUS_LOCK_MODULE_KT = `package ${PACKAGE_NAME}

import android.app.ActivityManager
import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import kotlin.math.abs

class FocusLockModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val mainHandler = Handler(Looper.getMainLooper())
  private var overlayView: View? = null
  private var overlayParams: WindowManager.LayoutParams? = null
  private var overlayTickRunnable: Runnable? = null

  override fun getName(): String = "FocusLockModule"

  override fun invalidate() {
    super.invalidate()
    removeOverlayInternal()
  }

  private fun dp(value: Float): Int {
    return TypedValue.applyDimension(
      TypedValue.COMPLEX_UNIT_DIP,
      value,
      reactApplicationContext.resources.displayMetrics
    ).toInt()
  }

  private fun parseColorSafe(hex: String, fallback: Int): Int {
    return try {
      Color.parseColor(hex)
    } catch (_: Throwable) {
      fallback
    }
  }

  private fun formatRemaining(seconds: Long, hideSeconds: Boolean): String {
    val safe = seconds.coerceAtLeast(0L)
    val mins = safe / 60L
    val secs = safe % 60L
    if (hideSeconds && safe >= 60L) {
      return "\${mins}m"
    }
    val mm = mins.toString().padStart(2, '0')
    val ss = secs.toString().padStart(2, '0')
    return "\$mm:\$ss"
  }

  private fun removeOverlayInternal() {
    mainHandler.post {
      overlayTickRunnable?.let { mainHandler.removeCallbacks(it) }
      overlayTickRunnable = null
      val view = overlayView
      overlayView = null
      overlayParams = null
      if (view != null) {
        try {
          val wm = reactApplicationContext.getSystemService(Context.WINDOW_SERVICE) as? WindowManager
          wm?.removeViewImmediate(view)
        } catch (_: Throwable) {
          // Ignore if already detached
        }
      }
    }
  }

  @ReactMethod
  fun startLockTask(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      try {
        val am = activity.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        val alreadyLocked = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
          am?.lockTaskModeState != ActivityManager.LOCK_TASK_MODE_NONE
        } else {
          false
        }
        if (!alreadyLocked) {
          activity.startLockTask()
        }
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun stopLockTask(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      try {
        activity.stopLockTask()
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun isLockTaskActive(promise: Promise) {
    try {
      val am = reactApplicationContext.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
      val active = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        am?.lockTaskModeState != ActivityManager.LOCK_TASK_MODE_NONE
      } else {
        false
      }
      promise.resolve(active)
    } catch (_: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun enterImmersive(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      try {
        val window = activity.window
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior =
          WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = (
          View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            or View.SYSTEM_UI_FLAG_FULLSCREEN
            or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        )
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun exitImmersive(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      try {
        val window = activity.window
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.show(WindowInsetsCompat.Type.systemBars())
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_VISIBLE
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun canScheduleExactAlarms(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val alarmManager = reactApplicationContext.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
        promise.resolve(alarmManager?.canScheduleExactAlarms() ?: true)
      } else {
        promise.resolve(true)
      }
    } catch (_: Throwable) {
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun openExactAlarmSettings(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
          data = Uri.parse("package:" + reactApplicationContext.packageName)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(intent)
        promise.resolve(true)
      } else {
        promise.resolve(true)
      }
    } catch (_: Throwable) {
      try {
        val fallback = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
          data = Uri.parse("package:" + reactApplicationContext.packageName)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(fallback)
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun isIgnoringBatteryOptimizations(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val pm = reactApplicationContext.getSystemService(Context.POWER_SERVICE) as? PowerManager
        promise.resolve(pm?.isIgnoringBatteryOptimizations(reactApplicationContext.packageName) ?: false)
      } else {
        promise.resolve(true)
      }
    } catch (_: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun requestIgnoreBatteryOptimizations(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
          data = Uri.parse("package:" + reactApplicationContext.packageName)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(intent)
        promise.resolve(true)
      } else {
        promise.resolve(true)
      }
    } catch (_: Throwable) {
      try {
        val fallback = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(fallback)
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun hasDndAccess(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val nm = reactApplicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        promise.resolve(nm?.isNotificationPolicyAccessGranted ?: false)
      } else {
        promise.resolve(true)
      }
    } catch (_: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun openDndSettings(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val intent = Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(intent)
        promise.resolve(true)
      } else {
        promise.resolve(true)
      }
    } catch (_: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun setDndEnabled(enabled: Boolean, promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val nm = reactApplicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        if (nm != null && nm.isNotificationPolicyAccessGranted) {
          nm.setInterruptionFilter(
            if (enabled) NotificationManager.INTERRUPTION_FILTER_PRIORITY
            else NotificationManager.INTERRUPTION_FILTER_ALL
          )
          promise.resolve(true)
          return
        }
      }
      promise.resolve(false)
    } catch (_: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun openSecuritySettings(promise: Promise) {
    try {
      val intent = Intent(Settings.ACTION_SECURITY_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (_: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun canDrawOverlays(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        promise.resolve(Settings.canDrawOverlays(reactApplicationContext))
      } else {
        promise.resolve(true)
      }
    } catch (_: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun openOverlaySettings(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val intent = Intent(
          Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
          Uri.parse("package:" + reactApplicationContext.packageName)
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(intent)
        promise.resolve(true)
      } else {
        promise.resolve(true)
      }
    } catch (_: Throwable) {
      try {
        val fallback = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
          data = Uri.parse("package:" + reactApplicationContext.packageName)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(fallback)
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun setKeepScreenOn(enabled: Boolean, promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.resolve(false)
      return
    }
    activity.runOnUiThread {
      try {
        if (enabled) {
          activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
          activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
        promise.resolve(true)
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun showFloatingTimer(
    endTimeMs: Double,
    labelText: String,
    accentHex: String,
    bgHex: String,
    textHex: String,
    hideSeconds: Boolean,
    promise: Promise
  ) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
        !Settings.canDrawOverlays(reactApplicationContext)
      ) {
        promise.resolve(false)
        return
      }

      val targetEndMs = endTimeMs.toLong()
      val accentColor = parseColorSafe(accentHex, Color.parseColor("#c9a26b"))
      val bgColor = parseColorSafe(bgHex, Color.parseColor("#1b1a17"))
      val textColor = parseColorSafe(textHex, Color.parseColor("#eae6df"))
      val borderColor = Color.argb(
        160,
        Color.red(accentColor),
        Color.green(accentColor),
        Color.blue(accentColor)
      )

      mainHandler.post {
        try {
          overlayTickRunnable?.let { mainHandler.removeCallbacks(it) }
          overlayTickRunnable = null
          val existing = overlayView
          if (existing != null) {
            try {
              val oldWm = reactApplicationContext.getSystemService(Context.WINDOW_SERVICE) as? WindowManager
              oldWm?.removeViewImmediate(existing)
            } catch (_: Throwable) {}
            overlayView = null
          }

          val wm = reactApplicationContext.getSystemService(Context.WINDOW_SERVICE) as? WindowManager
          if (wm == null) {
            promise.resolve(false)
            return@post
          }

          val container = LinearLayout(reactApplicationContext).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(14f), dp(9f), dp(14f), dp(9f))
            background = GradientDrawable().apply {
              shape = GradientDrawable.RECTANGLE
              cornerRadius = dp(999f).toFloat()
              setColor(bgColor)
              setStroke(dp(1.5f), borderColor)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
              elevation = dp(10f).toFloat()
            }
          }

          val dot = View(reactApplicationContext).apply {
            background = GradientDrawable().apply {
              shape = GradientDrawable.OVAL
              setColor(accentColor)
            }
          }
          val dotParams = LinearLayout.LayoutParams(dp(8f), dp(8f)).apply {
            marginEnd = dp(8f)
          }
          container.addView(dot, dotParams)

          val initialRemaining = ((targetEndMs - System.currentTimeMillis() + 999L) / 1000L).coerceAtLeast(0L)
          val timeView = TextView(reactApplicationContext).apply {
            text = formatRemaining(initialRemaining, hideSeconds)
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            setTypeface(Typeface.MONOSPACE, Typeface.BOLD)
          }
          container.addView(timeView)

          if (labelText.isNotBlank()) {
            val labelView = TextView(reactApplicationContext).apply {
              text = " · " + labelText.uppercase()
              setTextColor(accentColor)
              setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
              setTypeface(Typeface.DEFAULT_BOLD)
            }
            container.addView(labelView)
          }

          val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
          } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
          }

          val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
              WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
          ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = dp(16f)
            y = dp(96f)
          }

          var initialX = 0
          var initialY = 0
          var initialTouchX = 0f
          var initialTouchY = 0f
          var moved = false
          val touchSlop = dp(8f)

          container.setOnTouchListener { _, event ->
            when (event.action) {
              MotionEvent.ACTION_DOWN -> {
                initialX = params.x
                initialY = params.y
                initialTouchX = event.rawX
                initialTouchY = event.rawY
                moved = false
                true
              }
              MotionEvent.ACTION_MOVE -> {
                val dx = (event.rawX - initialTouchX).toInt()
                val dy = (event.rawY - initialTouchY).toInt()
                if (abs(dx) > touchSlop || abs(dy) > touchSlop) {
                  moved = true
                }
                params.x = initialX + dx
                params.y = initialY + dy
                try {
                  wm.updateViewLayout(container, params)
                } catch (_: Throwable) {}
                true
              }
              MotionEvent.ACTION_UP -> {
                if (!moved) {
                  try {
                    val launchIntent = reactApplicationContext.packageManager
                      .getLaunchIntentForPackage(reactApplicationContext.packageName)
                    if (launchIntent != null) {
                      launchIntent.addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK or
                          Intent.FLAG_ACTIVITY_SINGLE_TOP or
                          Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
                      )
                      reactApplicationContext.startActivity(launchIntent)
                    }
                  } catch (_: Throwable) {}
                }
                true
              }
              else -> false
            }
          }

          wm.addView(container, params)
          overlayView = container
          overlayParams = params

          val ticker = object : Runnable {
            override fun run() {
              if (overlayView == null) return
              val rem = ((targetEndMs - System.currentTimeMillis() + 999L) / 1000L).coerceAtLeast(0L)
              timeView.text = formatRemaining(rem, hideSeconds)
              if (rem > 0L) {
                mainHandler.postDelayed(this, 500L)
              }
            }
          }
          overlayTickRunnable = ticker
          mainHandler.postDelayed(ticker, 500L)
          promise.resolve(true)
        } catch (_: Throwable) {
          promise.resolve(false)
        }
      }
    } catch (_: Throwable) {
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun hideFloatingTimer(promise: Promise) {
    removeOverlayInternal()
    promise.resolve(true)
  }
}
`;

const FOCUS_LOCK_PACKAGE_KT = `package ${PACKAGE_NAME}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class FocusLockPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(FocusLockModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

function withFocusLockTask(config) {
  config = withDangerousMod(config, [
    "android",
    async (cfg) => {
      const targetDir = path.join(
        cfg.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
        "java",
        PACKAGE_DIR
      );
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(
        path.join(targetDir, "FocusLockModule.kt"),
        FOCUS_LOCK_MODULE_KT,
        "utf8"
      );
      fs.writeFileSync(
        path.join(targetDir, "FocusLockPackage.kt"),
        FOCUS_LOCK_PACKAGE_KT,
        "utf8"
      );
      return cfg;
    },
  ]);

  config = withMainApplication(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes("FocusLockPackage()")) {
      contents = contents.replace(
        /(PackageList\(this\)\.packages\.apply\s*\{)/,
        `$1\n              add(FocusLockPackage())`
      );
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

  return config;
}

module.exports = withFocusLockTask;
