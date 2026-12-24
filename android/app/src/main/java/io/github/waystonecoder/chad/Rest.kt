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

    fun toJson(): JSONObject = JSONObject()
        .put("id", id).put("start", start).put("total", total).put("label", label)
        .put("sound", sound).put("notify", notify).put("vibrate", vibrate)
        .put("duck", duck).put("marks", JSONArray(marks))

    companion object {
        fun fromJson(o: JSONObject): Rest {
            val m = o.getJSONArray("marks")
            return Rest(
                o.getString("id"), o.getLong("start"), o.getLong("total"), o.getString("label"),
                o.getBoolean("sound"), o.getBoolean("notify"), o.getBoolean("vibrate"),
                o.getBoolean("duck"), List(m.length()) { m.getInt(it) },
            )
        }
    }
}

/** Was die Seite über eine beendete Pause erfährt. */
data class Event(val type: String, val id: String, val at: Long) {
    fun toJson(): JSONObject = JSONObject().put("type", type).put("id", id).put("at", at)

    companion object {
        const val DONE = "rest.done"
        const val SKIP = "rest.skip"

        fun fromJson(o: JSONObject) = Event(o.getString("type"), o.getString("id"), o.getLong("at"))
    }
}

/** Die laufende Pause und das letzte Ereignis. Hier steckt der ganze Abgleich über `id`. */
data class RestState(val rest: Rest? = null, val last: Event? = null) {

    /**
     * Startet eine Pause oder ersetzt die laufende. `null`, wenn „Weiter“ sie schon beendet hat: Die
     * Nachricht der Seite war dann noch unterwegs und darf die Pause nicht wiederbeleben.
     */
    fun set(new: Rest): RestState? =
        if (last?.type == Event.SKIP && last.id == new.id) null else copy(rest = new)

    /** Beendet die Pause [id]. `null`, wenn sie nicht (mehr) läuft. */
    fun take(id: String?, event: Event?): RestState? =
        if (rest == null || rest.id != id) null else RestState(null, event ?: last)

    fun running(now: Long): Rest? = rest?.takeIf { it.end > now }

    fun toJson(): String = JSONObject()
        .putOpt("rest", rest?.toJson())
        .putOpt("last", last?.toJson())
        .toString()

    companion object {
        fun fromJson(text: String): RestState = try {
            val o = JSONObject(text)
            RestState(
                o.optJSONObject("rest")?.let(Rest::fromJson),
                o.optJSONObject("last")?.let(Event::fromJson),
            )
        } catch (e: JSONException) {
            RestState()
        }
    }
}

/** Speichert den [RestState] dauerhaft, damit er einen Prozesstod übersteht. */
object RestStore {
    private const val KEY = "state"

    private fun prefs(c: Context) = c.getSharedPreferences("rest", Context.MODE_PRIVATE)

    fun state(c: Context): RestState = prefs(c).getString(KEY, null)?.let(RestState::fromJson) ?: RestState()

    fun set(c: Context, rest: Rest): Boolean = change(c) { it.set(rest) } != null

    /** Nimmt die Pause [id] heraus. Nur der erste Aufrufer bekommt sie, jeder weitere `null`. */
    fun take(c: Context, id: String?, event: Event?): Rest? = change(c) { it.take(id, event) }?.rest

    /** Liefert den Stand vor der Änderung oder `null`, wenn [step] ablehnt. */
    @Synchronized
    private fun change(c: Context, step: (RestState) -> RestState?): RestState? {
        val old = state(c)
        val new = step(old) ?: return null
        prefs(c).edit(commit = true) { putString(KEY, new.toJson()) }
        return old
    }
}
