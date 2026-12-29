import { useEffect, useRef, useState } from 'react'
import {
  deleteCharge,
  exportUrl,
  listCharges,
  listOptions,
  PAGE_SIZE,
  saveCharge,
  type Charge,
  type ChargeInput,
  type ChargeOptions,
  type ChargePage,
} from './api'
import { ChargeFilterBar, NO_FILTERS } from './ChargeFilterBar'
import { ChargeForm } from './ChargeForm'
import { formatCost, formatCostPerKwh, formatDate, formatKwh } from './format'
import { ImportCharges } from './ImportCharges'

const formatCount = (count: number) =>
  `${count.toLocaleString('pt-PT')} ${count === 1 ? 'carregamento' : 'carregamentos'}`

const NO_OPTIONS: ChargeOptions = { months: [], locations: [], networks: [], ceme_cards: [] }

export function App() {
  const [query, setQuery] = useState({ filters: NO_FILTERS, offset: 0 })
  const [page, setPage] = useState<ChargePage | null>(null)
  const [options, setOptions] = useState(NO_OPTIONS)
  // Goes up after each change, to read the list and the options again.
  const [version, setVersion] = useState(0)
  const [answered, setAnswered] = useState<{ query: typeof query; version: number } | null>(null)
  const [loadError, setLoadError] = useState('')
  const listTop = useRef<HTMLElement>(null)
  const [editing, setEditing] = useState<Charge | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // A slow answer to an earlier query must not replace the current one.
    let current = true
    listCharges(query.filters, query.offset)
      .then(
        (result) => {
          if (!current) return
          setLoadError('')
          if (result.items.length === 0 && result.total > 0) {
            // The last page is gone, for example after deleting its only charge.
            const offset = Math.floor((result.total - 1) / PAGE_SIZE) * PAGE_SIZE
            setQuery({ ...query, offset })
          } else {
            setPage(result)
          }
        },
        () => {
          if (current) setLoadError('Não foi possível carregar os registos.')
        },
      )
      .finally(() => {
        if (current) setAnswered({ query, version })
      })
    return () => {
      current = false
    }
  }, [query, version])

  useEffect(() => {
    let current = true
    listOptions().then(
      (result) => {
        if (current) setOptions(result)
      },
      () => {
        if (current) setLoadError('Não foi possível carregar os registos.')
      },
    )
    return () => {
      current = false
    }
  }, [version])

  function goTo(offset: number) {
    setQuery({ ...query, offset })
    listTop.current?.scrollIntoView()
  }

  async function save(charge: ChargeInput) {
    setError('')
    try {
      await saveCharge(charge, editing?.id)
    } catch {
      setError('Não foi possível guardar o carregamento.')
      return false
    }
    setEditing(null)
    setVersion((value) => value + 1)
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
    setVersion((value) => value + 1)
  }

  const loading = answered?.query !== query || answered.version !== version
  const filtered = Object.values(query.filters).some(Boolean)

  return (
    <main>
      <h1>Carregamentos</h1>
      <ChargeForm
        key={editing?.id ?? 'new'}
        options={options}
        editing={editing}
        onSave={save}
        onCancel={() => setEditing(null)}
      />
      <ImportCharges onImported={() => setVersion((value) => value + 1)} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {loadError && (
        <p className="error" role="alert">
          {loadError}
        </p>
      )}
      <section ref={listTop} className="list" aria-label="Lista de carregamentos" aria-busy={loading}>
        <ChargeFilterBar
          filters={query.filters}
          options={options}
          onChange={(filters) => setQuery({ filters, offset: 0 })}
        />
        {page && (
          <div className="summary">
            <p className="empty" role="status">
              {page.total > 0
                ? formatCount(page.total)
                : filtered
                  ? 'Nenhum carregamento corresponde aos filtros.'
                  : 'Ainda não há carregamentos registados.'}
            </p>
            {page.total > 0 && (
              <a href={exportUrl(query.filters)} download>
                Exportar para CSV
              </a>
            )}
          </div>
        )}
        <ul className="charges">
          {page?.items.map((charge) => (
            <li key={charge.id} className="card">
              <div className="details">
                <strong>{charge.location}</strong>
                <span>
                  {formatDate(charge.date)} · {charge.network}
                  {charge.ceme_card && ` · ${charge.ceme_card}`}
                </span>
                {charge.comments && <p className="comments">{charge.comments}</p>}
              </div>
              <div className="amounts">
                <strong>{formatCost(charge.cost)}</strong>
                <span>{formatKwh(charge.kwh)}</span>
                <span>{formatCostPerKwh(charge.cost_per_kwh)}/kWh</span>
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
        {page && page.total > PAGE_SIZE && (
          <nav className="pages" aria-label="Páginas">
            <button
              disabled={loading || query.offset === 0}
              onClick={() => goTo(query.offset - PAGE_SIZE)}
            >
              Anterior
            </button>
            <span>
              Página {query.offset / PAGE_SIZE + 1} de {Math.ceil(page.total / PAGE_SIZE)}
            </span>
            <button
              disabled={loading || query.offset + PAGE_SIZE >= page.total}
              onClick={() => goTo(query.offset + PAGE_SIZE)}
            >
              Seguinte
            </button>
          </nav>
        )}
      </section>
    </main>
  )
}
