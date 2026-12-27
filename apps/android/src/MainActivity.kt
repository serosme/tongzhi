package me.seros.tongzhi

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.*
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.*

class MainActivity : ComponentActivity() {
    private val store by lazy { SettingsStore(this) }
    private lateinit var settings: ConnectionSettings
    private var draft by mutableStateOf("")
    private var settingsOpen by mutableStateOf(false)
    private var sendJob: Job? = null
    private var fetchJob: Job? = null
    private val permission = registerForActivityResult(ActivityResultContracts.RequestPermission()) {
        subscribe()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        settings = store.load()
        setContent {
            TongzhiTheme {
                ConversationScreen(Inbox.messages, draft, Inbox.error,
                    onDraft = { draft = it },
                    onSettings = { settingsOpen = true }, onSend = ::send)
                if (settingsOpen) SettingsDialog(settings, ::saveSettings) {
                    settingsOpen = false
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        subscribe()
    }

    private fun subscribe(requestPermission: Boolean = false) {
        val problem = settings.connectionError(this)
        if (problem != null) {
            Inbox.subscription = problem
            return
        }
        val notificationsAllowed = canNotify()
        if (requestPermission && Build.VERSION.SDK_INT >= 33 && !notificationsAllowed) {
            permission.launch(Manifest.permission.POST_NOTIFICATIONS)
            return
        }
        if (notificationsAllowed && SubscriptionService.start(this)) return
        Inbox.subscription = if (notificationsAllowed) SubscriptionState.ConnectionFailed else SubscriptionState.PermissionRequired
        fetchHistory()
    }

    // 通知权限关闭或服务不可用时，仍允许手动收发。
    private fun fetchHistory() {
        fetchJob?.cancel()
        val target = settings
        fetchJob = lifecycleScope.launch {
            Inbox.refresh(target) { target == settings }
        }
    }

    private fun send() {
        val text = draft
        if (text.isBlank() || sendJob?.isActive == true || settings.connectionError(this) != null) return
        val target = settings
        sendJob = lifecycleScope.launch {
            try {
                InboxApi(target).send(text)
                if (target != settings) return@launch
                if (draft == text) draft = ""
                if (Inbox.subscription != SubscriptionState.Connected) fetchHistory()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.w("Tongzhi", "消息发送失败", e)
            }
        }
    }

    private fun saveSettings(next: ConnectionSettings) {
        settingsOpen = false
        if (settings == next) return
        store.save(next)
        settings = next
        sendJob?.cancel()
        fetchJob?.cancel()
        stopService(Intent(this, SubscriptionService::class.java))
        Inbox.reset()
        subscribe(requestPermission = true)
    }
}
