import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getStats, listOptions, type Stats } from './api'
import { Dashboard } from './Dashboard'
import { currentMonth } from './format'

vi.mock('./api')

const stats: Stats = {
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
    months: [],
    locations: ['Braga', 'Lisboa'],
    networks: ['Mobi.e', 'Tesla'],
    ceme_cards: ['Cartão A'],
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
  await screen.findByText('Custo/kWh no mês')

  expect(tile('kWh')).toBe('50,5')
  expect(tile('Custo')).toMatch(/^65,00\s€$/)
  expect(tile('Plafond remanescente')).toMatch(/^-35,00\s€$/)
  expect(tile('Custo/kWh no mês')).toBe('1,287 €')
  expect(tile('Custo/kWh desde sempre')).toBe('0,448 €')
  expect(screen.getByText(/− 10,00\s€ de excesso anterior/)).toBeTruthy()
  expect(screen.getByText('a descontar no mês seguinte')).toBeTruthy()

  const november = screen.getByRole('row', { name: /nov.* 2026/ })
  expect(within(november).getAllByText('—')).toHaveLength(2)
})

test('starts in the current month and applies every filter', async () => {
  render(<Dashboard />)
  await screen.findByRole('option', { name: 'Braga' })
  expect(getStats).toHaveBeenCalledWith({
    month: currentMonth(),
    network: '',
    ceme_card: '',
    location: '',
  })

  await userEvent.selectOptions(screen.getByLabelText('Mês'), 'fevereiro')
  await userEvent.selectOptions(screen.getByLabelText('Ano'), '2025')
  await userEvent.selectOptions(screen.getByLabelText('Rede'), 'Mobi.e')
  await userEvent.selectOptions(screen.getByLabelText('Cartão CEME'), 'Cartão A')
  await userEvent.selectOptions(screen.getByLabelText('Local'), 'Braga')
  expect(getStats).toHaveBeenLastCalledWith({
    month: '2025-02',
    network: 'Mobi.e',
    ceme_card: 'Cartão A',
    location: 'Braga',
  })
})

test('ignores an answer for filters that have already changed', async () => {
  let answerFirst: (answer: Stats) => void = () => {}
  vi.mocked(getStats).mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
  render(<Dashboard />)
  await screen.findByRole('option', { name: 'Tesla' })
  await userEvent.selectOptions(screen.getByLabelText('Rede'), 'Tesla')
  await screen.findByText('Custo/kWh no mês')

  answerFirst({ ...stats, months: [{ ...stats.months[0]!, kwh: '1.000' }] })
  await Promise.resolve()
  expect(tile('kWh')).toBe('50,5')
})

test('says when the statistics cannot be loaded', async () => {
  vi.mocked(getStats).mockRejectedValue(new Error('500'))
  render(<Dashboard />)
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/estatísticas/))
})
