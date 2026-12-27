import { useCallback, useEffect, useState } from 'react'
import { deleteCharge, listCharges, saveCharge, type Charge, type ChargeInput } from './api'
import { ChargeForm } from './ChargeForm'
import { ImportCharges } from './ImportCharges'

const formatDate = (date: string) => date.split('-').reverse().join('/')
const formatKwh = (kwh: string) =>
  `${Number(kwh).toLocaleString('pt-PT', { maximumFractionDigits: 3 })} kWh`
const formatCost = (cost: string) =>
  Number(cost).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })

export function App() {
  const [charges, setCharges] = useState<Charge[] | null>(null)
  const [editing, setEditing] = useState<Charge | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      listCharges().then(setCharges, () => setError('Não foi possível carregar os registos.')),
    [],
  )

  useEffect(() => {
    void load()
  }, [load])

  async function save(charge: ChargeInput) {
    setError('')
    try {
      await saveCharge(charge, editing?.id)
    } catch {
      setError('Não foi possível guardar o carregamento.')
      return false
    }
    setEditing(null)
    await load()
    return true
  }

  async function remove(charge: Charge) {
    if (!window.confirm(`Apagar o carregamento de ${formatDate(charge.date)}?`)) return
    setError('')
    try {
      await deleteCharge(charge.id)
    } catch {
      setError('Não foi possível apagar o carregamento.')
      return
    }
    if (editing?.id === charge.id) setEditing(null)
    await load()
  }

  return (
    <main>
      <h1>Carregamentos</h1>
      <ChargeForm
        key={editing?.id ?? 'new'}
        charges={charges ?? []}
        editing={editing}
        onSave={save}
        onCancel={() => setEditing(null)}
      />
      <ImportCharges onImported={load} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {charges?.length === 0 && <p className="empty">Ainda não há carregamentos registados.</p>}
      <ul className="charges">
        {charges?.map((charge) => (
          <li key={charge.id} className="card">
            <div className="details">
              <strong>{charge.location}</strong>
              <span>
                {formatDate(charge.date)} · {charge.network}
                {charge.ceme_card && ` · ${charge.ceme_card}`}
              </span>
            </div>
            <div className="amounts">
              <strong>{formatCost(charge.cost)}</strong>
              <span>{formatKwh(charge.kwh)}</span>
            </div>
            <div className="actions">
              <button
                onClick={() => {
                  setEditing(charge)
                  window.scrollTo({ top: 0 })
                }}
              >
                Editar
              </button>
              <button onClick={() => remove(charge)}>Apagar</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
