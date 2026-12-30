import { useEffect, useState } from 'react'
import { getStats, listOptions, type ChargeFilters, type ChargeOptions, type Stats } from './api'
import { ChargeFilterBar, NO_FILTERS } from './ChargeFilterBar'
import { formatCost, formatCostPerKwh, formatMonth, formatNumber, formatShortMonth } from './format'
import { Pages } from './Pages'

const NONE = '—'
const MONTHS_PER_PAGE = 12

export function Dashboard() {
  const [filters, setFilters] = useState(NO_FILTERS)
  const [options, setOptions] = useState<ChargeOptions>({
    months: [],
    locations: [],
    networks: [],
    ceme_cards: [],
    without_vehicle: 0,
  })
  // The filters are kept with their statistics, since newer ones may still be loading.
  const [answer, setAnswer] = useState<{ filters: ChargeFilters; stats: Stats } | null>(null)
  const [page, setPage] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    listOptions().then(setOptions, () => setError('Não foi possível carregar os filtros.'))
  }, [])

  useEffect(() => {
    // Ignores answers that arrive after the filters have changed again.
    let current = true
    getStats(filters).then(
      (stats) => {
        if (!current) return
        setAnswer({ filters, stats })
        setError('')
      },
      () => {
        if (!current) return
        setAnswer(null)
        setError('Não foi possível carregar as estatísticas.')
      },
    )
    return () => {
      current = false
    }
  }, [filters])

  return (
    <main>
      <h1>Dashboard</h1>
      <ChargeFilterBar
        filters={filters}
        options={options}
        onChange={(changed) => {
          setFilters(changed)
          setPage(0)
        }}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {answer && <Results {...answer} page={page} onPage={setPage} />}
    </main>
  )
}

interface ResultsProps {
  filters: ChargeFilters
  stats: Stats
  page: number
  onPage: (page: number) => void
}

function Results({ filters, stats, page, onPage }: ResultsProps) {
  // Over all pages, so that the bars can be compared between them.
  const highestCost = Math.max(...stats.months.map(({ cost }) => Number(cost)))

  const tiles = [
    ['kWh', formatNumber(stats.kwh)],
    ['Custo', formatCost(stats.cost)],
    ['Plafond remanescente', stats.budget_remaining && formatCost(stats.budget_remaining)],
    // Without a month it would be the same as the next one.
    ...(filters.month
      ? [['Custo/kWh no mês', stats.cost_per_kwh && formatCostPerKwh(stats.cost_per_kwh)]]
      : []),
    [
      'Custo/kWh desde sempre',
      stats.all_time_cost_per_kwh && formatCostPerKwh(stats.all_time_cost_per_kwh),
    ],
  ]

  return (
    <>
      <dl className="tiles">
        {tiles.map(([label, value]) => (
          <div key={label} className="card">
            <dt>{label}</dt>
            <dd>{value ?? NONE}</dd>
          </div>
        ))}
      </dl>

      {stats.budgets.length > 0 && (
        <section className="stats-section">
          <h2>Plafonds em {formatMonth(stats.budget_month)}</h2>
          <ul className="charges">
            {stats.budgets.map((budget) => (
              <li key={budget.ceme_card} className="card">
                <div className="details">
                  <strong>{budget.ceme_card}</strong>
                  <span>
                    {formatCost(budget.monthly_amount)} do mês{' '}
                    {Number(budget.carried_over) < 0
                      ? `− ${formatCost(budget.carried_over.slice(1))} de excesso anterior`
                      : `+ ${formatCost(budget.carried_over)} transitados`}{' '}
                    − {formatCost(budget.spent)} gastos
                  </span>
                </div>
                <div className="amounts">
                  <strong>{formatCost(budget.remaining)}</strong>
                  {Number(budget.remaining) < 0 ? (
                    <span className="error">a descontar no mês seguinte</span>
                  ) : (
                    <span>por gastar</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {filters.location && (
            <p className="hint">
              O plafond é do cartão, por isso conta os carregamentos de todos os locais.
            </p>
          )}
        </section>
      )}

      <section className="stats-section">
        <h2>{filters.month ? `12 meses até ${formatMonth(filters.month)}` : 'Todos os meses'}</h2>
        <div className="card table">
          <table>
            <thead>
              <tr>
                <th scope="col">Mês</th>
                <th scope="col">kWh</th>
                <th scope="col">Custo</th>
                <td className="bar" />
                <th scope="col">Custo/kWh</th>
                <th scope="col">Plafond por gastar</th>
              </tr>
            </thead>
            <tbody>
              {stats.months.slice(page * MONTHS_PER_PAGE, (page + 1) * MONTHS_PER_PAGE).map((row) => (
                <tr key={row.month}>
                  <th scope="row">{formatShortMonth(row.month)}</th>
                  <td>{formatNumber(row.kwh)}</td>
                  <td>{formatCost(row.cost)}</td>
                  <td className="bar" aria-hidden="true">
                    {highestCost > 0 && (
                      <span style={{ width: `${(Number(row.cost) / highestCost) * 100}%` }} />
                    )}
                  </td>
                  <td>{row.cost_per_kwh ? formatCostPerKwh(row.cost_per_kwh) : NONE}</td>
                  <td>{row.budget_remaining ? formatCost(row.budget_remaining) : NONE}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pages
          page={page}
          count={Math.ceil(stats.months.length / MONTHS_PER_PAGE)}
          onChange={onPage}
        />
      </section>
    </>
  )
}
