import { useEffect, useState } from 'react'
import { getStats, listOptions, type ChargeFilters, type ChargeOptions, type Stats } from './api'
import { currentMonth, formatCost, formatCostPerKwh, formatMonth, formatNumber, formatShortMonth } from './format'
import { MonthFields } from './MonthFields'

const NONE = '—'

export function Dashboard() {
  const [filters, setFilters] = useState<ChargeFilters>({
    month: currentMonth(),
    network: '',
    ceme_card: '',
    location: '',
  })
  const [options, setOptions] = useState<ChargeOptions>({
    months: [],
    locations: [],
    networks: [],
    ceme_cards: [],
  })
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listOptions().then(setOptions, () => setError('Não foi possível carregar os filtros.'))
  }, [])

  useEffect(() => {
    // Ignores answers that arrive after the filters have changed again.
    let current = true
    getStats(filters).then(
      (loaded) => {
        if (!current) return
        setStats(loaded)
        setError('')
      },
      () => {
        if (!current) return
        setStats(null)
        setError('Não foi possível carregar as estatísticas.')
      },
    )
    return () => {
      current = false
    }
  }, [filters])

  const select = (label: string, name: keyof ChargeFilters, all: string, values: string[]) => (
    <label>
      {label}
      <select
        value={filters[name]}
        onChange={(event) => setFilters({ ...filters, [name]: event.target.value })}
      >
        <option value="">{all}</option>
        {values.map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
    </label>
  )

  return (
    <main>
      <h1>Dashboard</h1>
      <div className="card fields stats-filters">
        <MonthFields
          value={filters.month}
          onChange={(month) => setFilters({ ...filters, month })}
        />
        {select('Rede', 'network', 'Todas', options.networks)}
        {select('Cartão CEME', 'ceme_card', 'Todos', options.ceme_cards)}
        {select('Local', 'location', 'Todos', options.locations)}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {stats && <Results stats={stats} byLocation={filters.location !== ''} />}
    </main>
  )
}

function Results({ stats, byLocation }: { stats: Stats; byLocation: boolean }) {
  const month = stats.months[0]
  if (!month) return null
  const highestCost = Math.max(...stats.months.map(({ cost }) => Number(cost)))

  const tiles = [
    ['kWh', formatNumber(month.kwh)],
    ['Custo', formatCost(month.cost)],
    ['Plafond remanescente', month.budget_remaining && formatCost(month.budget_remaining)],
    ['Custo/kWh no mês', month.cost_per_kwh && formatCostPerKwh(month.cost_per_kwh)],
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
          <h2>Plafonds em {formatMonth(month.month)}</h2>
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
          {byLocation && (
            <p className="hint">
              O plafond é do cartão, por isso conta os carregamentos de todos os locais.
            </p>
          )}
        </section>
      )}

      <section className="stats-section">
        <h2>12 meses até {formatMonth(month.month)}</h2>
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
              {stats.months.map((row) => (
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
      </section>
    </>
  )
}
