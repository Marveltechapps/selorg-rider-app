package com.selorgriderapp

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.load
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.soloader.SoLoader

class MainApplication : Application(), ReactApplication {

  override val reactNativeHost: ReactNativeHost =
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
              // Packages that cannot be autolinked yet can be added manually here.
            }

        override fun getJSMainModuleName(): String = "index"

        override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG

        override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        override val isHermesEnabled: Boolean = BuildConfig.IS_HERMES_ENABLED
      }

  override val reactHost: ReactHost
    get() = getDefaultReactHost(applicationContext, reactNativeHost)

  override fun onCreate() {
    super.onCreate()
    SoLoader.init(this, false)
    if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
      load()
    }
    createOrderAlertNotificationChannel()
  }

  /**
   * Creates the high-importance order-alert notification channel.
   *
   * IMPORTANT: Once a channel is created its sound cannot be changed without
   * the user clearing app data. The channel ID "selorg_order_alerts" is
   * referenced in AndroidManifest.xml as the FCM default channel.
   *
   * Audio file must be present at:
   *   android/app/src/main/res/raw/order_alert.wav
   * The URI below is extension-less on purpose — Android resolves raw
   * resources by name, so the file may be .wav, .mp3 or .ogg.
   */
  private fun createOrderAlertNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return

    val channelId = "selorg_order_alerts"
    val manager = getSystemService(NotificationManager::class.java) ?: return

    // Skip if already created so the sound setting is not silently reset.
    if (manager.getNotificationChannel(channelId) != null) return

    val audioAttributes = AudioAttributes.Builder()
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
      .build()

    val soundUri = Uri.parse(
      "android.resource://${applicationContext.packageName}/raw/order_alert"
    )

    val channel = NotificationChannel(
      channelId,
      "Order Alerts",
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "High-priority notifications for incoming delivery orders"
      enableVibration(true)
      vibrationPattern = longArrayOf(0, 400, 200, 400, 200, 400)
      setSound(soundUri, audioAttributes)
      // Lock screen visibility: show notification content
      lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
    }

    manager.createNotificationChannel(channel)
  }
}
