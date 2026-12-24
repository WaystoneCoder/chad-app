package io.github.waystonecoder.chad

import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** Nachrichten der Web-App (BAUAUFTRAG.md, Abschnitt 6). */
sealed interface Message {
    data object Hello : Message
    data class RestSet(val rest: Rest) : Message
    data class RestClear(val id: String) : Message
    data class Awake(val on: Boolean) : Message
    data class OpenSettings(val what: String) : Message

    companion object {
        private const val VERSION = 1
        private const val MAX_REST_MS = 30 * 60_000L

        /**
         * Unbekanntes und Kaputtes wird `null`, damit Web-App und Hülle unabhängig voneinander altern
         * können. Zusatzfelder stören nicht, fehlende Nebenfelder bekommen ihren Standardwert.
         */
        fun parse(text: String?, now: Long): Message? {
            val o = try {
                JSONObject(text ?: return null)
            } catch (e: JSONException) {
                return null
            }
            if (o.number("v") != VERSION.toLong()) return null
            return when (o.opt("type")) {
                "hello" -> Hello
                "rest.set" -> rest(o, now)?.let(::RestSet)
                "rest.clear" -> o.text("id")?.let(::RestClear)
                "awake" -> (o.opt("on") as? Boolean)?.let(::Awake)
                "settings.open" -> o.text("what")?.let(::OpenSettings)
                else -> null
            }
        }

        private fun rest(o: JSONObject, now: Long): Rest? {
            val id = o.text("id") ?: return null
            val start = o.number("start") ?: return null
            val total = o.number("total")?.takeIf { it in 1..MAX_REST_MS } ?: return null
            if (start + total - now !in 1..MAX_REST_MS) return null
            val marks = o.optJSONArray("marks") ?: JSONArray()
            return Rest(
                id, start, total,
                label = o.opt("label") as? String ?: "",
                sound = o.opt("sound") as? Boolean ?: true,
                notify = o.opt("notify") as? Boolean ?: true,
                vibrate = o.opt("vibrate") as? Boolean ?: true,
                duck = o.opt("audio") != "pause",
                marks = List(marks.length()) { (marks.opt(it) as? Number)?.toInt() ?: 0 }
                    .filter { it in 1..total / 1000 }.distinct(),
            )
        }

        private fun JSONObject.text(key: String) = (opt(key) as? String)?.takeIf { it.isNotEmpty() }

        private fun JSONObject.number(key: String) = (opt(key) as? Number)?.toLong()

        /** Antwort auf `hello`. */
        fun ready(shell: String, perms: Map<String, Boolean>, state: RestState, now: Long): String = envelope(
            JSONObject()
                .put("type", "ready")
                .put("shell", shell)
                .put("caps", JSONArray(listOf("rest", "awake")))
                .put("perms", JSONObject(perms))
                .put("rest", state.running(now)?.run {
                    JSONObject().put("id", id).put("start", start).put("total", total).put("label", label)
                } ?: JSONObject.NULL)
                .put("last", state.last?.toJson() ?: JSONObject.NULL)
        )

        /** `rest.done` oder `rest.skip`. */
        fun event(event: Event): String = envelope(event.toJson())

        private fun envelope(o: JSONObject) = o.put("v", VERSION).toString()
    }
}
