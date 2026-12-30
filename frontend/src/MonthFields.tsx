import { currentMonth } from './format'
import { useI18n } from './i18n'

const FIRST_YEAR = 2010

interface Props {
  label: string
  value: string // YYYY-MM
  onChange: (month: string) => void
}

// Two selects, because Firefox and Safari have no picker for <input type="month">.
export function MonthFields({ label, value, onChange }: Props) {
  const { t, monthNames } = useI18n()
  const [year = '', month = ''] = value.split('-')
  const lastYear = Number(currentMonth().slice(0, 4)) + 1
  const years = Array.from({ length: lastYear - FIRST_YEAR + 1 }, (_, i) => String(lastYear - i))
  if (!years.includes(year)) years.push(year)

  return (
    <div className="month-fields">
      <label>
        {label}
        <select value={month} onChange={(event) => onChange(`${year}-${event.target.value}`)}>
          {monthNames.map((name, index) => (
            <option key={name} value={String(index + 1).padStart(2, '0')}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t.year}
        <select value={year} onChange={(event) => onChange(`${event.target.value}-${month}`)}>
          {years.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    </div>
  )
}
