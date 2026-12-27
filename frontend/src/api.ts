export interface ChargeInput {
  date: string
  // Decimals travel as strings so they never lose precision.
  kwh: string
  cost: string
  location: string
  network: string
  ceme_card: string | null
}

export interface Charge extends ChargeInput {
  id: number
}

export const PAGE_SIZE = 50

export interface ChargePage {
  items: Charge[]
  // How many charges match the filters, over all pages.
  total: number
}

// An empty string means "all".
export interface ChargeFilters {
  month: string
  location: string
  network: string
  ceme_card: string
}

export interface ChargeOptions {
  months: string[]
  locations: string[]
  networks: string[]
  ceme_cards: string[]
}

// Months travel as YYYY-MM.
export interface BudgetInput {
  ceme_card: string
  start_month: string
  monthly_amount: string
}

export interface Budget extends BudgetInput {
  id: number
}

export interface MonthStats {
  month: string
  kwh: string
  cost: string
  cost_per_kwh: string | null
  budget_remaining: string | null
}

export interface BudgetStatus {
  ceme_card: string
  monthly_amount: string
  carried_over: string // negative after a month that exceeded the budget
  spent: string
  remaining: string // negative when exceeded
}

export interface Stats {
  months: MonthStats[]
  all_time_cost_per_kwh: string | null
  budgets: BudgetStatus[]
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request(
  path: string,
  method = 'GET',
  body?: ChargeInput | BudgetInput,
): Promise<Response> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) {
    throw new ApiError(`${method} ${path}: ${response.status}`, response.status)
  }
  return response
}

export async function listCharges(filters: ChargeFilters, offset: number): Promise<ChargePage> {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) })
  for (const [name, value] of Object.entries(filters)) if (value) params.set(name, value)
  return (await request(`/charges?${params}`)).json()
}

export async function listOptions(): Promise<ChargeOptions> {
  return (await request('/charges/options')).json()
}

export async function saveCharge(charge: ChargeInput, id?: number): Promise<void> {
  await (id === undefined
    ? request('/charges', 'POST', charge)
    : request(`/charges/${id}`, 'PUT', charge))
}

export async function deleteCharge(id: number): Promise<void> {
  await request(`/charges/${id}`, 'DELETE')
}

export async function getStats(filters: ChargeFilters): Promise<Stats> {
  const set = Object.entries(filters).filter(([, value]) => value)
  return (await request(`/stats?${new URLSearchParams(set)}`)).json()
}

export async function listBudgets(): Promise<Budget[]> {
  return (await request('/budgets')).json()
}

export async function saveBudget(budget: BudgetInput, id?: number): Promise<void> {
  await (id === undefined
    ? request('/budgets', 'POST', budget)
    : request(`/budgets/${id}`, 'PUT', budget))
}

export async function deleteBudget(id: number): Promise<void> {
  await request(`/budgets/${id}`, 'DELETE')
}
