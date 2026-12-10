package com.heroes.gpt

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.coroutines.withTimeoutOrNull

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) { HeroesRoot() }
        }
    }
}

sealed interface UiState {
    data object Loading : UiState
    data object Content : UiState
    data class Error(val message: String) : UiState
}

@Composable
fun HeroesRoot() {
    var state by remember { mutableStateOf<UiState>(UiState.Loading) }
    var attempt by remember { mutableStateOf(0) }

    LaunchedEffect(attempt) {
        state = UiState.Loading
        val ok = withTimeoutOrNull(3000) {
            try { delay(800); true /* init هنا */ } catch (e: Exception) { false }
        }
        state = if (ok == true) UiState.Content
                else UiState.Error("انتهت مهلة التحميل أو حدث خطأ.\nتحقق من الإنترنت.")
    }

    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        when (val s = state) {
            is UiState.Loading -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                CircularProgressIndicator()
                Text("جاري تجهيز Heroes GPT...", Modifier.padding(top = 16.dp))
            }
            is UiState.Content -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("🤖 Heroes GPT", style = MaterialTheme.typography.headlineLarge)
                Text("التطبيق يعمل بنجاح ✅", Modifier.padding(top = 12.dp))
            }
            is UiState.Error -> Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(s.message, textAlign = TextAlign.Center)
                Button(onClick = { attempt++ }, Modifier.padding(top = 16.dp)) {
                    Text("إعادة المحاولة")
                }
            }
        }
    }
}