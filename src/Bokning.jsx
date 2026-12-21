import { useState } from 'react'
import './Bokning.css'
import { behandlingar } from './behandlingar.js'

const customersKey = 'bokningssystem.customers'
const bookingsKey = 'bokningssystem.bookings'

const hairdressers = ['Ronny', 'Kim', 'Laila']

const times = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00']

// Äldre bokningar utan sparad längd räknas som 30 minuter.
const defaultMinutes = 30

function readList(key) {
  try {
    const saved = window.localStorage.getItem(key)
    return saved ? JSON.parse(saved) : []
  } catch (error) {
    console.error('Kunde inte läsa ' + key, error)
    return []
  }
}

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function toTime(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const minutes = String(totalMinutes % 60).padStart(2, '0')
  return hours + ':' + minutes
}

// Returnerar den bokning som krockar, eller undefined om tiden är ledig.
// Behandlingens längd räknas med, och bara samma frisör och samma dag jämförs.
function findConflict(bookings, hairdresser, date, startTime, minutes) {
  const newStart = toMinutes(startTime)
  const newEnd = newStart + minutes

  return bookings.find((b) => {
    if (b.hairdresser !== hairdresser || b.date !== date) return false
    const start = toMinutes(b.time)
    const end = start + (b.minutes || defaultMinutes)
    return newStart < end && start < newEnd
  })
}

const emptyChoice = { customerId: '', hairdresser: '', treatmentId: '', date: '', time: '' }

function Bokning() {
  const [choice, setChoice] = useState(emptyChoice)
  const [bookings, setBookings] = useState(() => readList(bookingsKey))
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [showUnpaid, setShowUnpaid] = useState(false) // false = visa alla, true = bara obetalda
  const [paymentBookingId, setPaymentBookingId] = useState(null)
  const [paymentError, setPaymentError] = useState('')

  // Läses om vid varje rendering så att nya kunder dyker upp direkt.
  const customers = readList(customersKey)
  const treatment = behandlingar.find((t) => String(t.id) === choice.treatmentId)
  const visibleBookings = showUnpaid ? bookings.filter((b) => !b.paid) : bookings

  function change(field, value) {
    setChoice({ ...choice, [field]: value })
    setMessage('')
    setIsError(false)
  }

  function saveBooking(event) {
    event.preventDefault()
    const now = new Date()
const selectedDateTime = new Date(`${choice.date}T${choice.time}`)

if (selectedDateTime <= now) {
  setIsError(true)
  setMessage('Du kan inte boka en tid som redan har passerat.')
  return
}
    const today = new Date().toLocaleDateString('sv-SE')

if (choice.date < today) {
  setIsError(true)
  setMessage('Du kan inte boka ett datum som har passerat.')
  return
}

    const conflict = findConflict(
      bookings,
      choice.hairdresser,
      choice.date,
      choice.time,
      treatment.tid,
    )

    if (conflict) {
      const start = toMinutes(conflict.time)
      const end = start + (conflict.minutes || defaultMinutes)
      setIsError(true)
      setMessage(
        choice.hairdresser + ' är redan bokad kl. ' + toTime(start) + '–' + toTime(end) +
          ' (' + conflict.customerName + '). Välj en annan tid eller en annan frisör.',
      )
      return
    }

    const customer = customers.find((c) => c.id === choice.customerId)
    const newBooking = {
      id: crypto.randomUUID(),
      customerId: customer.id,
      customerName: customer.name,
      hairdresser: choice.hairdresser,
      treatmentName: treatment.namn,
      minutes: treatment.tid,
      price: treatment.pris,
      date: choice.date,
      time: choice.time,
      paid: false,
    }
    const updated = [...bookings, newBooking]

    try {
      window.localStorage.setItem(bookingsKey, JSON.stringify(updated))
      setBookings(updated)
      setChoice(emptyChoice)
      setIsError(false)
      setMessage('Bokningen har sparats.')
    } catch (error) {
      console.error('Bokningen kunde inte sparas.', error)
      setIsError(true)
      setMessage('Bokningen kunde inte sparas. Kontrollera webbläsarens lagring.')
    }
  }

  function updatePayment(id, paymentMethod) {
    const updated = bookings.map((booking) => {
      if (booking.id !== id) return booking

      if (paymentMethod) {
        return { ...booking, paid: true, paymentMethod }
      }

      const { paymentMethod: _paymentMethod, ...unpaidBooking } = booking
      return { ...unpaidBooking, paid: false }
    })

    try {
      window.localStorage.setItem(bookingsKey, JSON.stringify(updated))
      setBookings(updated)
      setPaymentBookingId(null)
      setPaymentError('')
    } catch (error) {
      console.error('Betalningen kunde inte sparas.', error)
      setPaymentError('Betalningen kunde inte sparas. Kontrollera webbläsarens lagring.')
    }
  }

  return (
    <section className="panel" aria-labelledby="booking-title">
      <h2 id="booking-title">Boka kund</h2>
      <p className="panel-description">
        Välj kund, frisör, behandling, datum och tid.
      </p>

      {customers.length === 0 ? (
        <p className="empty-state">Lägg till en kund ovan innan du bokar.</p>
      ) : (
        <form onSubmit={saveBooking}>
          <label htmlFor="booking-customer">Kund</label>
          <select
            id="booking-customer"
            required
            value={choice.customerId}
            onChange={(e) => change('customerId', e.target.value)}
          >
            <option value="">Välj kund</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.phone})
              </option>
            ))}
          </select>

          <label htmlFor="booking-hairdresser">Frisör</label>
          <select
            id="booking-hairdresser"
            required
            value={choice.hairdresser}
            onChange={(e) => change('hairdresser', e.target.value)}
          >
            <option value="">Välj frisör</option>
            {hairdressers.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>

          <label htmlFor="booking-treatment">Behandling</label>
          <select
            id="booking-treatment"
            required
            value={choice.treatmentId}
            onChange={(e) => change('treatmentId', e.target.value)}
          >
            <option value="">Välj behandling</option>
            {behandlingar.map((t) => (
              <option key={t.id} value={t.id}>{t.namn}</option>
            ))}
          </select>
          {treatment && (
            <p className="panel-description">
              {treatment.tid} min, {treatment.pris} kr
            </p>
          )}

          <label htmlFor="booking-date">Datum</label>
          <input
            id="booking-date"
            type="date"
            required
            min={new Date().toLocaleDateString('sv-SE')}
            value={choice.date}
            onChange={(e) => change('date', e.target.value)}
          />

          <label htmlFor="booking-time">Tid</label>
          <select
            id="booking-time"
            required
            value={choice.time}
            onChange={(e) => change('time', e.target.value)}
          >
            <option value="">Välj tid</option>
            {times.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <button type="submit">Spara bokning</button>
          <p
            className="form-message"
            role={isError ? 'alert' : undefined}
            aria-live="polite"
            style={isError ? { color: '#b42318' } : undefined}
          >
            {message}
          </p>
        </form>
      )}

      <h3>Sparade bokningar</h3>
      <div className="booking-filter">
        <button type="button" aria-pressed={!showUnpaid} onClick={() => setShowUnpaid(false)}>
        Alla
        </button>
        <button type="button" aria-pressed={showUnpaid} onClick={() => setShowUnpaid(true)}>
        Obetalda
        </button>
      </div>
      {visibleBookings.length > 0 ? (
        <ul className="customer-list">
          {visibleBookings.map((b) => (
            <li className="customer-item" key={b.id}>
              <div className="customer-details">
                <strong>{b.customerName}</strong>
                <span>{b.treatmentName} hos {b.hairdresser}</span>
                <span>
                  {b.date} kl. {b.time}–{toTime(toMinutes(b.time) + (b.minutes || defaultMinutes))}
                </span>
                <span className={b.paid ? 'payment-status paid' : 'payment-status unpaid'}>
                  {b.paid
                    ? `Betald${b.paymentMethod ? ` · ${b.paymentMethod}` : ''}`
                    : 'Ej betald'}
                </span>
              </div>
              <div className="payment-actions">
                {b.paid ? (
                  <button
                    type="button"
                    className="payment-button"
                    onClick={() => updatePayment(b.id, null)}
                  >
                    Ångra betald
                  </button>
                ) : paymentBookingId === b.id ? (
                  <div className="payment-choice" role="group" aria-label="Välj betalningsmetod">
                    <span>Betalningsmetod</span>
                    <button type="button" className="payment-button" onClick={() => updatePayment(b.id, 'Kort')}>
                      Kort
                    </button>
                    <button type="button" className="payment-button" onClick={() => updatePayment(b.id, 'Swish')}>
                      Swish
                    </button>
                    <button
                      type="button"
                      className="payment-cancel"
                      onClick={() => setPaymentBookingId(null)}
                    >
                      Avbryt
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="payment-button"
                    onClick={() => {
                      setPaymentBookingId(b.id)
                      setPaymentError('')
                    }}
                  >
                    Markera som betald
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-state">
          {showUnpaid && bookings.length > 0 ? 'Alla bokningar är betalda.' : 'Inga bokningar än.'}
        </p>
      )}
      {paymentError && <p className="storage-message" role="alert">{paymentError}</p>}
    </section>
  )
}

export default Bokning