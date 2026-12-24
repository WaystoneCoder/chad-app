package io.github.waystonecoder.chad

import android.net.Uri
import android.webkit.WebResourceResponse
import androidx.core.net.toUri

/** Die eine Seite, die in der Hülle laufen und mit ihr sprechen darf: alles unterhalb von [start]. */
open class Site(val start: String) {
    private val base = start.toUri()

    val origin = "https://${base.encodedAuthority}"

    fun allows(uri: Uri?) = uri != null && uri.scheme == "https" &&
        uri.encodedAuthority == base.encodedAuthority && uri.path.orEmpty().startsWith(base.path.orEmpty())

    /** Nur die Testseite im Debug-Bau liefert Dateien selbst. */
    open fun serve(uri: Uri): WebResourceResponse? = null
}

object WebApp : Site("https://waystonecoder.github.io/chad-app/")
