import type { Language } from './i18n'

export interface User {
  id: number
  username: string
  language: Language | null // null until the user chooses one
}

export interface Credentials {
  username: string
  password: string
}

export interface PasswordChange {
  current_password: string
  new_password: string
}

export interface AuthStatus {
  user: User | null
  setup_required: boolean // there are no users yet
  registration_open: boolean
}

export interface VehicleInput {
  brand: string
  model: string
  plate: string
}

export interface Vehicle extends VehicleInput {
  id: number
}

export interface ChargeInput {
  vehicle_id: number
  date: string
  // Decimals travel as strings so they never lose precision.
  kwh: string
  cost: string
  location: string
  network: string
  ceme_card: string | null
  comments: string | null
}

export interface Charge extends Omit<ChargeInput, 'vehicle_id'> {
  id: number
  vehicle_id: number | null // null only in charges from before there were vehicles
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
  without_vehicle: number // how many charges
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

// The same codes as Problem in backend/app/schemas.py.
export type ProblemCode =
  | 'vehicle_id'
  | 'date'
  | 'kwh'
  | 'cost'
  | 'location'
  | 'network'
  | 'ceme_card'
  | 'comments'
  | 'ceme_card_network'
  | 'extra_columns'
  | 'quotes'
  | 'empty'
  | 'only_header'
  | 'not_text'
  | 'unknown_column'
  | 'repeated_column'
  | 'missing_columns'

export interface ImportReport {
  new: number
  duplicates: number
  errors: { line: number; problems: { code: ProblemCode; columns: string }[] }[]
}

// Sent to the window when the server no longer accepts the session.
export const SESSION_ENDED = 'evcharges:session-ended'

async function request(
  path: string,
  method = 'GET',
  body?:
    | ChargeInput
    | BudgetInput
    | VehicleInput
    | Credentials
    | PasswordChange
    | { vehicle_id: number }
    | { language: Language }
    | File,
): Promise<Response> {
  const isFile = body instanceof File
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && { 'Content-Type': isFile ? 'text/csv' : 'application/json' },
    body: isFile ? body : body && JSON.stringify(body),
  })
  if (!response.ok) {
    // In a login, it means that the credentials are wrong.
    if (response.status === 401 && path !== '/auth/login') {
      window.dispatchEvent(new Event(SESSION_ENDED))
    }
    throw new ApiError(`${method} ${path}: ${response.status}`, response.status)
  }
  return response
}

export async function getAuthStatus(): Promise<AuthStatus> {
  return (await request('/auth/status')).json()
}

export async function register(credentials: Credentials): Promise<void> {
  await request('/auth/register', 'POST', credentials)
}

export async function login(credentials: Credentials): Promise<void> {
  await request('/auth/login', 'POST', credentials)
}

/** Also ends the sessions of the user in other browsers. */
export async function changePassword(change: PasswordChange): Promise<void> {
  await request('/auth/password', 'POST', change)
}

export async function changeLanguage(language: Language): Promise<void> {
  await request('/auth/language', 'PUT', { language })
}

export async function logout(): Promise<void> {
  await request('/auth/logout', 'POST')
}

export async function listVehicles(): Promise<Vehicle[]> {
  return (await request('/vehicles')).json()
}

export async function saveVehicle(vehicle: VehicleInput, id?: number): Promise<void> {
  await (id === undefined
    ? request('/vehicles', 'POST', vehicle)
    : request(`/vehicles/${id}`, 'PUT', vehicle))
}

export async function deleteVehicle(id: number): Promise<void> {
  await request(`/vehicles/${id}`, 'DELETE')
}

/** Gives the vehicle to every charge that has none. */
export async function assignVehicle(vehicleId: number): Promise<void> {
  await request('/charges/assign-vehicle', 'POST', { vehicle_id: vehicleId })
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

// `vehicle` is the id of the vehicle of the rows without a plate, or empty.
const importPath = (vehicle: string, dryRun: boolean) =>
  `/charges/import?dry_run=${dryRun}${vehicle && `&vehicle_id=${vehicle}`}`

/** Reports what importing the file would do, without registering anything. */
export async function checkImport(file: File, vehicle: string): Promise<ImportReport> {
  return (await request(importPath(vehicle, true), 'POST', file)).json()
}

export async function importCharges(file: File, vehicle: string): Promise<ImportReport> {
  return (await request(importPath(vehicle, false), 'POST', file)).json()
}
