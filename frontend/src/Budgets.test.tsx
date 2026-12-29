import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ApiError, listBudgets, listOptions, saveBudget, type Budget } from './api'
import { Budgets } from './Budgets'
import { currentMonth } from './format'

vi.mock('./api', async (importOriginal) => {
  const { ApiError } = await importOriginal<typeof import('./api')>()
  return {
    ApiError,
    deleteBudget: vi.fn(),
    listBudgets: vi.fn(),
    listOptions: vi.fn(),
    saveBudget: vi.fn(),
  }
})

const budget: Budget = {
  id: 3,
  ceme_card: 'Cartão A',
  start_month: '2026-10',
  monthly_amount: '50.00',
}

beforeEach(() => {
  vi.mocked(listBudgets).mockResolvedValue([])
  vi.mocked(listOptions).mockResolvedValue({
    months: [],
    locations: [],
    networks: [],
    ceme_cards: [],
    without_vehicle: 0,
  })
  vi.mocked(saveBudget).mockResolvedValue()
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

async function addBudget() {
  await userEvent.type(screen.getByLabelText('Cartão CEME'), 'Cartão A')
  await userEvent.type(screen.getByLabelText('Valor mensal (€)'), '50,5')
  await userEvent.click(screen.getByRole('button', { name: 'Adicionar' }))
}

test('adds a budget from the current month', async () => {
  render(<Budgets />)
  await addBudget()
  expect(saveBudget).toHaveBeenCalledWith(
    { ceme_card: 'Cartão A', start_month: currentMonth(), monthly_amount: '50.5' },
    undefined,
  )
})

test('edits a budget', async () => {
  vi.mocked(listBudgets).mockResolvedValue([budget])
  render(<Budgets />)
  await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
  await userEvent.selectOptions(screen.getByLabelText('A partir de'), 'novembro')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }))

  const { id, ...rest } = budget
  expect(saveBudget).toHaveBeenCalledWith({ ...rest, start_month: '2026-11' }, id)
})

test('explains a repeated card and month', async () => {
  vi.mocked(saveBudget).mockRejectedValue(new ApiError('conflict', 409))
  render(<Budgets />)
  await addBudget()
  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/já tem um plafond/))
})
