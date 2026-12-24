package io.github.waystonecoder.chad

import android.app.Activity
import android.app.AlarmManager
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.view.WindowManager
import android.webkit.WebView
import androidx.core.net.toUri
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/** Spricht über `window.chadShell` mit der Web-App. Alles läuft auf dem Hauptthread. */
class Bridge(
    private val activity: Activity,
    private val site: Site,
    private val askNotify: () -> Unit,
) {
    private var page: JavaScriptReplyProxy? = null
    private val onEvent: (Event) -> Unit = { page?.postMessage(Message.event(it)) }

    /** Vor `loadUrl` aufrufen, sonst fehlt der Seite das Objekt. */
    fun attach(web: WebView) {
        RestTimer.listeners += onEvent
        // Fehlt das in einer alten WebView, verhält sich die Web-App wie im Browser.
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        WebViewCompat.addWebMessageListener(web, "chadShell", setOf(site.origin)) { view, message, _, mainFrame, reply ->
            if (mainFrame && message.type == WebMessageCompat.TYPE_STRING && site.allows(view.url?.toUri())) {
                page = reply
                Message.parse(message.data, System.currentTimeMillis())?.let(::handle)
            }
        }
    }

    fun detach() {
        RestTimer.listeners -= onEvent
        page = null
    }

    fun ready() {
        val state = RestStore.state(activity)
        val version = activity.packageManager.getPackageInfo(activity.packageName, 0).versionName.orEmpty()
        page?.postMessage(Message.ready(version, perms(), state, System.currentTimeMillis()))
    }

    fun awake(on: Boolean) = activity.window.setFlags(
        if (on) WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON else 0,
        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
    )

    private fun handle(m: Message) {
        when (m) {
            Message.Hello -> {
                RestTimer.resume(activity)
                ready()
            }
            is Message.RestSet -> {
                RestTimer.set(activity, m.rest)
                if (m.rest.notify) askNotify()
            }
            is Message.RestClear -> RestTimer.clear(activity, m.id)
            is Message.Awake -> awake(m.on)
            is Message.OpenSettings -> openSettings(m.what)
        }
    }

    private fun perms(): Map<String, Boolean> {
        val notes = activity.getSystemService(NotificationManager::class.java)
        return mapOf(
            "notify" to notes.areNotificationsEnabled(),
            "live" to (Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA && notes.canPostPromotedNotifications()),
            "exact" to activity.getSystemService(AlarmManager::class.java).canScheduleExactAlarms(),
            "battery" to activity.getSystemService(PowerManager::class.java)
                .isIgnoringBatteryOptimizations(activity.packageName),
        )
    }

    private fun openSettings(what: String) {
        val notify = Settings.ACTION_APP_NOTIFICATION_SETTINGS
        val action = when (what) {
            "notify" -> notify
            "live" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA)
                Settings.ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS else notify
            "battery" -> Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS
            else -> return
        }
        try {
            activity.startActivity(Intent(action).putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName))
        } catch (e: ActivityNotFoundException) {
            // Diese Einstellung gibt es auf dem Gerät nicht: Dann passiert nichts.
        }
    }
}
