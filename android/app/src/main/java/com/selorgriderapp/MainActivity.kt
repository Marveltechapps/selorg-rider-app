package com.selorgriderapp

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component. Set per brand flavor in build.gradle (Selorg:
   * "SelorgRiderApp", unchanged); the JS bundle registers its own brand's name,
   * so a bundle of the other brand cannot start.
   */
  override fun getMainComponentName(): String = BuildConfig.RN_MAIN_COMPONENT

  override fun onCreate(savedInstanceState: Bundle?) {
    // Avoid react-native-screens fragment restore crashes after process death / reload.
    super.onCreate(null)
  }

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
