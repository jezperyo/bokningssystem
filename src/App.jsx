import { useState } from 'react'
import './App.css'
import Behandlingar from './Behandlingar.jsx'
import Bokning from './Bokning.jsx'
import { behandlingar } from './behandlingar.js'

const storageKey = 'bokningssystem.customers'
const bookingsKey = 'bokningssystem.bookings'
const defaultMinutes = 30

const views = [
  { id: 'overview', label: 'Översikt' },
  { id: 'bookings', label: 'Bokningar' },
  { id: 'customers', label: 'Kunder' },
  { id: 'treatments', label: 'Behandlingar' },
]

function loadCustomers() {
  try {
    const savedCustomers = window.localStorage.getItem(storageKey)
    return {
      customers: savedCustomers ? JSON.parse(savedCustomers) : [],
      message: '',
    }
  } catch (error) {
    console.error('Kundlistan kunde inte läsas.', error)
    return {
      customers: [],
      message: 'Kundlistan kunde inte läsas från den här webbläsaren.',
    }
  }
}

function loadBookings() {
  try {
    const savedBookings = window.localStorage.getItem(bookingsKey)
    const bookings = savedBookings ? JSON.parse(savedBookings) : []
    if (!Array.isArray(bookings)) {
      throw new TypeError('Bokningslistan har ett ogiltigt format.')
    }
    return { bookings, message: '' }
  } catch (error) {
    console.error('Dagens bokningar kunde inte läsas.', error)
    return {
      bookings: [],
      message: 'Bokningarna kunde inte läsas från den här webbläsaren.',
    }
  }
}

function getToday(today) {
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatEndTime(time, minutes) {
  const [hours, startMinutes] = time.split(':').map(Number)
  const end = hours * 60 + startMinutes + (minutes || defaultMinutes)
  return `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`
}

// Äldre bokningar saknar sparat pris, då slås det upp via behandlingens namn.
function getPrice(booking) {
  if (typeof booking.price === 'number') return booking.price
  const behandling = behandlingar.find((b) => b.namn === booking.treatmentName)
  return behandling ? behandling.pris : 0
}

function formatKr(amount) {
  return `${new Intl.NumberFormat('sv-SE').format(amount)} kr`
}

function Dashboard() {
  const [bookingState] = useState(loadBookings)
  const [today] = useState(() => new Date())
  const bookings = bookingState.bookings
    .filter((booking) => booking.date === getToday(today))
    .sort((a, b) => a.time.localeCompare(b.time))
  const unpaidCount = bookings.filter((booking) => !booking.paid).length
  const revenue = bookings
    .filter((booking) => booking.paid)
    .reduce((sum, booking) => sum + getPrice(booking), 0)
  const bookedTotal = bookings.reduce((sum, booking) => sum + getPrice(booking), 0)
  const todayLabel = new Intl.DateTimeFormat('sv-SE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(today)

  return (
    <>
      <div className="intro">
        <p className="eyebrow">DAGENS ÖVERBLICK</p>
        <h1>God dag!</h1>
        <p>{todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1)} · Här är salongens bokningar.</p>
      </div>

      <div className="summary-cards" aria-label="Sammanfattning">
        <article className="summary-card">
          <span className="summary-label">Bokningar idag</span>
          <strong>{bookings.length}</strong>
        </article>
        <article className="summary-card">
          <span className="summary-label">Väntar på betalning</span>
          <strong>{unpaidCount}</strong>
        </article>
        <article className="summary-card">
          <span className="summary-label">Dagens intäkter</span>
          <strong>{formatKr(revenue)}</strong>
          <span className="summary-label">av {formatKr(bookedTotal)} bokat</span>
        </article>
      </div>

      <section className="panel dashboard-panel" aria-labelledby="today-bookings-title">
        <div className="list-heading">
          <div>
            <h2 id="today-bookings-title">Dagens bokningar</h2>
            <p className="panel-description">Kunder, behandlingar och betalningsstatus.</p>
          </div>
        </div>

        {bookingState.message && (
          <p className="storage-message" role="alert">{bookingState.message}</p>
        )}

        {bookings.length > 0 ? (
          <div className="table-scroll">
            <table className="bookings-table">
              <thead>
                <tr>
                  <th scope="col">Tid</th>
                  <th scope="col">Kund</th>
                  <th scope="col">Frisör</th>
                  <th scope="col">Behandling</th>
                  <th scope="col">Betalning</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="booking-time">
                      {booking.time}–{formatEndTime(booking.time, booking.minutes)}
                    </td>
                    <td>{booking.customerName}</td>
                    <td>{booking.hairdresser}</td>
                    <td>{booking.treatmentName}</td>
                    <td>
                      <span className={`payment-status ${booking.paid ? 'paid' : 'unpaid'}`}>
                        {booking.paid
                          ? `Betald${booking.paymentMethod ? ` · ${booking.paymentMethod}` : ''}`
                          : 'Ej betald'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">Det finns inga bokningar idag.</p>
        )}
      </section>
    </>
  )
}

function App() {
  const [customerState, setCustomerState] = useState(loadCustomers)
  const [search, setSearch] = useState('')
  const [formMessage, setFormMessage] = useState('')
  const [activeView, setActiveView] = useState('overview')
  const [editingCustomerId, setEditingCustomerId] = useState('')
  const editingCustomer = customerState.customers.find(
    (customer) => customer.id === editingCustomerId,
  )

  const visibleCustomers = customerState.customers.filter((customer) =>
    [customer.name, customer.phone, customer.email]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  )

  function saveCustomer(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const previousCustomer = editingCustomer
    const savedCustomer = {
      id: previousCustomer?.id || crypto.randomUUID(),
      name: formData.get('name').trim(),
      phone: formData.get('phone').trim(),
      email: formData.get('email').trim(),
    }
    const customers = previousCustomer
      ? customerState.customers.map((customer) =>
        customer.id === previousCustomer.id ? savedCustomer : customer,
      )
      : [...customerState.customers, savedCustomer]

    try {
      if (previousCustomer) {
        const savedBookings = window.localStorage.getItem(bookingsKey)
        const originalBookings = savedBookings ? JSON.parse(savedBookings) : []
        if (!Array.isArray(originalBookings)) {
          throw new TypeError('Bokningslistan har ett ogiltigt format.')
        }

        const oldNameIsUnique = !customerState.customers.some(
          (customer) =>
            customer.id !== previousCustomer.id && customer.name === previousCustomer.name,
        )
        const updatedBookings = originalBookings.map((booking) =>
          booking.customerId === previousCustomer.id ||
            (!booking.customerId &&
              oldNameIsUnique &&
              booking.customerName === previousCustomer.name)
            ? {
              ...booking,
              customerId: previousCustomer.id,
              customerName: savedCustomer.name,
            }
            : booking,
        )

        try {
          window.localStorage.setItem(bookingsKey, JSON.stringify(updatedBookings))
          window.localStorage.setItem(storageKey, JSON.stringify(customers))
        } catch (error) {
          try {
            if (savedBookings === null) {
              window.localStorage.removeItem(bookingsKey)
            } else {
              window.localStorage.setItem(bookingsKey, savedBookings)
            }
          } catch (rollbackError) {
            console.error('Bokningarna kunde inte återställas.', rollbackError)
          }
          throw error
        }
      } else {
        window.localStorage.setItem(storageKey, JSON.stringify(customers))
      }

      setCustomerState({ customers, message: '' })
      setEditingCustomerId('')
      setFormMessage(previousCustomer ? 'Kunduppgifterna har uppdaterats.' : 'Kunden har sparats.')
      event.currentTarget.reset()
    } catch (error) {
      console.error('Kunden kunde inte sparas.', error)
      setFormMessage(
        previousCustomer
          ? 'Kunduppgifterna kunde inte uppdateras. Kontrollera webbläsarens lagring.'
          : 'Kunden kunde inte sparas. Kontrollera webbläsarens lagring.',
      )
    }
  }

  function startEditingCustomer(customer) {
    setEditingCustomerId(customer.id)
    setFormMessage('')
  }

  function cancelEditingCustomer() {
    setEditingCustomerId('')
    setFormMessage('')
  }

  return (
    <main className="app">
      <header className="page-header">
        <div className="header-main">
          <button
            className="brand"
            type="button"
            onClick={() => setActiveView('overview')}
            aria-label="Hårresande, översikt"
          >
            <span className="brand-mark" aria-hidden="true">H</span>
            <span>Hårresande</span>
          </button>
          <nav className="view-navigation" aria-label="Huvudmeny">
            {views.map((view) => (
              <button
                aria-current={activeView === view.id ? 'page' : undefined}
                className={activeView === view.id ? 'view-link active' : 'view-link'}
                key={view.id}
                onClick={() => setActiveView(view.id)}
                type="button"
              >
                {view.label}
              </button>
            ))}
          </nav>
        </div>
        <span className="header-label">Salongens bokningssystem</span>
      </header>

      <section className="page-content">
        {activeView === 'overview' && <Dashboard />}

        {activeView === 'bookings' && (
          <div className="view-content">
            <div className="intro">
              <p className="eyebrow">PLANERING</p>
              <h1>Bokningar</h1>
              <p>Boka kunder och håll koll på salongens tider och betalningar.</p>
            </div>
            <Bokning />
          </div>
        )}

        {activeView === 'customers' && (
          <div className="view-content">
            <div className="intro">
              <p className="eyebrow">KUNDER</p>
              <h1>Kundregister</h1>
              <p>Spara kundernas uppgifter och hitta dem enkelt när du behöver.</p>
            </div>
            <div className="register-layout">
              <section className="panel form-panel" aria-labelledby="form-title">
                <h2 id="form-title">{editingCustomer ? 'Ändra kund' : 'Lägg till kund'}</h2>
                <p className="panel-description">Fyll i kundens kontaktuppgifter.</p>
                <form key={editingCustomerId || 'new-customer'} onSubmit={saveCustomer}>
                  <label htmlFor="name">Namn</label>
                  <input
                    autoComplete="name"
                    defaultValue={editingCustomer?.name ?? ''}
                    id="name"
                    name="name"
                    placeholder="För- och efternamn"
                    required
                  />

                  <label htmlFor="phone">Telefonnummer</label>
                  <input
                    autoComplete="tel"
                    defaultValue={editingCustomer?.phone ?? ''}
                    id="phone"
                    name="phone"
                    placeholder="070 123 45 67"
                    required
                    type="tel"
                  />

                  <label htmlFor="email">E-post</label>
                  <input
                    autoComplete="email"
                    defaultValue={editingCustomer?.email ?? ''}
                    id="email"
                    name="email"
                    placeholder="namn@exempel.se"
                    required
                    type="email"
                  />

                  <button type="submit">
                    {editingCustomer ? 'Spara ändringar' : 'Spara kund'}
                  </button>
                  {editingCustomer && (
                    <button className="cancel-edit-button" onClick={cancelEditingCustomer} type="button">
                      Avbryt
                    </button>
                  )}
                  <p className="form-message" aria-live="polite">{formMessage}</p>
                </form>
              </section>

              <section className="panel customers-panel" aria-labelledby="customers-title">
                <div className="list-heading">
                  <div>
                    <h2 id="customers-title">Sparade kunder</h2>
                    <p className="panel-description">
                      {customerState.customers.length}{' '}
                      {customerState.customers.length === 1 ? 'kund' : 'kunder'}
                    </p>
                  </div>
                </div>

                <label className="search-label" htmlFor="customer-search">
                  Sök kunder
                </label>
                <input
                  id="customer-search"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Sök på namn, telefon eller e-post"
                  type="search"
                  value={search}
                />

                {customerState.message && (
                  <p className="storage-message" role="alert">{customerState.message}</p>
                )}

                {visibleCustomers.length > 0 ? (
                  <ul className="customer-list">
                    {visibleCustomers.map((customer) => (
                      <li className="customer-item" key={customer.id}>
                        <span className="customer-avatar" aria-hidden="true">
                          {customer.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="customer-details">
                          <strong>{customer.name}</strong>
                          <span>{customer.phone}</span>
                          <span>{customer.email}</span>
                        </div>
                        <button
                          className="customer-edit-button"
                          onClick={() => startEditingCustomer(customer)}
                          type="button"
                        >
                          Ändra
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty-state">
                    {search ? 'Inga kunder matchar din sökning.' : 'Dina sparade kunder visas här.'}
                  </p>
                )}
              </section>
            </div>
          </div>
        )}

        {activeView === 'treatments' && (
          <div className="view-content">
            <div className="intro">
              <p className="eyebrow">SALONGEN</p>
              <h1>Behandlingar</h1>
              <p>Översikt över salongens behandlingar, priser och tidsåtgång.</p>
            </div>
            <section className="panel treatments-panel">
              <Behandlingar />
            </section>
          </div>
        )}
      </section>
    </main>
  )
}

export default App
