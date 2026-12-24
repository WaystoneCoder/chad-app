package io.github.waystonecoder.chad

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class RestStateTest {
    private val a = Rest("a", 1000, 90000, "Satz", marks = listOf(5, 1))
    private val b = Rest("b", 2000, 90000)
    private val doneA = Event(Event.DONE, "a", 91000)
    private val skipA = Event(Event.SKIP, "a", 50000)

    @Test
    fun `nur der erste von Dienst und Wecker bekommt die Pause`() {
        val after = RestState(a).take("a", doneA)
        assertEquals(RestState(null, doneA), after)
        assertNull(after!!.take("a", doneA))
    }

    @Test
    fun `fremde und fehlende id bleiben wirkungslos`() {
        assertNull(RestState(a).take("b", doneA))
        assertNull(RestState(a).take(null, doneA))
        assertNull(RestState().take("a", doneA))
    }

    @Test
    fun `der Wecker einer ersetzten Pause findet nichts mehr`() {
        val replaced = RestState(a).set(b)!!
        assertNull(replaced.take("a", doneA))
        assertNotNull(replaced.take("b", null))
    }

    @Test
    fun `gleiche id aendert die laufende Pause`() {
        val longer = a.copy(total = 120000)
        assertEquals(longer, RestState(a).set(longer)!!.rest)
    }

    @Test
    fun `Abbruch durch die Seite laesst das letzte Ereignis stehen`() =
        assertEquals(RestState(null, doneA), RestState(b, doneA).take("b", null))

    @Test
    fun `Weiter laesst sich nicht rueckgaengig machen`() {
        val skipped = RestState(a).take("a", skipA)!!
        assertNull(skipped.set(a.copy(label = "geaendert")))
        assertEquals(b, skipped.set(b)!!.rest)
    }

    @Test
    fun `eine im letzten Moment verlaengerte Pause laeuft weiter`() {
        val longer = a.copy(total = 120000)
        assertEquals(longer, RestState(null, doneA).set(longer)!!.rest)
    }

    @Test
    fun `laeuft nur bis zum Ende`() {
        assertEquals(a, RestState(a).running(90999))
        assertNull(RestState(a).running(91000))
        assertNull(RestState().running(0))
    }

    @Test
    fun `uebersteht das Speichern`() {
        for (state in listOf(RestState(), RestState(a), RestState(null, skipA), RestState(b.copy(sound = false, duck = false), doneA)))
            assertEquals(state, RestState.fromJson(state.toJson()))
    }

    @Test
    fun `kaputter Speicher heisst keine Pause`() {
        for (text in listOf("", "kein json", """{"rest":{"id":"a"}}""")) assertEquals(RestState(), RestState.fromJson(text))
    }
}
