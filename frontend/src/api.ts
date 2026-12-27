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

export interface ImportReport {
  new: number
  duplicates: number
  errors: { line: number; message: string }[]
}

async function request(
  path: string,
  method = 'GET',
  body?: ChargeInput | File,
): Promise<Response> {
  const isFile = body instanceof File
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && { 'Content-Type': isFile ? 'text/csv' : 'application/json' },
    body: isFile ? body : body && JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status}`)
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

/** Reports what importing the file would do, without registering anything. */
export async function checkImport(file: File): Promise<ImportReport> {
  return (await request('/charges/import?dry_run=true', 'POST', file)).json()
}

export async function importCharges(file: File): Promise<ImportReport> {
  return (await request('/charges/import', 'POST', file)).json()
}
