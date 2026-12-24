package io.github.waystonecoder.chad

import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.webkit.WebViewAssetLoader

/**
 * Dieselbe Hülle, aber mit der Testseite statt der Web-App. Nur im Debug-Bau und nur per ADB:
 * `am start … --ei sek 120` lädt die Seite für Pausen von 120 s, `--es tu dienst-aus` oder
 * `wecker-aus` nimmt der laufenden Pause einen ihrer beiden Wege.
 */
class TestActivity : MainActivity() {
    override val site by lazy { TestSite(applicationContext) }
    override val startUrl get() = site.start + "?sek=" + intent.getIntExtra("sek", 90)

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        when (intent.getStringExtra("tu")) {
            "dienst-aus" -> RestService.instance?.halt()
            "wecker-aus" -> getSystemService(AlarmManager::class.java)
                .cancel(RestReceiver.intent(this, RestReceiver.END, null))
            else -> {
                setIntent(intent)
                load()
            }
        }
    }
}

class TestSite(c: Context) : Site("https://${WebViewAssetLoader.DEFAULT_DOMAIN}/assets/test.html") {
    private val loader = WebViewAssetLoader.Builder()
        .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(c))
        .build()

    override fun serve(uri: Uri) = loader.shouldInterceptRequest(uri)
}
