package com.heroes.gpt

import android.graphics.Color
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen

/**
 * إصلاح الشاشة الفارغة:
 * - عرض الواجهة أولاً، التهيئة بعدها داخل try/catch
 * - Loading / Error / Content
 * - Watchdog 3 ثوانٍ + Splash بحد أقصى 1.2 ثانية
 * - Fallback برمجي إذا فشل Inflate الـ XML
 */
class MainActivity : AppCompatActivity() {

    private val splashStartTime = SystemClock.elapsedRealtime()
    private val mainHandler = Handler(Looper.getMainLooper())
    private var uiReady = false

    private var loadingLayout: LinearLayout? = null
    private var errorLayout: LinearLayout? = null
    private var contentLayout: LinearLayout? = null
    private var tvLoading: TextView? = null
    private var tvError: TextView? = null

    private var watchdogRunnable: Runnable? = null
    private var initRunnable: Runnable? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        // Splash: لا يبقى على الشاشة أكثر من 1.2 ثانية أبداً
        val splashScreen = installSplashScreen()
        splashScreen.setKeepOnScreenCondition {
            SystemClock.elapsedRealtime() - splashStartTime < 1200 && !uiReady
        }

        super.onCreate(savedInstanceState)

        try {
            setContentView(R.layout.activity_main)   // الواجهة أولاً
            bindViews()
            showLoading("جاري تجهيز Heroes GPT...")
            startWatchdog()
            initAppAsync()
        } catch (t: Throwable) {
            // حتى لو فشل الـ XML نفسه، لن تكون الشاشة فارغة
            setContentView(createFallbackView(t.message))
        }
    }

    private fun bindViews() {
        loadingLayout = findViewById(R.id.loadingLayout)
        errorLayout = findViewById(R.id.errorLayout)
        contentLayout = findViewById(R.id.contentLayout)
        tvLoading = findViewById(R.id.tvLoading)
        tvError = findViewById(R.id.tvError)

        findViewById<Button>(R.id.btnRetry).setOnClickListener {
            showLoading("جاري إعادة المحاولة...")
            startWatchdog()
            initAppAsync()
        }

        findViewById<Button>(R.id.btnStart).setOnClickListener {
            // TODO: استبدل هذا السطر بنشاط المحادثة عندك
            // startActivity(Intent(this, ChatActivity::class.java))
            Toast.makeText(
                this,
                "✅ Heroes GPT يعمل — اربط هذا الزر بنشاط الشات",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private fun initAppAsync() {
        initRunnable?.let { mainHandler.removeCallbacks(it) }
        val runnable = Runnable {
            try {
                // =====================================================
                // ضع هنا تهيئة Firebase / AdMob / API Key / SharedPreferences
                // مثال آمن (لن يسبب شاشة فارغة أبداً):
                // runCatching { FirebaseApp.initializeApp(this) }
                // runCatching { loadApiKeyIfExists() }
                // =====================================================
                showContent()
            } catch (e: Exception) {
                showError("تعذر إكمال التهيئة:\n${e.message ?: "خطأ غير معروف"}")
            }
        }
        initRunnable = runnable
        mainHandler.postDelayed(runnable, 700)
    }

    private fun startWatchdog() {
        watchdogRunnable?.let { mainHandler.removeCallbacks(it) }
        val runnable = Runnable {
            if (!uiReady) {
                showError("انتهت مهلة التحميل (3 ثوانٍ).\nتحقق من الإنترنت ثم أعد المحاولة.")
            }
        }
        watchdogRunnable = runnable
        mainHandler.postDelayed(runnable, 3000)
    }

    private fun showLoading(message: String) {
        tvLoading?.text = message
        loadingLayout?.visibility = View.VISIBLE
        errorLayout?.visibility = View.GONE
        contentLayout?.visibility = View.GONE
    }

    private fun showContent() {
        uiReady = true
        watchdogRunnable?.let { mainHandler.removeCallbacks(it) }
        loadingLayout?.visibility = View.GONE
        errorLayout?.visibility = View.GONE
        contentLayout?.visibility = View.VISIBLE
    }

    private fun showError(message: String) {
        watchdogRunnable?.let { mainHandler.removeCallbacks(it) }
        tvError?.text = message
        loadingLayout?.visibility = View.GONE
        contentLayout?.visibility = View.GONE
        errorLayout?.visibility = View.VISIBLE
    }

    /** واجهة برمجية 100% — تعمل حتى لو الـ Layout تالف/مفقود */
    private fun createFallbackView(error: String?): View {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#0F172A"))
            setPadding(64, 64, 64, 64)
        }

        container.addView(TextView(this).apply {
            text = "Heroes GPT"
            textSize = 30f
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
        })

        container.addView(TextView(this).apply {
            text = "حدث خطأ في تحميل الواجهة:\n${error ?: ""}\n\nالتطبيق لم يعد يظهر فارغًا — يمكنك إعادة المحاولة."
            textSize = 16f
            setTextColor(Color.parseColor("#CBD5E1"))
            gravity = Gravity.CENTER
        })

        container.addView(Button(this).apply {
            text = "إعادة المحاولة"
            setOnClickListener { recreate() }
        })

        return container
    }

    override fun onDestroy() {
        mainHandler.removeCallbacksAndMessages(null)
        super.onDestroy()
    }
}