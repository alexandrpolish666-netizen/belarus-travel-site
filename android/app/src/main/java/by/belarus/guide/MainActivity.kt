package by.belarus.guide

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import android.webkit.PermissionRequest
import android.webkit.SslErrorHandler
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.nio.charset.StandardCharsets

class MainActivity : AppCompatActivity() {

    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingCameraUri: Uri? = null
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null
    private var pendingMediaPermissionRequest: PermissionRequest? = null

    private companion object {
        private const val LOCAL_APP_HOST = "appassets.androidplatform.net"
        private const val PROD_APP_HOST = "alexandrpolish666-netizen.github.io"
        private const val MAX_DOWNLOAD_BYTES = 25 * 1024 * 1024
        private val TRUSTED_WEB_HOSTS = setOf(LOCAL_APP_HOST, PROD_APP_HOST)
        private val ALLOWED_EXTERNAL_SCHEMES = setOf("https", "tg", "geo", "mailto", "tel")
        private val ALLOWED_DOWNLOAD_MIMES = setOf(
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/gpx+xml",
            "application/xml",
            "text/xml",
            "text/plain",
            "audio/mpeg",
            "audio/wav",
            "application/octet-stream"
        )
    }

    private fun isTrustedAppUrl(rawUrl: String?): Boolean {
        if (rawUrl.isNullOrBlank()) return false
        val uri = runCatching { Uri.parse(rawUrl) }.getOrNull() ?: return false
        val scheme = uri.scheme?.lowercase() ?: return false
        val host = uri.host?.lowercase() ?: return false
        return scheme == "https" && TRUSTED_WEB_HOSTS.contains(host)
    }

    private fun isTrustedAssetPath(relPath: String): Boolean {
        if (relPath.isBlank() || relPath.contains("..") || relPath.contains("\\") || relPath.contains('\u0000')) {
            return false
        }
        return relPath.startsWith("www/")
    }

    private fun sanitizeDownloadName(rawName: String, fallbackExt: String): String {
        val base = rawName
            .substringAfterLast('/')
            .substringAfterLast('\\')
            .replace(Regex("[^A-Za-z0-9._-]"), "_")
            .trim('.', '_')
            .take(96)
        val clean = if (base.isBlank() || base == "." || base == "..") {
            "belarus-guide-${System.currentTimeMillis()}"
        } else {
            base
        }
        return if (clean.contains('.')) clean else if (fallbackExt.isNotBlank()) "$clean.$fallbackExt" else clean
    }

    private val locationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { grants ->
            val granted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
                grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
            pendingGeoCallback?.invoke(pendingGeoOrigin, granted, false)
            pendingGeoCallback = null
            pendingGeoOrigin = null
        }

    private val audioPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val req = pendingMediaPermissionRequest
            pendingMediaPermissionRequest = null
            if (req != null) {
                if (granted) req.grant(req.resources) else req.deny()
            }
        }

    private val cameraPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { _ ->
            launchFileAndCameraChooser()
        }

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = filePathCallback
            filePathCallback = null
            if (callback == null) return@registerForActivityResult

            if (result.resultCode != Activity.RESULT_OK) {
                callback.onReceiveValue(null)
                pendingCameraUri = null
                return@registerForActivityResult
            }

            val dataUri = result.data?.data
            val clipData = result.data?.clipData
            val uris: Array<Uri>? = when {
                clipData != null && clipData.itemCount > 0 ->
                    Array(clipData.itemCount) { i -> clipData.getItemAt(i).uri }
                dataUri != null -> arrayOf(dataUri)
                pendingCameraUri != null -> arrayOf(pendingCameraUri!!)
                else -> null
            }
            pendingCameraUri = null
            callback.onReceiveValue(uris)
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        swipeRefresh = SwipeRefreshLayout(this).apply {
            setColorSchemeColors(0xFF552D18.toInt(), 0xFFC27117.toInt())
            setProgressBackgroundColorSchemeColor(0xFFF6DEB0.toInt())
        }

        webView = WebView(this).apply {
            setBackgroundColor(0xFFF6DEB0.toInt())
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                allowFileAccess = false
                @Suppress("DEPRECATION")
                allowFileAccessFromFileURLs = false
                @Suppress("DEPRECATION")
                allowUniversalAccessFromFileURLs = false
                allowContentAccess = true
                setGeolocationEnabled(true)
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                cacheMode = WebSettings.LOAD_DEFAULT
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    safeBrowsingEnabled = true
                }
                userAgentString = "$userAgentString BelarusGuideAndroid/1.0"
            }
            addJavascriptInterface(AndroidBridge(), "AndroidDownloadBridge")
        }

        swipeRefresh.addView(webView)
        swipeRefresh.setOnRefreshListener {
            webView.reload()
        }
        setContentView(swipeRefresh)

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                val url = request?.url ?: return null
                val host = url.host?.lowercase() ?: ""
                val path = url.path ?: ""
                if (host == LOCAL_APP_HOST && (path.startsWith("/assets/www/api/") || path.startsWith("/api/"))) {
                    return WebResourceResponse(
                        "application/json",
                        "utf-8",
                        404,
                        "Not Found",
                        mapOf("Cache-Control" to "no-store"),
                        ByteArrayInputStream("""{"error":"offline-bundle"}""".toByteArray(StandardCharsets.UTF_8))
                    )
                }
                return assetLoader.shouldInterceptRequest(url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url ?: return true
                val scheme = url.scheme?.lowercase() ?: return true
                val host = url.host?.lowercase() ?: ""

                if (scheme == "https" && TRUSTED_WEB_HOSTS.contains(host)) {
                    return false
                }
                if (ALLOWED_EXTERNAL_SCHEMES.contains(scheme)) {
                    val intent = Intent(Intent.ACTION_VIEW, url).apply {
                        addCategory(Intent.CATEGORY_BROWSABLE)
                    }
                    runCatching { startActivity(intent) }
                    return true
                }
                return true
            }

            override fun onReceivedSslError(
                view: WebView?,
                handler: SslErrorHandler?,
                error: SslError?
            ) {
                handler?.cancel()
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                swipeRefresh.isRefreshing = false
                super.onPageFinished(view, url)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                if (!isTrustedAppUrl(origin)) {
                    callback?.invoke(origin, false, false)
                    return
                }
                val fine = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_FINE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
                if (fine) {
                    callback?.invoke(origin, true, false)
                } else {
                    pendingGeoOrigin = origin
                    pendingGeoCallback = callback
                    locationPermissionLauncher.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        )
                    )
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                if (!isTrustedAppUrl(request.origin?.toString())) {
                    request.deny()
                    return
                }
                val allowedResources = request.resources.filter {
                    it == PermissionRequest.RESOURCE_AUDIO_CAPTURE ||
                        it == PermissionRequest.RESOURCE_VIDEO_CAPTURE
                }
                if (allowedResources.isEmpty()) {
                    request.deny()
                    return
                }
                val wantsAudio = allowedResources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                if (!wantsAudio) {
                    val hasCam = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.CAMERA
                    ) == PackageManager.PERMISSION_GRANTED
                    if (hasCam) request.grant(allowedResources.toTypedArray()) else request.deny()
                    return
                }
                val hasMic = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.RECORD_AUDIO
                ) == PackageManager.PERMISSION_GRANTED
                if (hasMic) {
                    request.grant(allowedResources.toTypedArray())
                } else {
                    pendingMediaPermissionRequest = request
                    audioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback

                val hasCam = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.CAMERA
                ) == PackageManager.PERMISSION_GRANTED
                if (!hasCam) {
                    cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                } else {
                    launchFileAndCameraChooser()
                }
                return true
            }
        }

        webView.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
            handleDownload(url, contentDisposition, mimeType)
        }

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        )

        val hasOfflineBundle = runCatching {
            assets.list("www")?.contains("index.html") == true
        }.getOrDefault(false)

        val startUrl = if (hasOfflineBundle) {
            "https://$LOCAL_APP_HOST/assets/www/index.html"
        } else {
            BuildConfig.LIVE_SITE_URL
        }
        webView.loadUrl(startUrl)
    }

    private fun launchFileAndCameraChooser() {
        val photoFile = runCatching {
            File.createTempFile("visit_", ".jpg", cacheDir)
        }.getOrNull()

        var captureIntent: Intent? = null
        if (photoFile != null) {
            val uri = FileProvider.getUriForFile(
                this,
                "${packageName}.fileprovider",
                photoFile
            )
            pendingCameraUri = uri
            captureIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                putExtra(MediaStore.EXTRA_OUTPUT, uri)
                addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
        }

        val galleryIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "image/*"
        }

        val chooser = Intent(Intent.ACTION_CHOOSER).apply {
            putExtra(Intent.EXTRA_INTENT, galleryIntent)
            putExtra(Intent.EXTRA_TITLE, "Сфотографируй памятник или выбери снимок")
            if (captureIntent != null) {
                putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(captureIntent))
            }
        }

        runCatching { fileChooserLauncher.launch(chooser) }
            .onFailure {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = null
                pendingCameraUri = null
            }
    }

    private fun handleDownload(url: String, contentDisposition: String?, mimeType: String?) {
        val guessedName = URLUtil.guessFileName(url, contentDisposition, mimeType)
            .ifBlank { "belarus-guide-${System.currentTimeMillis()}.jpg" }

        if (url.startsWith("data:")) {
            saveDataUrlToDownloads(url, guessedName, mimeType)
            return
        }

        if (url.startsWith("blob:https://$LOCAL_APP_HOST/") || url.startsWith("blob:https://$PROD_APP_HOST/")) {
            val quotedUrl = JSONObject.quote(url)
            val quotedName = JSONObject.quote(guessedName)
            val js = """
                (function() {
                  var u = $quotedUrl;
                  var n = $quotedName;
                  fetch(u).then(function(r) { return r.blob(); }).then(function(blob) {
                    var reader = new FileReader();
                    reader.onloadend = function() {
                      if (window.AndroidDownloadBridge && reader.result) {
                        window.AndroidDownloadBridge.saveBase64File(String(reader.result), n, blob.type || 'application/octet-stream');
                      }
                    };
                    reader.readAsDataURL(blob);
                  }).catch(function() {});
                })();
            """.trimIndent()
            webView.evaluateJavascript(js, null)
            return
        }

        if (url.startsWith("https://$LOCAL_APP_HOST/assets/")) {
            val relPath = url
                .removePrefix("https://$LOCAL_APP_HOST/assets/")
                .substringBefore('?')
                .substringBefore('#')
            if (!isTrustedAssetPath(relPath)) return
            runCatching {
                assets.open(relPath).use { input ->
                    val bytes = input.readBytes()
                    if (bytes.size <= MAX_DOWNLOAD_BYTES) {
                        saveBytesToDownloads(bytes, guessedName, mimeType ?: "image/jpeg")
                    }
                }
            }
            return
        }

        val parsed = runCatching { Uri.parse(url) }.getOrNull() ?: return
        if (parsed.scheme?.lowercase() == "https") {
            runCatching {
                startActivity(Intent(Intent.ACTION_VIEW, parsed).addCategory(Intent.CATEGORY_BROWSABLE))
            }
        }
    }

    private fun decodeDataUrlPayload(dataUrl: String, fallbackMime: String?): Pair<String, ByteArray>? {
        if (dataUrl.length > MAX_DOWNLOAD_BYTES * 2) return null
        val commaIdx = dataUrl.indexOf(',')
        if (commaIdx <= 0) return null
        val header = dataUrl.substring(0, commaIdx)
        val rawMime = header.removePrefix("data:").substringBefore(';').trim().lowercase()
        val mime = rawMime.ifBlank { fallbackMime?.trim()?.lowercase() ?: "image/jpeg" }
        if (!ALLOWED_DOWNLOAD_MIMES.contains(mime)) return null
        val base64Part = dataUrl.substring(commaIdx + 1)
        if (base64Part.length > (MAX_DOWNLOAD_BYTES * 4) / 3 + 64) return null
        val bytes = runCatching { Base64.decode(base64Part, Base64.DEFAULT) }.getOrNull() ?: return null
        if (bytes.isEmpty() || bytes.size > MAX_DOWNLOAD_BYTES) return null
        return mime to bytes
    }

    private fun saveDataUrlToDownloads(dataUrl: String, fileName: String, fallbackMime: String?) {
        val (mime, bytes) = decodeDataUrlPayload(dataUrl, fallbackMime) ?: return
        saveBytesToDownloads(bytes, fileName, mime)
    }

    private fun saveBytesToDownloads(bytes: ByteArray, rawName: String, rawMime: String) {
        val mime = rawMime.trim().lowercase().let { if (ALLOWED_DOWNLOAD_MIMES.contains(it)) it else "application/octet-stream" }
        val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime) ?: when (mime) {
            "application/gpx+xml", "application/xml", "text/xml" -> "gpx"
            "image/jpeg" -> "jpg"
            "image/png" -> "png"
            "image/webp" -> "webp"
            else -> ""
        }
        val cleanName = sanitizeDownloadName(rawName, ext)

        val savedOk = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
                put(MediaStore.Downloads.DISPLAY_NAME, cleanName)
                put(MediaStore.Downloads.MIME_TYPE, mime)
                put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
            }
            val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            if (uri != null) {
                contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                true
            } else false
        } else {
            runCatching {
                @Suppress("DEPRECATION")
                val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                dir.mkdirs()
                val outFile = File(dir, cleanName)
                val canonicalDir = dir.canonicalPath + File.separator
                if (!outFile.canonicalPath.startsWith(canonicalDir)) {
                    throw SecurityException("Unsafe target path")
                }
                FileOutputStream(outFile).use { it.write(bytes) }
                true
            }.getOrDefault(false)
        }

        runOnUiThread {
            Toast.makeText(
                this,
                if (savedOk) "Сохранено в Загрузки: $cleanName" else "Не удалось сохранить файл",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private fun shareImageDataUrl(dataUrl: String, fileName: String, shareText: String) {
        val (mime, bytes) = decodeDataUrlPayload(dataUrl, "image/jpeg") ?: return
        if (!mime.startsWith("image/")) return
        val ext = if (mime == "image/png") "png" else "jpg"
        val cleanName = sanitizeDownloadName(fileName, ext)

        runCatching {
            val shareDir = File(cacheDir, "shared_postcards").apply { mkdirs() }
            val outFile = File(shareDir, cleanName)
            val canonicalBase = shareDir.canonicalPath + File.separator
            if (!outFile.canonicalPath.startsWith(canonicalBase)) return
            FileOutputStream(outFile).use { it.write(bytes) }
            val contentUri = FileProvider.getUriForFile(this, "${packageName}.fileprovider", outFile)
            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                type = mime
                putExtra(Intent.EXTRA_STREAM, contentUri)
                if (shareText.isNotBlank()) {
                    putExtra(Intent.EXTRA_TEXT, shareText.take(280))
                }
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(Intent.createChooser(sendIntent, "Поделиться открыткой"))
        }
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun saveBase64File(dataUrl: String, fileName: String, mimeType: String) {
            runOnUiThread {
                if (!isTrustedAppUrl(webView.url)) return@runOnUiThread
                val safeData = dataUrl
                val safeName = fileName
                val safeMime = mimeType
                Thread {
                    saveDataUrlToDownloads(safeData, safeName, safeMime)
                }.start()
            }
        }

        @JavascriptInterface
        fun shareImage(dataUrl: String, fileName: String, shareText: String) {
            runOnUiThread {
                if (!isTrustedAppUrl(webView.url)) return@runOnUiThread
                shareImageDataUrl(dataUrl, fileName, shareText)
            }
        }
    }
}
