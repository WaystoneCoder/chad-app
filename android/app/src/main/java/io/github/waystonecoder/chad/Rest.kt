package io.github.waystonecoder.chad

import android.content.Context
import androidx.core.content.edit
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** Eine Pause. Zeiten in Unix-Millisekunden, [marks] in Sekunden vor Schluss. */
data class Rest(
    val id: String,
    val start: Long,
    val total: Long,
    val label: String = "",
    val sound: Boolean = true,
    val notify: Boolean = true,
    val vibrate: Boolean = true,
    val duck: Boolean = true,
    val marks: List<Int> = emptyList(),
) {
    val end get() = start + total

    fun toJson(): String = JSONObject()
        .put("id", id).put("start", start).put("total", total).put("label", label)
        .put("sound", sound).put("notify", notify).put("vibrate", vibrate)
        .put("duck", duck).put("marks", JSONArray(marks))
        .toString()

    companion object {
        fun fromJson(text: String): Rest? = try {
            val o = JSONObject(text)
            val m = o.getJSONArray("marks")
            Rest(
                o.getString("id"), o.getLong("start"), o.getLong("total"), o.getString("label"),
                o.getBoolean("sound"), o.getBoolean("notify"), o.getBoolean("vibrate"),
                o.getBoolean("duck"), List(m.length()) { m.getInt(it) },
            )
        } catch (e: JSONException) {
            null
        }
    }
}

/** Die laufende Pause, dauerhaft gespeichert, damit sie einen Prozesstod übersteht. */
object RestStore {
    private const val KEY = "current"

    private fun prefs(c: Context) = c.getSharedPreferences("rest", Context.MODE_PRIVATE)

    fun current(c: Context): Rest? = prefs(c).getString(KEY, null)?.let(Rest::fromJson)

    fun set(c: Context, rest: Rest) = prefs(c).edit(commit = true) { putString(KEY, rest.toJson()) }

    /** Nimmt die Pause [id] heraus. Nur der erste Aufrufer bekommt sie, jeder weitere `null`. */
    @Synchronized
    fun take(c: Context, id: String?): Rest? {
        val rest = current(c)?.takeIf { it.id == id } ?: return null
        prefs(c).edit(commit = true) { remove(KEY) }
        return rest
    }
}
