package com.privoce.meeting

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import expo.modules.kotlin.Promise

class MeetingAudioService : Service() {
  private var foreground = false
  private var wakeLock: PowerManager.WakeLock? = null
  override fun onBind(intent: Intent?): IBinder? = null
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val id = intent?.getIntExtra("request", 0) ?: 0
    val promise = requests.remove(id)
    try {
      val microphone = intent?.getBooleanExtra("microphone", false) ?: false
      val manager = getSystemService(NotificationManager::class.java)
      manager.createNotificationChannel(NotificationChannel(CHANNEL, "VoceSpace", NotificationManager.IMPORTANCE_LOW))
      val launch = packageManager.getLaunchIntentForPackage(packageName)
      val notification = Notification.Builder(this, CHANNEL)
        .setSmallIcon(android.R.drawable.ic_btn_speak_now)
        .setContentTitle(intent?.getStringExtra("title") ?: "VoceSpace")
        .setContentText(intent?.getStringExtra("text") ?: "")
        .setCategory(Notification.CATEGORY_CALL)
        .setOngoing(true)
        .apply {
          if (launch != null) setContentIntent(PendingIntent.getActivity(this@MeetingAudioService, 0, launch,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        }.build()
      var type = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
      if (microphone && Build.VERSION.SDK_INT >= 30) type = type or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
      if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFICATION, notification, type)
      else startForeground(NOTIFICATION, notification)
      foreground = true
      if (wakeLock == null) {
        wakeLock = (getSystemService(POWER_SERVICE) as PowerManager)
          .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "VoceSpace:MeetingAudio").also { it.acquire() }
      }
      promise?.resolve(null)
    } catch (error: Exception) {
      promise?.reject("BACKGROUND_AUDIO_UNAVAILABLE", error.message, error)
      if (!foreground) stopSelf()
    }
    // A killed process must not restart an empty meeting or capture microphone.
    return START_NOT_STICKY
  }
  override fun onDestroy() {
    wakeLock?.let { if (it.isHeld) it.release() }
    wakeLock = null
    for (promise in requests.values) promise.reject("ROOM_CLOSED", "Meeting stopped", null)
    requests.clear()
    super.onDestroy()
  }
  companion object {
    private const val CHANNEL = "vocespace-meeting"
    private const val NOTIFICATION = 4107
    private var nextId = 0
    private val requests = mutableMapOf<Int, Promise>()
    fun start(context: Context, microphone: Boolean, title: String, text: String, promise: Promise) {
      val id = ++nextId
      requests[id] = promise
      val intent = Intent(context, MeetingAudioService::class.java)
        .putExtra("request", id).putExtra("microphone", microphone).putExtra("title", title).putExtra("text", text)
      try { context.startForegroundService(intent) }
      catch (error: Exception) {
        requests.remove(id)
        promise.reject("BACKGROUND_AUDIO_UNAVAILABLE", error.message, error)
      }
    }
  }
}
