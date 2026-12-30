import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'
import {
  assignVehicle,
  checkImport,
  deleteCharge,
  importCharges,
  listCharges,
  listOptions,
  listVehicles,
  saveCharge,
  type Charge,
} from './api'

vi.mock('./api', { spy: true })

const vehicle = { id: 1, brand: 'Renault', model: 'Zoe', plate: 'AA-00-BB' }
const second = { id: 2, brand: 'Kia', model: 'EV3', plate: 'CC-11-DD' }

const charge: Charge = {
  id: 7,
  vehicle_id: 1,
  date: '2026-12-20',
  kwh: '32.450',
  cost: '12.98',
  location: 'Lisboa',
  network: 'Mobi.e',
  ceme_card: 'Cartão A',
  comments: 'Posto lento',
  cost_per_kwh: '0.4000',
}

beforeEach(() => {
  vi.mocked(listCharges).mockResolvedValue({ items: [], total: 0 })
  vi.mocked(listOptions).mockResolvedValue({
    months: ['2026-12'],
    locations: ['Lisboa'],
    networks: ['Mobi.e'],
    ceme_cards: ['Cartão A'],
    without_vehicle: 0,
  })
  vi.mocked(listVehicles).mockResolvedValue([vehicle])
  vi.mocked(assignVehicle).mockResolvedValue()
  vi.mocked(deleteCharge).mockResolvedValue()
  Element.prototype.scrollIntoView = vi.fn()
  vi.mocked(saveCharge).mockResolvedValue()
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

async function fillForm(network: string) {
  await userEvent.type(await screen.findByLabelText('kWh'), '32,45')
  await userEvent.type(screen.getByLabelText('Custo (€)'), '12,98')
  await userEvent.type(screen.getByLabelText('Local'), 'Lisboa')
  await userEvent.type(screen.getByLabelText('Rede'), network)
}

test('registers a Mobi.e charge with its CEME card and decimal commas', async () => {
  render(<App />)
  await fillForm('mobi.e')
  await userEvent.type(screen.getByLabelText('Cartão CEME'), 'Cartão A')
  await userEvent.click(screen.getByRole('button', { name: 'Registar' }))

  expect(saveCharge).toHaveBeenCalledWith(
    expect.objectContaining({ kwh: '32.45', cost: '12.98', ceme_card: 'Cartão A' }),
    undefined,
  )
})

test('drops the CEME card when the network is not Mobi.e', async () => {
  render(<App />)
  await fillForm('Mobi.e')
  await userEvent.type(screen.getByLabelText('Cartão CEME'), 'Cartão A')
  await userEvent.clear(screen.getByLabelText('Rede'))
  await userEvent.type(screen.getByLabelText('Rede'), 'Tesla')

  expect(screen.queryByLabelText('Cartão CEME')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Registar' }))
  expect(saveCharge).toHaveBeenCalledWith(
    expect.objectContaining({ network: 'Tesla', ceme_card: null }),
    undefined,
  )
})

test('edits an existing charge', async () => {
  vi.mocked(listCharges).mockResolvedValue({ items: [charge], total: 1 })
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
  await userEvent.clear(screen.getByLabelText('Custo (€)'))
  await userEvent.type(screen.getByLabelText('Custo (€)'), '10')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }))

  const { id, cost_per_kwh: _, ...rest } = charge
  expect(saveCharge).toHaveBeenCalledWith({ ...rest, kwh: '32.45', cost: '10' }, id)
})

test('registers comments and clears them for the next charge', async () => {
  render(<App />)
  await fillForm('Tesla')
  await userEvent.type(screen.getByLabelText('Comentários'), ' Posto lento ')
  await userEvent.click(screen.getByRole('button', { name: 'Registar' }))

  expect(saveCharge).toHaveBeenCalledWith(
    expect.objectContaining({ comments: 'Posto lento' }),
    undefined,
  )
  await waitFor(() =>
    expect(screen.getByLabelText<HTMLTextAreaElement>('Comentários').value).toBe(''),
  )
})

test('lists the comments and the cost per kWh', async () => {
  vi.mocked(listCharges).mockResolvedValue({ items: [charge], total: 1 })
  render(<App />)
  expect(await screen.findByText('Posto lento')).toBeTruthy()
  expect(screen.getByText('0,400 €/kWh')).toBeTruthy()
})

test('keeps what was typed when saving fails', async () => {
  vi.mocked(saveCharge).mockRejectedValue(new Error('500'))
  render(<App />)
  await fillForm('Tesla')
  await userEvent.click(screen.getByRole('button', { name: 'Registar' }))

  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/guardar/))
  expect(screen.getByLabelText<HTMLInputElement>('kWh').value).toBe('32,45')
})

const NO_FILTERS = { month: '', location: '', network: '', ceme_card: '' }

test('moves between pages and goes back to the first one when filtering', async () => {
  vi.mocked(listCharges).mockResolvedValue({ items: [charge], total: 120 })
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Seguinte' }))
  expect(listCharges).toHaveBeenLastCalledWith(NO_FILTERS, 50)
  await screen.findByText('Página 2 de 3')

  await userEvent.selectOptions(screen.getByLabelText('Filtrar por mês'), '12/2026')
  expect(listCharges).toHaveBeenLastCalledWith({ ...NO_FILTERS, month: '2026-12' }, 0)
})

test('steps back when the last page becomes empty', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.mocked(listCharges).mockResolvedValue({ items: [charge], total: 51 })
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Seguinte' }))
  await screen.findByText('Página 2 de 2')

  vi.mocked(listCharges).mockImplementation(async (_, offset) =>
    offset === 0 ? { items: [charge], total: 50 } : { items: [], total: 50 },
  )
  await userEvent.click(screen.getByRole('button', { name: 'Apagar' }))
  await waitFor(() => expect(listCharges).toHaveBeenLastCalledWith(NO_FILTERS, 0))
})

test('ignores a slow answer to an earlier query', async () => {
  let answerFirst!: (page: { items: Charge[]; total: number }) => void
  vi.mocked(listCharges)
    .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
    .mockResolvedValue({ items: [{ ...charge, location: 'Porto' }], total: 1 })
  render(<App />)
  await screen.findByRole('option', { name: '12/2026' })
  await userEvent.selectOptions(screen.getByLabelText('Filtrar por mês'), '12/2026')
  await screen.findByText('Porto')

  await act(async () => answerFirst({ items: [{ ...charge, location: 'Faro' }], total: 1 }))
  expect(screen.queryByText('Faro')).toBeNull()
})

test('shows the imported charges', async () => {
  const report = { new: 1, duplicates: 0, errors: [] }
  vi.mocked(checkImport).mockResolvedValue(report)
  vi.mocked(importCharges).mockResolvedValue(report)
  render(<App />)
  await screen.findByText('Ainda não há carregamentos registados.')
  vi.mocked(listCharges).mockResolvedValue({ items: [charge], total: 1 })

  await userEvent.click(screen.getByText('Importar de CSV'))
  await userEvent.upload(screen.getByLabelText('Ficheiro CSV'), new File(['data'], 'a.csv'))
  await userEvent.click(await screen.findByRole('button', { name: 'Importar 1 carregamento' }))
  expect(await screen.findByRole('button', { name: 'Editar' })).toBeTruthy()
})

test('exports the charges that match the filters', async () => {
  vi.mocked(listCharges).mockResolvedValue({ items: [charge], total: 1 })
  render(<App />)
  const link = await screen.findByRole('link', { name: 'Exportar para CSV' })
  expect(link.getAttribute('href')).toBe('/api/charges/export')

  await userEvent.selectOptions(screen.getByLabelText('Filtrar por mês'), '12/2026')
  await userEvent.selectOptions(screen.getByLabelText('Filtrar por CEME'), 'Cartão A')
  expect(link.getAttribute('href')).toBe(
    '/api/charges/export?month=2026-12&ceme_card=Cart%C3%A3o+A',
  )
})

test('has nothing to export without charges', async () => {
  render(<App />)
  await screen.findByText('Ainda não há carregamentos registados.')
  expect(screen.queryByRole('link', { name: 'Exportar para CSV' })).toBeNull()
})

test('registers the charge in the only vehicle', async () => {
  render(<App />)
  await fillForm('Tesla')
  await userEvent.click(screen.getByRole('button', { name: 'Registar' }))
  expect(saveCharge).toHaveBeenCalledWith(expect.objectContaining({ vehicle_id: 1 }), undefined)
})

test('asks which vehicle was charged when there are several', async () => {
  vi.mocked(listVehicles).mockResolvedValue([vehicle, second])
  render(<App />)
  await fillForm('Tesla')
  await userEvent.click(screen.getByRole('button', { name: 'Registar' }))
  expect(saveCharge).not.toHaveBeenCalled()

  await userEvent.selectOptions(screen.getByLabelText('Veículo'), 'Kia EV3 · CC-11-DD')
  await userEvent.click(screen.getByRole('button', { name: 'Registar' }))
  expect(saveCharge).toHaveBeenCalledWith(expect.objectContaining({ vehicle_id: 2 }), undefined)
})

test('asks for a vehicle before the first charge', async () => {
  vi.mocked(listVehicles).mockResolvedValue([])
  render(<App />)
  const link = await screen.findByRole('link', { name: 'regista primeiro o teu veículo' })
  expect(link.getAttribute('href')).toBe('#veiculos')
  expect(screen.queryByRole('button', { name: 'Registar' })).toBeNull()
})

test('gives a vehicle to the charges from before there were vehicles', async () => {
  vi.mocked(listVehicles).mockResolvedValue([vehicle, second])
  const options = { months: [], locations: [], networks: [], ceme_cards: [] }
  vi.mocked(listOptions).mockResolvedValue({ ...options, without_vehicle: 3 })
  vi.mocked(listCharges).mockResolvedValue({ items: [{ ...charge, vehicle_id: null }], total: 1 })
  render(<App />)
  await screen.findByText('3 carregamentos sem veículo')
  expect(screen.getByText('Sem veículo')).toBeTruthy()

  vi.mocked(listOptions).mockResolvedValue({ ...options, without_vehicle: 0 })
  await userEvent.selectOptions(screen.getByLabelText('Veículo a associar'), 'Kia EV3 · CC-11-DD')
  await userEvent.click(screen.getByRole('button', { name: 'Associar a todos' }))
  expect(assignVehicle).toHaveBeenCalledWith(2)
  await waitFor(() => expect(screen.queryByText('3 carregamentos sem veículo')).toBeNull())
})
