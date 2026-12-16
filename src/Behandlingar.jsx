import { behandlingar } from './behandlingar'

// Gör om minuter till läsbar text, till exempel 150 -> "2 h 30 min".
function visaTid(minuter) {
  const timmar = Math.floor(minuter / 60)
  const rest = minuter % 60
  if (timmar === 0) return `${rest} min`
  if (rest === 0) return `${timmar} h`
  return `${timmar} h ${rest} min`
}

function Behandlingar() {
  return (
    <section>
      <h2>Behandlingar</h2>
      <table>
        <thead>
          <tr>
            <th>Behandling</th>
            <th>Pris</th>
            <th>Tid</th>
          </tr>
        </thead>
        <tbody>
          {behandlingar.map((behandling) => (
            <tr key={behandling.id}>
              <td>{behandling.namn}</td>
              <td>{behandling.pris} kr</td>
              <td>{visaTid(behandling.tid)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default Behandlingar
