import type { ChargeFilters, ChargeOptions } from './api'
import { isMobie } from './ChargeForm'
import { useI18n } from './i18n'

export const NO_FILTERS: ChargeFilters = { month: '', location: '', network: '', ceme_card: '' }

const formatMonth = (month: string) => month.split('-').reverse().join('/')

interface Props {
  filters: ChargeFilters
  options: ChargeOptions
  onChange: (filters: ChargeFilters) => void
}

export function ChargeFilterBar({ filters, options, onChange }: Props) {
  const { t } = useI18n()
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
    all: string,
    { format = (value: string) => value, disabled = false } = {},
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
    <div className="filters" role="group" aria-label={t.filters.label}>
      {select('month', t.filters.month, options.months, t.filters.allMonths, {
        format: formatMonth,
      })}
      {select('location', t.filters.location, options.locations, t.filters.allLocations)}
      {select('network', t.filters.network, options.networks, t.filters.allNetworks)}
      {select(
        'ceme_card',
        t.filters.cemeCard,
        options.ceme_cards,
        allowsCeme(filters.network) ? t.filters.allCemeCards : t.filters.onlyMobie,
        { disabled: !allowsCeme(filters.network) },
      )}
      {Object.values(filters).some(Boolean) && (
        <button onClick={() => onChange(NO_FILTERS)}>{t.filters.clear}</button>
      )}
    </div>
  )
}
