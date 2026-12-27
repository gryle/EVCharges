import { currentMonth } from './format'

const MONTH_NAMES = Array.from({ length: 12 }, (_, month) =>
  new Date(2000, month, 1).toLocaleDateString('pt-PT', { month: 'long' }),
)
const FIRST_YEAR = 2010

interface Props {
  label?: string
  value: string // YYYY-MM
  onChange: (month: string) => void
}

// Two selects, because Firefox and Safari have no picker for <input type="month">.
export function MonthFields({ label = 'Mês', value, onChange }: Props) {
  const [year = '', month = ''] = value.split('-')
  const lastYear = Number(currentMonth().slice(0, 4)) + 1
  const years = Array.from({ length: lastYear - FIRST_YEAR + 1 }, (_, i) => String(lastYear - i))
  if (!years.includes(year)) years.push(year)

  return (
    <div className="month-fields">
      <label>
        {label}
        <select value={month} onChange={(event) => onChange(`${year}-${event.target.value}`)}>
          {MONTH_NAMES.map((name, index) => (
            <option key={name} value={String(index + 1).padStart(2, '0')}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Ano
        <select value={year} onChange={(event) => onChange(`${event.target.value}-${month}`)}>
          {years.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    </div>
  )
}
