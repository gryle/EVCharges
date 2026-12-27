import type { ChargeFilters, ChargeOptions } from './api'

export const NO_FILTERS: ChargeFilters = { month: '', location: '', network: '', ceme_card: '' }

const formatMonth = (month: string) => month.split('-').reverse().join('/')

interface Props {
  filters: ChargeFilters
  options: ChargeOptions
  onChange: (filters: ChargeFilters) => void
}

export function ChargeFilterBar({ filters, options, onChange }: Props) {
  const select = (
    name: keyof ChargeFilters,
    label: string,
    values: string[],
    format = (value: string) => value,
  ) => {
    // Keep the active filter visible even after its last charge is gone.
    const active = filters[name]
    const choices = active && !values.includes(active) ? [active, ...values] : values
    return (
      <label>
        {label}
        <select
          value={active}
          onChange={(event) => onChange({ ...filters, [name]: event.target.value })}
        >
          <option value="">Todos</option>
          {choices.map((value) => (
            <option key={value} value={value}>
              {format(value)}
            </option>
          ))}
        </select>
      </label>
    )
  }

  return (
    <div className="filters" role="group" aria-label="Filtros">
      {select('month', 'Filtrar por mês', options.months, formatMonth)}
      {select('location', 'Filtrar por local', options.locations)}
      {select('network', 'Filtrar por rede', options.networks)}
      {select('ceme_card', 'Filtrar por CEME', options.ceme_cards)}
      {Object.values(filters).some(Boolean) && (
        <button onClick={() => onChange(NO_FILTERS)}>Limpar filtros</button>
      )}
    </div>
  )
}
