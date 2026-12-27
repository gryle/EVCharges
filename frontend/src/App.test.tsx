import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'
import { listCharges, saveCharge, type Charge } from './api'

vi.mock('./api')

const charge: Charge = {
  id: 7,
  date: '2026-12-20',
  kwh: '32.450',
  cost: '12.98',
  location: 'Lisboa',
  network: 'Mobi.e',
  ceme_card: 'Cartão A',
}

beforeEach(() => {
  vi.mocked(listCharges).mockResolvedValue([])
  vi.mocked(saveCharge).mockResolvedValue()
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

async function fillForm(network: string) {
  await userEvent.type(screen.getByLabelText('kWh'), '32,45')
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
  vi.mocked(listCharges).mockResolvedValue([charge])
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
  await userEvent.clear(screen.getByLabelText('Custo (€)'))
  await userEvent.type(screen.getByLabelText('Custo (€)'), '10')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }))

  const { id, ...rest } = charge
  expect(saveCharge).toHaveBeenCalledWith({ ...rest, kwh: '32.45', cost: '10' }, id)
})

test('keeps what was typed when saving fails', async () => {
  vi.mocked(saveCharge).mockRejectedValue(new Error('500'))
  render(<App />)
  await fillForm('Tesla')
  await userEvent.click(screen.getByRole('button', { name: 'Registar' }))

  await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/guardar/))
  expect(screen.getByLabelText<HTMLInputElement>('kWh').value).toBe('32,45')
})
