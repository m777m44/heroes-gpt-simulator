package com.heroes.gpt

import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.net.http.SslError

class SafeWebViewClient(
    private val onError: (String) -> Unit,
    private val onFinished: () -> Unit = {}
) : WebViewClient() {

    override fun onReceivedError(
        view: WebView?, request: WebResourceRequest?, error: WebResourceError?
    ) {
        if (request?.isForMainFrame == true) {
            onError(error?.description?.toString() ?: "تعذر تحميل الصفحة")
        }
    }

    override fun onReceivedHttpError(
        view: WebView?, request: WebResourceRequest?, errorResponse: WebResourceResponse?
    ) {
        val code = errorResponse?.statusCode ?: 0
        if (request?.isForMainFrame == true && code >= 400) onError("خطأ من الخادم: HTTP $code")
    }

    override fun onReceivedSslError(view: WebView?, handler: SslErrorHandler?, error: SslError?) {
        handler?.cancel() // لا تتجاوز شهادات SSL أبدًا
        onError("خطأ في شهادة SSL — تحقق من الرابط والاتصال")
    }

    override fun onPageFinished(view: WebView?, url: String?) {
        super.onPageFinished(view, url)
        onFinished()
    }
}

object WebViewConfigurator {
    fun configure(webView: WebView) {
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            loadWithOverviewMode = true
            useWideViewPort = true
            cacheMode = WebSettings.LOAD_DEFAULT
        }
    }

    fun loadSafely(webView: WebView, url: String, onError: (String) -> Unit) {
        if (url.isBlank()) { onError("رابط الصفحة فارغ"); return }
        configure(webView)
        webView.webViewClient = SafeWebViewClient(onError)
        try { webView.loadUrl(url) }
        catch (e: Exception) { onError(e.message ?: "فشل تحميل الرابط") }
    }
}