WebViewConfigurator.loadSafely(myWebView, "https://chatgpt.com") { msg ->
    showError(msg) // نفس دالة الخطأ أعلاه — مع زر إعادة محاولة
}