package me.seros.tongzhi

import android.content.Context
import android.content.pm.ApplicationInfo
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.concurrent.TimeUnit

internal val subscriptionClient = OkHttpClient.Builder()
    .connectTimeout(5, TimeUnit.SECONDS)
    .followRedirects(false)
    .pingInterval(25, TimeUnit.SECONDS)
    .build()

data class ConnectionSettings(val server: String, val token: String) {
    private val base = server.toHttpUrlOrNull()

    fun connectionError(context: Context): SubscriptionState? {
        if (server.isBlank() || token.isBlank()) return SubscriptionState.SetupRequired
        val url = base ?: return SubscriptionState.ConnectionFailed
        if (!url.isHttps) {
            val debug = context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0
            val parts = url.host.split('.')
            val privateIp = parts.size == 4 && parts.all { it.toIntOrNull() in 0..255 } &&
                (parts[0] in listOf("10", "127") || parts.take(2) == listOf("192", "168") ||
                    (parts[0] == "172" && parts[1].toInt() in 16..31))
            val local = url.host == "localhost" || url.host == "::1" || privateIp
            if (!debug || !local) return SubscriptionState.ConnectionFailed
        }
        if (url.query != null || url.fragment != null || url.username.isNotEmpty() || url.password.isNotEmpty())
            return SubscriptionState.ConnectionFailed
        if (token.any { it !in '!'..'~' }) return SubscriptionState.ConnectionFailed
        return null
    }

    fun request(path: String): Request.Builder = Request.Builder()
        .url(requireNotNull(base).newBuilder().addPathSegment(path).build())
        .header("Authorization", "Bearer $token")
}
