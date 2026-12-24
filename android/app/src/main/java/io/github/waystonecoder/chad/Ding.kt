package io.github.waystonecoder.chad

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Handler
import android.os.Looper

/**
 * Der eine Ton am Pausenende, einmal abspielbar. Er läuft über die Medienlautstärke, nicht als
 * Alarm: Alarmtöne können trotz Kopfhörer zusätzlich aus dem Lautsprecher kommen.
 */
class Ding(c: Context, duck: Boolean) {
    private val audio = c.getSystemService(AudioManager::class.java)
    private val handler = Handler(Looper.getMainLooper())
    private val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    private val focus = AudioFocusRequest.Builder(
        if (duck) AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK else AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
    ).setAudioAttributes(attributes).build()
    private var player: MediaPlayer? =
        MediaPlayer.create(c, R.raw.ding, attributes, audio.generateAudioSessionId())

    private var focused = false

    /** Nimmt andere Wiedergabe zurück. [LEAD_MS] vor dem Ton aufrufen, dann ist die Musik schon leise. */
    fun duck() {
        if (!focused) focused = audio.requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
    }

    /**
     * Spielt den Ton; [end] läuft genau einmal danach. `false` heißt: kein Ton, [end] läuft nicht.
     * Verbietet Android den Ton aus dem Hintergrund, bliebe er ohne Fehler stumm. Erkennbar ist das
     * nur daran, dass der Audiofokus verweigert wird.
     */
    fun play(end: () -> Unit): Boolean {
        val p = player ?: return false
        duck()
        if (!focused) {
            release()
            return false
        }
        var open = true
        val finish = Runnable {
            if (open) {
                open = false
                release()
                end()
            }
        }
        p.setOnCompletionListener { finish.run() }
        p.setOnErrorListener { _, _, _ -> finish.run(); true }
        return try {
            p.start()
            handler.postDelayed(finish, 4_000)
            true
        } catch (e: IllegalStateException) {
            open = false
            release()
            false
        }
    }

    fun release() {
        handler.removeCallbacksAndMessages(null)
        player?.release()
        player = null
        focused = false
        audio.abandonAudioFocusRequest(focus)
    }

    companion object {
        /** So lange vor dem Ton wird die Musik leiser. Android blendet sie nicht schlagartig aus. */
        const val LEAD_MS = 1_000L
    }
}
