package me.seros.tongzhi

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import org.json.JSONObject
import java.io.IOException

data class Message(val id: Long, val text: String) {
    constructor(data: JSONObject) : this(data.getLong("id"), data.getString("message"))
}

class InboxApi(private val settings: ConnectionSettings) {
    private suspend fun <T> execute(request: Request, read: (Response) -> T): T = withContext(Dispatchers.IO) {
        subscriptionClient.newCall(request).execute().use { response ->
            if (!response.isSuccessful) throw IOException("HTTP ${response.code}")
            read(response)
        }
    }

    suspend fun messages(): List<Message> = execute(settings.request("messages").build()) { response ->
        val rows = JSONObject(response.body?.string().orEmpty()).getJSONArray("messages")
        List(rows.length()) { Message(rows.getJSONObject(it)) }
    }

    suspend fun send(text: String) {
        val body = JSONObject().put("message", text).toString().toRequestBody("application/json".toMediaType())
        execute(settings.request("messages").post(body).build()) {}
    }
}
