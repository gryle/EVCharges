import type { ChargeFilters, ChargeOptions } from './api'
import { isMobie } from './ChargeForm'

export const NO_FILTERS: ChargeFilters = { month: '', location: '', network: '', ceme_card: '' }

const formatMonth = (month: string) => month.split('-').reverse().join('/')

interface Props {
  filters: ChargeFilters
  options: ChargeOptions
  onChange: (filters: ChargeFilters) => void
}

export function ChargeFilterBar({ filters, options, onChange }: Props) {
  // Only Mobi.e charges have a CEME card.
  const allowsCeme = (network: string) => network === '' || isMobie(network)

  function change(name: keyof ChargeFilters, value: string) {
    const changed = { ...filters, [name]: value }
    onChange(allowsCeme(changed.network) ? changed : { ...changed, ceme_card: '' })
  }

  const select = (
    name: keyof ChargeFilters,
    label: string,
    values: string[],
    { format = (value: string) => value, disabled = false, all = 'Todos' } = {},
  ) => {
    // Keep the active filter visible even after its last charge is gone.
    const active = filters[name]
    const choices = active && !values.includes(active) ? [active, ...values] : values
    return (
      <label>
        {label}
        <select
          value={active}
          disabled={disabled}
          onChange={(event) => change(name, event.target.value)}
        >
          <option value="">{all}</option>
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
      {select('month', 'Filtrar por mês', options.months, { format: formatMonth })}
      {select('location', 'Filtrar por local', options.locations)}
      {select('network', 'Filtrar por rede', options.networks)}
      {select('ceme_card', 'Filtrar por CEME', options.ceme_cards, {
        disabled: !allowsCeme(filters.network),
        all: allowsCeme(filters.network) ? 'Todos' : 'Só Mobi.e',
      })}
      {Object.values(filters).some(Boolean) && (
        <button onClick={() => onChange(NO_FILTERS)}>Limpar filtros</button>
      )}
    </div>
  )
}
