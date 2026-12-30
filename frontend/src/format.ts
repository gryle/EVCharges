const localDate = (month: string) => new Date(`${month}-01T00:00`)

/** How each language writes numbers, amounts and dates. */
export function createFormat(locale: string) {
  const formatNumber = (value: string) =>
    Number(value).toLocaleString(locale, { maximumFractionDigits: 3 })
  const decimalSeparator = (0.1).toLocaleString(locale).charAt(1)

  return {
    formatNumber,
    formatKwh: (kwh: string) => `${formatNumber(kwh)} kWh`,
    formatCost: (cost: string) =>
      Number(cost).toLocaleString(locale, { style: 'currency', currency: 'EUR' }),
    formatCostPerKwh: (cost: string) =>
      Number(cost).toLocaleString(locale, {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
      }),
    // For the inputs, which accept both separators whatever the language.
    formatInput: (value: string) => value.replace('.', decimalSeparator),
    formatDate: (date: string) =>
      new Date(`${date}T00:00`).toLocaleDateString(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    // `month` is YYYY-MM.
    formatMonth: (month: string) =>
      localDate(month).toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
    formatShortMonth: (month: string) =>
      `${localDate(month).toLocaleDateString(locale, { month: 'short' })} ${month.slice(0, 4)}`,
    monthNames: Array.from({ length: 12 }, (_, month) =>
      new Date(2000, month, 1).toLocaleDateString(locale, { month: 'long' }),
    ),
  }
}

/** Writes a count and its noun, for example "1 carregamento" or "2 carregamentos". */
export function createCount(locale: string) {
  const rules = new Intl.PluralRules(locale)
  return (total: number, one: string, many: string) =>
    `${total.toLocaleString(locale)} ${rules.select(total) === 'one' ? one : many}`
}

// sv-SE formats dates as YYYY-MM-DD, in local time.
export const currentMonth = () => new Date().toLocaleDateString('sv-SE').slice(0, 7)
