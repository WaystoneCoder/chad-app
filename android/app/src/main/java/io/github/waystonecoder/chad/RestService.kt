package io.github.waystonecoder.chad

import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import androidx.core.app.ServiceCompat

/**
 * Hält die App während der Pause wach. Android 17 lässt nur dann Ton aus dem Hintergrund zu, wenn
 * dieser Dienst lief, seit die App sichtbar war. Deshalb startet er am Beginn der Pause.
 */
class RestService : Service() {
    private val handler = Handler(Looper.getMainLooper())
    private var wake: PowerManager.WakeLock? = null
    private var ding: Ding? = null
    private var lastStart = 0

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        lastStart = startId
        val rest = RestStore.state(this).rest
        // Auch ohne Pause (schon wieder abgebrochen) muss der Dienst einmal in den Vordergrund,
        // sonst beendet Android die App.
        if (!goForeground(rest) || rest == null) {
            halt()
            return START_NOT_STICKY
        }
        if (intent == null) Log.i(TAG, "NEUSTART id=${rest.id}")
        arm(rest)
        return START_STICKY
    }

    private fun goForeground(rest: Rest?) = try {
        ServiceCompat.startForeground(
            this, Notes.ID_ONGOING, Notes.ongoing(this, rest),
            ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE,
        )
        true
    } catch (e: IllegalStateException) {
        Log.w(TAG, "Vordergrund nicht erlaubt: ${e.message}")
        false
    }

    private fun arm(rest: Rest) {
        handler.removeCallbacksAndMessages(null)
        val left = (rest.end - System.currentTimeMillis()).coerceAtLeast(0)

        releaseWake()
        wake = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "chad:pause")
            .apply { acquire(left + 15_000) }

        ding?.release()
        ding = if (rest.sound) Ding(this, rest.duck) else null

        if (rest.notify) for (sec in rest.marks) {
            val wait = left - sec * 1000L
            if (wait >= 0) handler.postDelayed({ Notes.mark(this, rest, sec) }, wait)
        }
        handler.postDelayed({ ding?.duck() }, (left - Ding.LEAD_MS).coerceAtLeast(0))
        handler.postDelayed({ RestTimer.finish(this, rest.id, "dienst") }, left)
    }

    /** Gibt den vorbereiteten Ton ab; wer ihn nimmt, gibt ihn auch frei. */
    fun takeDing(): Ding? = ding.also { ding = null }

    /** Beendet den Dienst, außer es wartet schon ein neuerer Start. */
    fun halt() {
        handler.removeCallbacksAndMessages(null)
        ding?.release()
        ding = null
        releaseWake()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf(lastStart)
    }

    private fun releaseWake() {
        wake?.let { if (it.isHeld) it.release() }
        wake = null
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        ding?.release()
        releaseWake()
        instance = null
        super.onDestroy()
    }

    companion object {
        /** Der laufende Dienst in diesem Prozess. Nur vom Hauptthread aus benutzen. */
        var instance: RestService? = null
            private set
    }
}
