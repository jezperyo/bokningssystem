import { useState } from 'react'

const customersKey = 'bokningssystem.customers'
const bookingsKey = 'bokningssystem.bookings'

// Exempeldata tills Behandlingar delar sin lista. Byt ut mot era riktiga behandlingar.
const hairdressers = ['Ronny', 'Kim', 'Laila']
const treatments = [
  { id: 'klippning', name: 'Klippning', minutes: 30, price: 450 },
  { id: 'fargning', name: 'Färgning', minutes: 180, price: 1500 },
  { id: 'slingor', name: 'Slingor', minutes: 120, price: 1200 },
  { id: 'permanent', name: 'Permanent', minutes: 150, price: 1300 },
  { id: 'skagg', name: 'Skäggtrimning', minutes: 20, price: 250 },
]
const times = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00']

function readList(key) {
  try {
    const saved = window.localStorage.getItem(key)
    return saved ? JSON.parse(saved) : []
  } catch (error) {
    console.error('Kunde inte läsa ' + key, error)
    return []
  }
}

const emptyChoice = { customerId: '', hairdresser: '', treatmentId: '', date: '', time: '' }

function Bokning() {
  const [choice, setChoice] = useState(emptyChoice)
  const [bookings, setBookings] = useState(() => readList(bookingsKey))
  const [message, setMessage] = useState('')

  // Läses om vid varje rendering så att nya kunder dyker upp direkt.
  const customers = readList(customersKey)
  const treatment = treatments.find((t) => t.id === choice.treatmentId)

  function change(field, value) {
    setChoice({ ...choice, [field]: value })
    setMessage('')
  }

  function saveBooking(event) {
    event.preventDefault()

    const customer = customers.find((c) => c.id === choice.customerId)
    const newBooking = {
      id: crypto.randomUUID(),
      customerName: customer.name,
      hairdresser: choice.hairdresser,
      treatmentName: treatment.name,
      date: choice.date,
      time: choice.time,
    }
    const updated = [...bookings, newBooking]

    try {
      window.localStorage.setItem(bookingsKey, JSON.stringify(updated))
      setBookings(updated)
      setChoice(emptyChoice)
      setMessage('Bokningen har sparats.')
    } catch (error) {
      console.error('Bokningen kunde inte sparas.', error)
      setMessage('Bokningen kunde inte sparas. Kontrollera webbläsarens lagring.')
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
            {treatments.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          {treatment && (
            <p className="panel-description">
              {treatment.minutes} min, {treatment.price} kr
            </p>
          )}

          <label htmlFor="booking-date">Datum</label>
          <input
            id="booking-date"
            type="date"
            required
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
          <p className="form-message" aria-live="polite">{message}</p>
        </form>
      )}

      <h3>Sparade bokningar</h3>
      {bookings.length > 0 ? (
        <ul className="customer-list">
          {bookings.map((b) => (
            <li className="customer-item" key={b.id}>
              <div className="customer-details">
                <strong>{b.customerName}</strong>
                <span>{b.treatmentName} hos {b.hairdresser}</span>
                <span>{b.date} kl. {b.time}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-state">Inga bokningar än.</p>
      )}
    </section>
  )
}

export default Bokning