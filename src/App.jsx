import { useState } from 'react'
import './App.css'
import Behandlingar from './Behandlingar.jsx'
import Bokning from './Bokning.jsx'

const storageKey = 'bokningssystem.customers'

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

function App() {
  const [customerState, setCustomerState] = useState(loadCustomers)
  const [search, setSearch] = useState('')
  const [formMessage, setFormMessage] = useState('')

  const visibleCustomers = customerState.customers.filter((customer) =>
    [customer.name, customer.phone, customer.email]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  )

  function saveCustomer(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const newCustomer = {
      id: crypto.randomUUID(),
      name: formData.get('name').trim(),
      phone: formData.get('phone').trim(),
      email: formData.get('email').trim(),
    }
    const customers = [...customerState.customers, newCustomer]

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(customers))
      setCustomerState({ customers, message: '' })
      setFormMessage('Kunden har sparats.')
      event.currentTarget.reset()
    } catch (error) {
      console.error('Kunden kunde inte sparas.', error)
      setFormMessage('Kunden kunde inte sparas. Kontrollera webbläsarens lagring.')
    }
  }

  return (
    <main className="app">
      <header className="page-header">
        <a className="brand" href="/" aria-label="Hårresande, startsida">
          <span className="brand-mark" aria-hidden="true">H</span>
          <span>Hårresande</span>
        </a>
        <span className="header-label">Salongens kundregister</span>
      </header>

      <section className="page-content">
        <div className="intro">
          <p className="eyebrow">KUNDER</p>
          <h1>Kundregister</h1>
          <p>Spara kundernas uppgifter och hitta dem enkelt när du behöver.</p>
        </div>

        <div className="register-layout">
          <section className="panel form-panel" aria-labelledby="form-title">
            <h2 id="form-title">Lägg till kund</h2>
            <p className="panel-description">Fyll i kundens kontaktuppgifter.</p>
            <form onSubmit={saveCustomer}>
              <label htmlFor="name">Namn</label>
              <input
                autoComplete="name"
                id="name"
                name="name"
                placeholder="För- och efternamn"
                required
              />

              <label htmlFor="phone">Telefonnummer</label>
              <input
                autoComplete="tel"
                id="phone"
                name="phone"
                placeholder="070 123 45 67"
                required
                type="tel"
              />

              <label htmlFor="email">E-post</label>
              <input
                autoComplete="email"
                id="email"
                name="email"
                placeholder="namn@exempel.se"
                required
                type="email"
              />

              <button type="submit">Spara kund</button>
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

        <Behandlingar />
        <Bokning />
      </section>
    </main>
  )
}

export default App
