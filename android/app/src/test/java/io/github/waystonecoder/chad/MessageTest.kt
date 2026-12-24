package io.github.waystonecoder.chad

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MessageTest {
    private val now = 1799082010000

    private fun parse(text: String?) = Message.parse(text, now)

    /** Das Beispiel aus dem Bauauftrag, mit ausgetauschten Feldern. `null` entfernt ein Feld. */
    private fun set(vararg changes: Pair<String, Any?>): Rest? {
        val o = JSONObject(
            """{"v":1,"type":"rest.set","id":"1799082000000-k7qf","start":1799082000000,"total":150000,
            "label":"60 kg × 8–10","sound":true,"notify":true,"vibrate":true,"audio":"duck","marks":[10,5,4,3,2,1]}"""
        )
        for ((key, value) in changes) if (value == null) o.remove(key) else o.put(key, value)
        return (parse(o.toString()) as Message.RestSet?)?.rest
    }

    @Test
    fun `liest die Pause aus dem Bauauftrag`() = assertEquals(
        Rest(
            "1799082000000-k7qf", 1799082000000, 150000, "60 kg × 8–10",
            sound = true, notify = true, vibrate = true, duck = true, marks = listOf(10, 5, 4, 3, 2, 1),
        ),
        set(),
    )

    @Test
    fun `uebernimmt die Schalter`() {
        val rest = set("sound" to false, "notify" to false, "vibrate" to false, "audio" to "pause")!!
        assertFalse(rest.sound || rest.notify || rest.vibrate || rest.duck)
    }

    @Test
    fun `fehlende Nebenfelder bekommen ihren Standard`() {
        val rest = set("label" to null, "sound" to null, "notify" to null, "vibrate" to null, "audio" to null, "marks" to null)!!
        assertTrue(rest.sound && rest.notify && rest.vibrate && rest.duck)
        assertEquals("", rest.label)
        assertEquals(emptyList<Int>(), rest.marks)
    }

    @Test
    fun `verwirft kaputte Pausen`() {
        assertNull("ohne id", set("id" to null))
        assertNull("leere id", set("id" to ""))
        assertNull("id als Zahl", set("id" to 5))
        assertNull("ohne start", set("start" to null))
        assertNull("start als Text", set("start" to "1799082000000"))
        assertNull("total als Text", set("total" to "150000"))
        assertNull("total 0", set("total" to 0))
        assertNull("total negativ", set("total" to -1))
    }

    @Test
    fun `verwirft Pausen ausserhalb der Zeit`() {
        assertNull("Ende vorbei", set("start" to now - 150001))
        assertNull("Ende genau jetzt", set("start" to now - 150000))
        assertNull("ueber 30 min", set("start" to now, "total" to 30 * 60_000 + 1))
        assertNull("Beginn weit in der Zukunft", set("start" to now + 30 * 60_000))
        assertNull("Ueberlauf", set("start" to Long.MAX_VALUE))
        assertEquals(now + 30 * 60_000, set("start" to now, "total" to 30 * 60_000)!!.end)
    }

    @Test
    fun `behaelt nur brauchbare Marken`() = assertEquals(
        listOf(10, 3),
        set("marks" to listOf(10, "5", 0, -1, 3, 3, 999))!!.marks,
    )

    @Test
    fun `liest die uebrigen Nachrichten`() {
        assertEquals(Message.Hello, parse("""{"v":1,"type":"hello","app":"0.37.0"}"""))
        assertEquals(Message.RestClear("a"), parse("""{"v":1,"type":"rest.clear","id":"a"}"""))
        assertEquals(Message.Awake(true), parse("""{"v":1,"type":"awake","on":true}"""))
        assertEquals(Message.Awake(false), parse("""{"v":1,"type":"awake","on":false}"""))
        assertEquals(Message.OpenSettings("notify"), parse("""{"v":1,"type":"settings.open","what":"notify"}"""))
    }

    @Test
    fun `ignoriert Unbekanntes und Kaputtes`() {
        for (text in listOf(
            null, "", "kein json", "[]", "null", "{}",
            """{"type":"hello"}""", """{"v":2,"type":"hello"}""", """{"v":"1","type":"hello"}""",
            """{"v":1}""", """{"v":1,"type":"tanzen"}""", """{"v":1,"type":5}""",
            """{"v":1,"type":"rest.clear"}""", """{"v":1,"type":"awake"}""", """{"v":1,"type":"awake","on":"true"}""",
            """{"v":1,"type":"settings.open"}""",
        )) assertNull(text, parse(text))
    }

    @Test
    fun `ready nennt Pause und letztes Ereignis`() {
        val state = RestState(Rest("b", now, 90000, "Satz"), Event(Event.DONE, "a", now - 5))
        val o = JSONObject(Message.ready("0.1.0", mapOf("notify" to true, "live" to false), state, now))
        assertEquals(1, o.getInt("v"))
        assertEquals("ready", o.getString("type"))
        assertEquals("0.1.0", o.getString("shell"))
        assertEquals("""["rest","awake"]""", o.getJSONArray("caps").toString())
        assertTrue(o.getJSONObject("perms").getBoolean("notify"))
        assertFalse(o.getJSONObject("perms").getBoolean("live"))
        assertEquals(setOf("id", "start", "total", "label"), o.getJSONObject("rest").keys().asSequence().toSet())
        assertEquals("b", o.getJSONObject("rest").getString("id"))
        assertEquals("rest.done", o.getJSONObject("last").getString("type"))
        assertEquals("a", o.getJSONObject("last").getString("id"))
        assertEquals(now - 5, o.getJSONObject("last").getLong("at"))
    }

    @Test
    fun `ready schreibt null, wenn nichts laeuft`() {
        val o = JSONObject(Message.ready("0.1.0", emptyMap(), RestState(), now))
        assertTrue(o.has("rest") && o.isNull("rest"))
        assertTrue(o.has("last") && o.isNull("last"))
        val old = RestState(Rest("b", now - 90000, 90000))
        assertTrue("abgelaufen", JSONObject(Message.ready("0.1.0", emptyMap(), old, now)).isNull("rest"))
    }

    @Test
    fun `Ereignis hat Version, Typ, id und Zeit`() {
        val o = JSONObject(Message.event(Event(Event.SKIP, "a", now)))
        assertEquals(1, o.getInt("v"))
        assertEquals("rest.skip", o.getString("type"))
        assertEquals("a", o.getString("id"))
        assertEquals(now, o.getLong("at"))
    }
}
