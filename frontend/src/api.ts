export interface ChargeInput {
  date: string
  // Decimals travel as strings so they never lose precision.
  kwh: string
  cost: string
  location: string
  network: string
  ceme_card: string | null
  comments: string | null
}

export interface Charge extends ChargeInput {
  id: number
  cost_per_kwh: string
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
  // In the chosen month or, without one, in all of them.
  kwh: string
  cost: string
  cost_per_kwh: string | null
  all_time_cost_per_kwh: string | null
  // The chosen month or, without one, the current one.
  budget_month: string
  budget_remaining: string | null
  budgets: BudgetStatus[]
  months: MonthStats[] // newest first
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export interface ImportReport {
  new: number
  duplicates: number
  errors: { line: number; message: string }[]
}

async function request(
  path: string,
  method = 'GET',
  body?: ChargeInput | BudgetInput | File,
): Promise<Response> {
  const isFile = body instanceof File
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && { 'Content-Type': isFile ? 'text/csv' : 'application/json' },
    body: isFile ? body : body && JSON.stringify(body),
  })
  if (!response.ok) {
    throw new ApiError(`${method} ${path}: ${response.status}`, response.status)
  }
  return response
}

const activeFilters = (filters: ChargeFilters) =>
  Object.entries(filters).filter(([, value]) => value)

/** The address of a CSV with every charge that matches the filters, for a download link. */
export const exportUrl = (filters: ChargeFilters) => {
  const params = new URLSearchParams(activeFilters(filters)).toString()
  return `/api/charges/export${params && `?${params}`}`
}

export async function listCharges(filters: ChargeFilters, offset: number): Promise<ChargePage> {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) })
  for (const [name, value] of activeFilters(filters)) params.set(name, value)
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
  return (await request(`/stats?${new URLSearchParams(activeFilters(filters))}`)).json()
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

/** Reports what importing the file would do, without registering anything. */
export async function checkImport(file: File): Promise<ImportReport> {
  return (await request('/charges/import?dry_run=true', 'POST', file)).json()
}

export async function importCharges(file: File): Promise<ImportReport> {
  return (await request('/charges/import', 'POST', file)).json()
}
