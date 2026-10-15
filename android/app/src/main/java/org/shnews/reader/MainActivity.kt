package org.shnews.reader

import android.annotation.SuppressLint
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsetsController
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.ByteArrayInputStream
import java.util.concurrent.TimeUnit

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    private val okHttpClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .followRedirects(true)
            .followSslRedirects(true)
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .writeTimeout(15, TimeUnit.SECONDS)
            .build()
    }

    private val userAgents = listOf(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
        "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36"
    )

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            cacheMode = WebSettings.LOAD_DEFAULT
            loadsImagesAutomatically = true
            mediaPlaybackRequiresUserGesture = false
            textZoom = 100
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            userAgentString = userAgents[0]
        }

        val isDarkMode = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        if (isDarkMode) {
            webView.setBackgroundColor(Color.parseColor("#262624"))
            window.statusBarColor = Color.parseColor("#262624")
            window.navigationBarColor = Color.parseColor("#262624")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                window.insetsController?.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS)
            } else {
                @Suppress("DEPRECATION")
                window.decorView.systemUiVisibility = window.decorView.systemUiVisibility and View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR.inv()
            }
        } else {
            webView.setBackgroundColor(Color.parseColor("#FAF9F5"))
            window.statusBarColor = Color.parseColor("#FAF9F5")
            window.navigationBarColor = Color.parseColor("#FAF9F5")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                window.insetsController?.setSystemBarsAppearance(
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS,
                    WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                )
            } else {
                @Suppress("DEPRECATION")
                window.decorView.systemUiVisibility = window.decorView.systemUiVisibility or View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val url = request.url
                val path = url.path ?: ""

                if (path == "/api/fetch-feed") {
                    val targetUrl = url.getQueryParameter("url")?.trim()
                    if (!targetUrl.isNullOrEmpty()) {
                        return handleNativeFetchFeed(targetUrl)
                    }
                } else if (path == "/api/extract-article") {
                    val targetUrl = url.getQueryParameter("url")?.trim()
                    if (!targetUrl.isNullOrEmpty()) {
                        return handleNativeExtractArticle(targetUrl)
                    }
                }

                return assetLoader.shouldInterceptRequest(url)
            }
        }

        webView.webChromeClient = WebChromeClient()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
    }

    private fun handleNativeFetchFeed(feedUrl: String): WebResourceResponse {
        var targetUrl = feedUrl.trim()
        if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
            targetUrl = "https://$targetUrl"
        }

        var effectiveUrl = targetUrl

        for (ua in userAgents) {
            try {
                val req = Request.Builder()
                    .url(targetUrl)
                    .header("User-Agent", ua)
                    .header("Accept", "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.9, */*;q=0.8")
                    .header("Accept-Language", "en-US,en;q=0.9")
                    .header("Cache-Control", "no-cache")
                    .build()

                val resp = okHttpClient.newCall(req).execute()
                if (resp.isSuccessful) {
                    val bodyStr = resp.body?.string() ?: ""
                    effectiveUrl = resp.request.url.toString()

                    val isXml = bodyStr.contains("<rss") || bodyStr.contains("<feed") || bodyStr.contains("<channel")
                    if (!isXml) {
                        val autoDiscoverRegex = Regex("<link[^>]+type=[\"']application/(rss\\+xml|atom\\+xml)[\"'][^>]+href=[\"']([^\"']+)[\"']", RegexOption.IGNORE_CASE)
                        val match = autoDiscoverRegex.find(bodyStr)
                        if (match != null && match.groupValues.size >= 3) {
                            val discoveredHref = match.groupValues[2]
                            val absoluteFeedUrl = try {
                                java.net.URL(java.net.URL(effectiveUrl), discoveredHref).toString()
                            } catch (e: Exception) {
                                discoveredHref
                            }

                            val secondReq = Request.Builder()
                                .url(absoluteFeedUrl)
                                .header("User-Agent", ua)
                                .header("Accept", "application/rss+xml, application/atom+xml, application/xml, text/xml, */*")
                                .build()

                            val secondResp = okHttpClient.newCall(secondReq).execute()
                            if (secondResp.isSuccessful) {
                                val secondBody = secondResp.body?.string() ?: ""
                                if (secondBody.contains("<rss") || secondBody.contains("<feed") || secondBody.contains("<channel")) {
                                    return createXmlResponse(secondBody, secondResp.request.url.toString())
                                }
                            }
                        }
                    }

                    return createXmlResponse(bodyStr, effectiveUrl)
                }
            } catch (e: Exception) {
                // Try next UA
            }
        }

        val errorText = "Unable to reach feed: $feedUrl"
        val headers = mapOf("Access-Control-Allow-Origin" to "*")
        return WebResourceResponse("text/plain", "utf-8", 500, "Error", headers, ByteArrayInputStream(errorText.toByteArray(Charsets.UTF_8)))
    }

    private fun handleNativeExtractArticle(articleUrl: String): WebResourceResponse {
        try {
            val req = Request.Builder()
                .url(articleUrl)
                .header("User-Agent", userAgents[0])
                .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
                .build()

            val resp = okHttpClient.newCall(req).execute()
            if (resp.isSuccessful) {
                val html = resp.body?.string() ?: ""
                val cleanContent = cleanArticleHtml(html, articleUrl)
                val json = """{"url":${escapeJsonString(articleUrl)},"extractedHtml":${escapeJsonString(cleanContent)},"hasFullContent":true}"""
                val headers = mapOf(
                    "Access-Control-Allow-Origin" to "*",
                    "Content-Type" to "application/json; charset=utf-8"
                )
                return WebResourceResponse("application/json", "utf-8", 200, "OK", headers, ByteArrayInputStream(json.toByteArray(Charsets.UTF_8)))
            }
        } catch (e: Exception) {
            // Fallback error
        }

        val json = """{"error":"Extraction failed for $articleUrl"}"""
        val headers = mapOf("Access-Control-Allow-Origin" to "*", "Content-Type" to "application/json; charset=utf-8")
        return WebResourceResponse("application/json", "utf-8", 500, "Error", headers, ByteArrayInputStream(json.toByteArray(Charsets.UTF_8)))
    }

    private fun cleanArticleHtml(html: String, baseUrl: String): String {
        val noScripts = html.replace(Regex("<script\\b[^<]*(?:(?!</script>)<[^<]*)*</script>", RegexOption.IGNORE_CASE), "")
            .replace(Regex("<style\\b[^<]*(?:(?!</style>)<[^<]*)*</style>", RegexOption.IGNORE_CASE), "")
            .replace(Regex("<svg\\b[^<]*(?:(?!</svg>)<[^<]*)*</svg>", RegexOption.IGNORE_CASE), "")

        val articleRegex = Regex("<article[\\s\\S]*?</article>", RegexOption.IGNORE_CASE)
        val match = articleRegex.find(noScripts)
        if (match != null && match.value.length > 200) {
            return match.value
        }

        val mainRegex = Regex("<main[\\s\\S]*?</main>", RegexOption.IGNORE_CASE)
        val mainMatch = mainRegex.find(noScripts)
        if (mainMatch != null && mainMatch.value.length > 200) {
            return mainMatch.value
        }

        return noScripts
    }

    private fun createXmlResponse(xml: String, feedUrl: String): WebResourceResponse {
        val headers = mapOf(
            "Access-Control-Allow-Origin" to "*",
            "Content-Type" to "text/xml; charset=utf-8",
            "X-Feed-Url" to feedUrl
        )
        return WebResourceResponse("text/xml", "utf-8", 200, "OK", headers, ByteArrayInputStream(xml.toByteArray(Charsets.UTF_8)))
    }

    private fun escapeJsonString(str: String): String {
        val sb = StringBuilder("\"")
        for (c in str) {
            when (c) {
                '\\' -> sb.append("\\\\")
                '"' -> sb.append("\\\"")
                '\b' -> sb.append("\\b")
                '\u000C' -> sb.append("\\f")
                '\n' -> sb.append("\\n")
                '\r' -> sb.append("\\r")
                '\t' -> sb.append("\\t")
                else -> {
                    if (c.code < 32) {
                        sb.append(String.format("\\u%04x", c.code))
                    } else {
                        sb.append(c)
                    }
                }
            }
        }
        sb.append("\"")
        return sb.toString()
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
