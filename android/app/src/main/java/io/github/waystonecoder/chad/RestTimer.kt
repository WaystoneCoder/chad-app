package io.github.waystonecoder.chad

import android.app.ActivityManager
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibratorManager
import android.util.Log

const val TAG = "ChadRest"

/**
 * Beginn, Ende und Abbruch einer Pause. Alle Aufrufe kommen vom Hauptthread.
 *
 * Zwei Wege führen zum Ende: der Dienst und der Wecker. Der erste gewinnt ([RestStore.take]).
 */
object RestTimer {

    /** Nur aufrufen, solange die App sichtbar ist: Sonst darf der Dienst am Ende keinen Ton spielen. */
    fun set(c: Context, rest: Rest) {
        RestStore.set(c, rest)
        Notes.cancel(c, Notes.ID_MARK)
        Notes.cancel(c, Notes.ID_DONE)
        val alarm = AlarmManager.AlarmClockInfo(rest.end, Notes.openApp(c))
        c.getSystemService(AlarmManager::class.java).setAlarmClock(alarm, alarmIntent(c, rest.id))
        try {
            c.startForegroundService(Intent(c, RestService::class.java))
        } catch (e: IllegalStateException) {
            Log.w(TAG, "Dienst nicht erlaubt, nur Wecker: ${e.message}")
        }
        Log.i(TAG, "START id=${rest.id} soll=${rest.end}")
    }

    /** Abbruch ohne Ton. Eine fremde [id] bleibt wirkungslos. */
    fun clear(c: Context, id: String?): Boolean {
        val rest = RestStore.take(c, id) ?: return false
        cancelAlarm(c)
        Notes.cancel(c, Notes.ID_MARK)
        RestService.instance?.halt()
        Log.i(TAG, "ABBRUCH id=${rest.id}")
        return true
    }

    /** Pausenende. [done] läuft, wenn der Ton zu Ende ist. */
    fun finish(c: Context, id: String?, via: String, done: () -> Unit = {}) {
        val rest = RestStore.take(c, id)
        if (rest == null) {
            Log.i(TAG, "ZWEITER id=$id via=$via")
            done()
            return
        }
        cancelAlarm(c)
        val service = RestService.instance
        val end = {
            if (RestStore.current(c) == null) service?.halt()
            done()
        }
        val ding = if (rest.sound) service?.takeDing() ?: Ding(c, rest.duck) else null
        val played = ding?.play(end) ?: false
        val at = System.currentTimeMillis()
        if (rest.vibrate) vibrate(c)

        // Verweigert Android uns den Ton, spielt ihn das System über den Ersatzkanal.
        val backup = rest.sound && !played
        Notes.cancel(c, Notes.ID_MARK)
        if (rest.notify || backup) Notes.done(c, rest, backup)

        val tone = if (!rest.sound) "aus" else if (played) "medien" else "ersatzkanal"
        Log.i(TAG, "ENDE id=${rest.id} soll=${rest.end} ist=$at diff=${at - rest.end} via=$via ton=$tone dienst=${service != null} stufe=${importance()}")
        if (!played) end()
    }

    /** 100 = App sichtbar, 125 = nur Vordergrunddienst, höher = Hintergrund. Nur fürs Log. */
    private fun importance() = ActivityManager.RunningAppProcessInfo()
        .also(ActivityManager::getMyMemoryState).importance

    private fun vibrate(c: Context) = c.getSystemService(VibratorManager::class.java).defaultVibrator.vibrate(
        VibrationEffect.createWaveform(longArrayOf(0, 300, 150, 300), -1),
        VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM),
    )

    private fun cancelAlarm(c: Context) =
        c.getSystemService(AlarmManager::class.java).cancel(alarmIntent(c, null))

    private fun alarmIntent(c: Context, id: String?) = RestReceiver.intent(c, RestReceiver.END, id)
}

/** Nimmt den Wecker und den Knopf „Weiter“ entgegen. */
class RestReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, intent: Intent) {
        val id = intent.getStringExtra("id")
        when (intent.action) {
            END -> {
                val pending = goAsync()
                RestTimer.finish(c.applicationContext, id, "wecker") { pending.finish() }
            }
            SKIP -> RestTimer.clear(c.applicationContext, id)
        }
    }

    companion object {
        const val END = "io.github.waystonecoder.chad.END"
        const val SKIP = "io.github.waystonecoder.chad.SKIP"

        fun intent(c: Context, action: String, id: String?): PendingIntent = PendingIntent.getBroadcast(
            c, 0,
            Intent(c, RestReceiver::class.java).setAction(action).putExtra("id", id)
                .addFlags(Intent.FLAG_RECEIVER_FOREGROUND),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
    }
}
