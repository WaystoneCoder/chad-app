package io.github.waystonecoder.chad

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.ServiceWorkerController
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.lifecycle.Lifecycle

/** Zeigt die Web-App. Aussehen, Bedienung und Updates bleiben deren Sache. */
open class MainActivity : ComponentActivity() {
    protected open val site: Site get() = WebApp
    protected open val startUrl get() = site.start

    private lateinit var web: WebView
    private lateinit var bridge: Bridge
    private var needsLoad = true
    private var photoTarget: ValueCallback<Array<Uri>>? = null

    private val pickPhoto = registerForActivityResult(PickVisualMedia()) { uri ->
        photoTarget?.onReceiveValue(uri?.let { arrayOf(it) })
        photoTarget = null
    }

    private val askNotify = registerForActivityResult(RequestPermission()) { granted ->
        if (granted) RestTimer.refresh(this)
        bridge.ready()
    }

    /**
     * Erst ein Schritt zurück in der Seite, dann in den Hintergrund. Android würde die Activity
     * sonst beenden und die Seite beim nächsten Öffnen neu laden.
     */
    private val back = object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
            if (web.canGoBack()) web.goBack() else moveTaskToBack(true)
        }
    }

    private val debuggable get() = applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT))
        super.onCreate(savedInstanceState)
        WebView.setWebContentsDebuggingEnabled(debuggable)
        ServiceWorkerController.getInstance().serviceWorkerWebSettings.apply {
            allowFileAccess = false
            allowContentAccess = false
        }
        onBackPressedDispatcher.addCallback(this, back)
        bridge = Bridge(this, site, ::askNotifyOnce)
        showWeb()
    }

    override fun onStart() {
        super.onStart()
        if (needsLoad) load()
    }

    override fun onResume() {
        super.onResume()
        Notes.cancel(this, Notes.ID_DONE)
    }

    override fun onDestroy() {
        bridge.detach()
        web.destroy()
        super.onDestroy()
    }

    private fun showWeb() {
        web = WebView(this).apply {
            setBackgroundColor(getColor(R.color.background))
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = false
                allowContentAccess = false
            }
            webViewClient = Client()
            webChromeClient = Chrome()
        }
        bridge.attach(web)
        setContentView(web)
    }

    protected fun load() {
        needsLoad = false
        web.loadUrl(startUrl)
    }

    /** Nach einer Ablehnung nicht bei jeder Pause wieder fragen: Dafür gibt es den Schalter der Web-App. */
    private fun askNotifyOnce() {
        val permission = Manifest.permission.POST_NOTIFICATIONS
        if (checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) return
        if (!shouldShowRequestPermissionRationale(permission)) askNotify.launch(permission)
    }

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (site.allows(request.url)) return false
            openOutside(request.url)
            return true
        }

        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) = site.serve(request.url)

        /** Eine neu geladene Seite meldet selbst, ob der Bildschirm anbleiben soll. */
        override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) = bridge.awake(false)

        /** Erster Start ohne Netz: beim nächsten Öffnen neu versuchen. Danach hilft der Service Worker. */
        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) needsLoad = true
        }

        /** Android hat den Seitenprozess beendet: neu aufbauen statt mit abzustürzen. */
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            bridge.detach()
            view.destroy()
            needsLoad = true
            showWeb()
            if (lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED)) load()
            return true
        }
    }

    private inner class Chrome : WebChromeClient() {
        override fun onShowFileChooser(
            view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams,
        ): Boolean {
            photoTarget?.onReceiveValue(null)
            photoTarget = callback
            pickPhoto.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly))
            return true
        }

        /** `true` hält Meldungen der Seite aus dem Systemlog heraus. */
        override fun onConsoleMessage(message: ConsoleMessage) = !debuggable
    }

    private fun openOutside(uri: Uri) {
        if (uri.scheme != "https" && uri.scheme != "http") return
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch (e: ActivityNotFoundException) {
            // Kein Browser vorhanden: Dann passiert nichts.
        }
    }
}
