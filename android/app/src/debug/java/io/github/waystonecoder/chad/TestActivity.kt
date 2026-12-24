package io.github.waystonecoder.chad

import android.Manifest
import android.app.AlarmManager
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts

/**
 * Wegwerf-Oberfläche für Etappe 1: oben starten, unten abbrechen. Die Dauer kommt vom Testskript
 * (`am start … --ei sek 120`).
 */
class TestActivity : ComponentActivity() {
    private val askNotify = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}
    private lateinit var startButton: Button
    private var seconds = 90
    private var withService = true
    private var withAlarm = true

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        startButton = Button(this).apply {
            textSize = 32f
            setOnClickListener { startRest() }
        }
        val stop = Button(this).apply {
            text = "Abbrechen"
            textSize = 24f
            setOnClickListener { RestTimer.clear(this@TestActivity, RestStore.current(this@TestActivity)?.id) }
        }
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            fitsSystemWindows = true
            addView(startButton, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 3f))
            addView(stop, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        })
        read(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        read(intent)
    }

    override fun onResume() {
        super.onResume()
        Notes.cancel(this, Notes.ID_DONE)
    }

    private fun read(intent: Intent) {
        seconds = intent.getIntExtra("sek", 90)
        withService = intent.getBooleanExtra("dienst", true)
        withAlarm = intent.getBooleanExtra("wecker", true)
        startButton.text = "Pause $seconds s"
    }

    private fun startRest() {
        if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            askNotify.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        val now = System.currentTimeMillis()
        RestTimer.set(
            this,
            Rest(now.toString(), now, seconds * 1000L, "Testsatz", marks = listOf(10, 5, 4, 3, 2, 1)),
        )
        // Gegenprobe: Dienst weg, nur der Wecker bleibt. Dann muss der Ersatzkanal einspringen.
        if (!withService) startButton.postDelayed({ RestService.instance?.halt() }, 1_000)
        // Umgekehrt: Wecker weg, nur der Dienst bleibt. Erst dann lässt sich tiefer Doze erzwingen.
        if (!withAlarm) getSystemService(AlarmManager::class.java)
            .cancel(RestReceiver.intent(this, RestReceiver.END, null))
    }
}
