package io.github.waystonecoder.chad

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import androidx.core.app.NotificationCompat
import androidx.core.net.toUri

/** Mitteilungen und ihre Kanäle. */
object Notes {
    const val ID_ONGOING = 1
    const val ID_MARK = 2
    const val ID_DONE = 3

    private const val ONGOING = "pause"
    private const val MARK = "vorwarnung"
    private const val DONE = "ende"
    private const val BACKUP = "ende-ton"

    private fun manager(c: Context) = c.getSystemService(NotificationManager::class.java)

    /** Den Ton am Ende spielt die App selbst; nur der Ersatzkanal hat einen eigenen. */
    private fun channels(c: Context) {
        fun channel(id: String, name: String, importance: Int) = NotificationChannel(id, name, importance).apply {
            setSound(null, null)
            enableVibration(false)
            setShowBadge(false)
        }
        val backup = channel(BACKUP, "Pause vorbei (Ersatzton)", NotificationManager.IMPORTANCE_HIGH).apply {
            setSound(
                "android.resource://${c.packageName}/${R.raw.ding}".toUri(),
                AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build(),
            )
        }
        manager(c).createNotificationChannels(
            listOf(
                // Nicht LOW: Das Pixel kann stumme Mitteilungen auf dem Sperrbildschirm ausblenden.
                channel(ONGOING, "Laufende Pause", NotificationManager.IMPORTANCE_DEFAULT),
                channel(MARK, "Vorwarnung", NotificationManager.IMPORTANCE_LOW),
                channel(DONE, "Pause vorbei", NotificationManager.IMPORTANCE_HIGH),
                backup,
            )
        )
    }

    fun openApp(c: Context): PendingIntent = PendingIntent.getActivity(
        c, 0,
        (c.packageManager.getLaunchIntentForPackage(c.packageName) ?: Intent())
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    private fun builder(c: Context, channel: String, title: String, text: String?): NotificationCompat.Builder {
        channels(c)
        return NotificationCompat.Builder(c, channel)
            .setSmallIcon(R.drawable.ic_stat_chad)
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(openApp(c))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
    }

    /** Laufende Mitteilung. Den Countdown zeichnet das System; sie wird nicht jede Sekunde erneuert. */
    fun ongoing(c: Context, rest: Rest?): Notification {
        val b = builder(c, ONGOING, "Pause", rest?.label)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setRequestPromotedOngoing(true)
        if (rest != null) b.setWhen(rest.end)
            .setShowWhen(true)
            .setUsesChronometer(true)
            .setChronometerCountDown(true)
            .addAction(0, "Weiter", RestReceiver.intent(c, RestReceiver.SKIP, rest.id))
        return b.build()
    }

    /** Kurze, stumme Vorwarnung. Eine gekoppelte Uhr vibriert bei jeder davon. */
    fun mark(c: Context, rest: Rest, sec: Int) {
        val clock = "%d:%02d".format(sec / 60, sec % 60)
        manager(c).notify(ID_MARK, builder(c, MARK, "Pause $clock", rest.label).build())
    }

    fun done(c: Context, rest: Rest, backup: Boolean) {
        val n = builder(c, if (backup) BACKUP else DONE, "Pause vorbei", rest.label)
            .setAutoCancel(true)
            .setTimeoutAfter(60_000)
            .build()
        manager(c).notify(ID_DONE, n)
    }

    fun cancel(c: Context, id: Int) = manager(c).cancel(id)
}
