package me.seros.tongzhi

import android.content.Context

class SettingsStore(context: Context) {
    private val prefs = context.getSharedPreferences("settings", Context.MODE_PRIVATE)

    fun load() = ConnectionSettings(
        prefs.getString("server", "").orEmpty(),
        prefs.getString("accessToken", "").orEmpty(),
    )

    fun save(settings: ConnectionSettings) {
        prefs.edit()
            .putString("server", settings.server)
            .putString("accessToken", settings.token)
            .remove("lastId")
            .apply()
    }

    var lastId: Long
        get() = prefs.getLong("lastId", -1)
        set(value) = prefs.edit().putLong("lastId", value).apply()
}
