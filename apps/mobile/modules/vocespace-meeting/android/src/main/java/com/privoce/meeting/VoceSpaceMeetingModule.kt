package com.privoce.meeting

import android.content.Intent
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VoceSpaceMeetingModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VoceSpaceMeeting")
    AsyncFunction("startAudio") { microphone: Boolean, title: String, text: String, promise: Promise ->
      val context = appContext.reactContext
      if (context == null) promise.reject("ROOM_CLOSED", "Application unavailable", null)
      else MeetingAudioService.start(context, microphone, title, text, promise)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("stopAudio") {
      appContext.reactContext?.stopService(Intent(appContext.reactContext, MeetingAudioService::class.java))
    }.runOnQueue(Queues.MAIN)
    OnDestroy {
      appContext.reactContext?.stopService(Intent(appContext.reactContext, MeetingAudioService::class.java))
    }
  }
}
