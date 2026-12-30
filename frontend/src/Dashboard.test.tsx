import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getStats, listOptions, type Stats } from './api'
import { NO_FILTERS } from './ChargeFilterBar'
import { Dashboard } from './Dashboard'

vi.mock('./api')

const stats: Stats = {
  kwh: '50.500',
  cost: '65.00',
  cost_per_kwh: '1.2871',
  budget_month: '2026-12',
  budget_remaining: '-35.00',
  months: [
    {
      month: '2026-12',
      kwh: '50.500',
      cost: '65.00',
      cost_per_kwh: '1.2871',
      budget_remaining: '-35.00',
    },
    { month: '2026-11', kwh: '0.000', cost: '0.00', cost_per_kwh: null, budget_remaining: null },
  ],
  all_time_cost_per_kwh: '0.4478',
  budgets: [
    {
      ceme_card: 'Cartão A',
      monthly_amount: '40.00',
      carried_over: '-10.00',
      spent: '65.00',
      remaining: '-35.00',
    },
  ],
}

beforeEach(() => {
  vi.mocked(getStats).mockResolvedValue(stats)
  vi.mocked(listOptions).mockResolvedValue({
    months: ['2026-12'],
    locations: ['Braga', 'Lisboa'],
    networks: ['Mobi.e', 'Tesla'],
    ceme_cards: ['Cartão A'],
    without_vehicle: 0,
  })
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

const tile = (label: string) =>
  screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent

test('shows the metrics of the month', async () => {
  render(<Dashboard />)
  await screen.findByRole('option', { name: '12/2026' })
  await userEvent.selectOptions(screen.getByLabelText('Filtrar por mês'), '12/2026')
  await screen.findByText('Custo/kWh no mês')

  expect(tile('kWh')).toBe('50,5')
  expect(tile('Custo')).toMatch(/^65,00\s€$/)
  expect(tile('Plafond remanescente')).toMatch(/^-35,00\s€$/)
  expect(tile('Custo/kWh no mês')).toMatch(/^1,287\s€$/)
  expect(tile('Custo/kWh desde sempre')).toMatch(/^0,448\s€$/)
  expect(screen.getByText(/− 10,00\s€ de excesso anterior/)).toBeTruthy()
  expect(screen.getByText('a descontar no mês seguinte')).toBeTruthy()

  const november = screen.getByRole('row', { name: /nov.* 2026/ })
  expect(within(november).getAllByText('—')).toHaveLength(2)
})

test('starts with all the months and applies every filter', async () => {
  render(<Dashboard />)
  await screen.findByRole('option', { name: 'Braga' })
  expect(getStats).toHaveBeenCalledWith(NO_FILTERS)
  expect(await screen.findByRole('heading', { name: 'Todos os meses' })).toBeTruthy()
  // It would repeat the all-time one.
  expect(screen.queryByText('Custo/kWh no mês')).toBeNull()

  await userEvent.selectOptions(screen.getByLabelText('Filtrar por mês'), '12/2026')
  await userEvent.selectOptions(screen.getByLabelText('Filtrar por rede'), 'Mobi.e')
  await userEvent.selectOptions(screen.getByLabelText('Filtrar por CEME'), 'Cartão A')
  await userEvent.selectOptions(screen.getByLabelText('Filtrar por local'), 'Braga')
  expect(getStats).toHaveBeenLastCalledWith({
    month: '2026-12',
    network: 'Mobi.e',
    ceme_card: 'Cartão A',
    location: 'Braga',
  })
  expect(await screen.findByRole('heading', { name: '12 meses até dezembro de 2026' })).toBeTruthy()
})

test('pages through all the months and goes back to the first page when filtering', async () => {
  const months = Array.from({ length: 30 }, (_, index) => ({
    ...stats.months[0]!,
    month: `${2026 - Math.floor(index / 12)}-${String(12 - (index % 12)).padStart(2, '0')}`,
  }))
  vi.mocked(getStats).mockResolvedValue({ ...stats, months })
  render(<Dashboard />)
  await screen.findByText('Página 1 de 3')
  expect(screen.getAllByRole('row')).toHaveLength(13)

  await userEvent.click(screen.getByRole('button', { name: 'Seguinte' }))
  await userEvent.click(screen.getByRole('button', { name: 'Seguinte' }))
  expect(screen.getAllByRole('row')).toHaveLength(7)
  expect(screen.getByRole('row', { name: /jul.* 2024/ })).toBeTruthy()

  await userEvent.selectOptions(screen.getByLabelText('Filtrar por local'), 'Braga')
  expect(await screen.findByText('Página 1 de 3')).toBeTruthy()
})

test('ignores an answer for filters that have already changed', async () => {
  let answerFirst: (answer: Stats) => void = () => {}
  vi.mocked(getStats).mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
  render(<Dashboard />)
  await screen.findByRole('option', { name: 'Tesla' })
  await userEvent.selectOptions(screen.getByLabelText('Filtrar por rede'), 'Tesla')
  await screen.findByText('Custo/kWh desde sempre')

  answerFirst({ ...stats, kwh: '1.000' })
  await Promise.resolve()
  expect(tile('kWh')).toBe('50,5')
})

test('says when the statistics cannot be loaded', async () => {
  vi.mocked(getStats).mockRejectedValue(new Error('500'))
  render(<Dashboard />)
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/estatísticas/))
})
