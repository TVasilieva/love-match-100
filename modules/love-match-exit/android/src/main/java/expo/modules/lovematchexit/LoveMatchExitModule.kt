package expo.modules.lovematchexit

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LoveMatchExitModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LoveMatchExit")

    Function("exit") {
      val activity = appContext.currentActivity ?: return@Function null
      activity.runOnUiThread {
        activity.finishAndRemoveTask()
      }
    }
  }
}
