package me.seros.tongzhi

import android.Manifest
import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.IBinder
import androidx.compose.runtime.*
import kotlinx.coroutines.*
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject

private const val HISTORY_SIZE = 100

fun Context.canNotify() = Build.VERSION.SDK_INT < 33 ||
    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

enum class SubscriptionState(val error: Int? = null) {
    Idle, Connected,
    ConnectionFailed(R.string.connection_failed),
    SetupRequired(R.string.setup_required),
    PermissionRequired(R.string.permission_required),
}

// 服务和界面在同一进程的主线程共享最近 100 条消息。
object Inbox {
    var messages by mutableStateOf(emptyList<Message>())
    var subscription by mutableStateOf(SubscriptionState.Idle)
    private var historyFailed by mutableStateOf(false)
    val error get() = if (historyFailed) R.string.connection_failed else subscription.error
    var target: ConnectionSettings? = null

    // 成功时返回需要补发通知的消息，首次同步和手动刷新返回空列表。请求失败或配置已变更时返回 null。
    suspend fun refresh(config: ConnectionSettings, previous: Long = -1, isCurrent: () -> Boolean): List<Message>? {
        val history = try {
            InboxApi(config).messages()
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            if (isCurrent() && currentCoroutineContext().isActive) historyFailed = true
            return null
        }
        if (!isCurrent()) return null
        val known = messages
        messages = (history + known).distinctBy { it.id }.sortedByDescending { it.id }.take(HISTORY_SIZE)
        historyFailed = false
        if (previous < 0) return emptyList()
        val ids = known.mapTo(mutableSetOf()) { it.id }
        return history.filter { it.id > previous && it.id !in ids }
    }

    fun reset() {
        target = null
        subscription = SubscriptionState.Idle
        messages = emptyList()
        historyFailed = false
    }
}

class SubscriptionService : Service() {
    companion object {
        fun start(context: Context): Boolean = try {
            context.startForegroundService(Intent(context, SubscriptionService::class.java)) != null
        } catch (_: IllegalStateException) {
            false
        } catch (_: SecurityException) {
            false
        }
    }

    private val store by lazy { SettingsStore(this) }
    private val manager get() = getSystemService(NotificationManager::class.java)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var socket: WebSocket? = null
    private var retryDelay = 1_000L
    private var syncJob: Job? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val config = store.load()
        if (!canNotify() || config.connectionError(this) != null) {
            stopSelf()
            return START_NOT_STICKY
        }
        if (Inbox.target == config) return START_STICKY
        disconnect()
        Inbox.target = config
        Inbox.subscription = SubscriptionState.Idle
        manager.createNotificationChannel(NotificationChannel("connection", getString(R.string.channel_connection), NotificationManager.IMPORTANCE_LOW))
        manager.createNotificationChannel(NotificationChannel("messages", getString(R.string.channel_messages), NotificationManager.IMPORTANCE_HIGH))
        status(R.string.connecting)
        retryDelay = 1_000L
        connect(config)
        return START_STICKY
    }

    private fun status(label: Int) {
        startForeground(1, notification("connection", getString(label)).setOnlyAlertOnce(true).setOngoing(true).build())
    }

    private fun connect(config: ConnectionSettings) {
        socket = subscriptionClient.newWebSocket(config.request("ws").build(), object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                scope.launch {
                    if (socket !== webSocket || config != Inbox.target) return@launch
                    syncJob?.cancel()
                    Inbox.subscription = SubscriptionState.Connected
                    retryDelay = 1_000L
                    status(R.string.connected)
                    syncJob = scope.launch(start = CoroutineStart.UNDISPATCHED) { sync(config) }
                }
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                scope.launch {
                    if (socket !== webSocket || config != Inbox.target) return@launch
                    val message = runCatching { Message(JSONObject(text)) }.getOrNull() ?: return@launch
                    val messages = Inbox.messages
                    if (messages.any { it.id == message.id }) return@launch
                    Inbox.messages = (listOf(message) + messages).take(HISTORY_SIZE)
                    // 同步期间先保留上次的位置，避免跳过尚未拉取的离线消息。
                    if (syncJob?.isActive != true) store.lastId = message.id
                    notifyMessage(message)
                }
            }

            override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
                webSocket.close(1000, null)
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                retry(webSocket, code == 1008)
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                retry(webSocket, response?.code in listOf(401, 403))
            }
        })
    }

    private fun retry(current: WebSocket, unauthorized: Boolean) {
        scope.launch {
            val config = Inbox.target ?: return@launch
            if (socket !== current) return@launch
            val initial = Inbox.subscription == SubscriptionState.Idle
            if (Inbox.subscription == SubscriptionState.Connected) syncJob?.cancel()
            socket = null
            Inbox.subscription = SubscriptionState.ConnectionFailed
            // 仅首次握手失败时通过 HTTP 获取历史消息，重连成功后仍需同步。
            if (initial) syncJob = scope.launch { sync(config) }
            if (unauthorized) {
                syncJob?.join()
                if (config == Inbox.target) stopSelf()
                return@launch
            }
            status(R.string.connecting)
            delay(retryDelay)
            retryDelay = (retryDelay * 2).coerceAtMost(30_000L)
            connect(config)
        }
    }

    private suspend fun sync(config: ConnectionSettings) {
        val previous = store.lastId
        while (config == Inbox.target) {
            val missed = Inbox.refresh(config, previous) { config == Inbox.target }
            if (missed != null) {
                if (missed.isNotEmpty()) notifyMessage(missed.first(), missed.size)
                store.lastId = Inbox.messages.firstOrNull()?.id ?: 0
                return
            }
            if (Inbox.subscription != SubscriptionState.Connected) return
            delay(30_000)
        }
    }

    private fun notifyMessage(message: Message, count: Int = 1) {
        if (!canNotify()) return
        val body = if (count == 1) message.text else getString(R.string.missed, count, message.text)
        manager.notify(message.id.toString(), 2, notification("messages", body)
            .setStyle(Notification.BigTextStyle().bigText(body)).setAutoCancel(true).build())
    }

    private fun disconnect() {
        scope.coroutineContext.cancelChildren()
        socket?.cancel()
        socket = null
        if (Inbox.subscription == SubscriptionState.Connected) Inbox.subscription = SubscriptionState.Idle
    }

    override fun onDestroy() {
        disconnect()
        Inbox.target = null
        scope.cancel()
        super.onDestroy()
    }

    private fun notification(channel: String, body: String): Notification.Builder {
        val intent = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        return Notification.Builder(this, channel).setSmallIcon(R.drawable.ic_bell)
            .setContentTitle(getString(R.string.app_name)).setContentText(body).setContentIntent(intent)
    }
}
