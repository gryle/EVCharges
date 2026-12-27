export const formatDate = (date: string) => date.split('-').reverse().join('/')

export const formatNumber = (value: string) =>
  Number(value).toLocaleString('pt-PT', { maximumFractionDigits: 3 })

export const formatKwh = (kwh: string) => `${formatNumber(kwh)} kWh`

export const formatCost = (cost: string) =>
  Number(cost).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' })

export const formatCostPerKwh = (cost: string) =>
  `${Number(cost).toLocaleString('pt-PT', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} €`

// `month` is YYYY-MM.
export const formatMonth = (month: string) =>
  new Date(`${month}-01T00:00`).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })

export const formatShortMonth = (month: string) =>
  `${new Date(`${month}-01T00:00`).toLocaleDateString('pt-PT', { month: 'short' })} ${month.slice(0, 4)}`

// sv-SE formats dates as YYYY-MM-DD, in local time.
export const currentMonth = () => new Date().toLocaleDateString('sv-SE').slice(0, 7)
