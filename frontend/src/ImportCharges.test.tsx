import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { checkImport, importCharges } from './api'
import { ImportCharges } from './ImportCharges'

vi.mock('./api')

const vehicles = [
  { id: 1, brand: 'Renault', model: 'Zoe', plate: 'AA-00-BB' },
  { id: 2, brand: 'Kia', model: 'EV3', plate: 'CC-11-DD' },
]
const file = new File(['data;kwh'], 'carregamentos.csv', { type: 'text/csv' })

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

async function choose() {
  const onImported = vi.fn()
  render(<ImportCharges vehicles={vehicles} onImported={onImported} />)
  await userEvent.click(screen.getByText('Importar de CSV'))
  await userEvent.upload(screen.getByLabelText('Ficheiro CSV'), file)
  return onImported
}

test('imports only after the summary is confirmed', async () => {
  vi.mocked(checkImport).mockResolvedValue({ new: 2, duplicates: 1, errors: [] })
  vi.mocked(importCharges).mockResolvedValue({ new: 2, duplicates: 1, errors: [] })
  const onImported = await choose()

  expect((await screen.findByRole('status')).textContent).toBe(
    'carregamentos.csv: 2 carregamentos novos e 1 já registado, que será ignorado.',
  )
  expect(importCharges).not.toHaveBeenCalled()

  await userEvent.click(screen.getByRole('button', { name: 'Importar 2 carregamentos' }))
  expect(await screen.findByText('2 carregamentos importados.')).toBeTruthy()
  expect(importCharges).toHaveBeenCalledWith(file, '')
  expect(onImported).toHaveBeenCalledOnce()
})

test('lists the errors by line and does not offer to import', async () => {
  const errors = Array.from({ length: 25 }, (_, index) => ({
    line: index + 2,
    problems: [
      { code: 'date' as const, columns: '' },
      { code: 'unknown_column' as const, columns: 'preço' },
    ],
  }))
  vi.mocked(checkImport).mockResolvedValue({ new: 0, duplicates: 0, errors })
  await choose()

  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toContain('tem 25 erros')
  expect(alert.textContent).toContain('Linha 2: data inválida (use AAAA-MM-DD ou DD/MM/AAAA); coluna desconhecida: preço')
  expect(alert.textContent).toContain('E mais 5.')
  expect(screen.queryByRole('button')).toBeNull()
})

test('has nothing to import when every charge is already registered', async () => {
  vi.mocked(checkImport).mockResolvedValue({ new: 0, duplicates: 3, errors: [] })
  await choose()

  expect((await screen.findByRole('status')).textContent).toContain('3 já registados')
  expect(screen.queryByRole('button')).toBeNull()
})

test('says so when the file cannot be sent', async () => {
  vi.mocked(checkImport).mockRejectedValue(new Error('413'))
  await choose()

  expect((await screen.findByRole('alert')).textContent).toMatch(/10 MB/)
})

test('checks the file again after another vehicle is chosen', async () => {
  vi.mocked(checkImport).mockResolvedValue({ new: 2, duplicates: 0, errors: [] })
  await choose()
  await screen.findByRole('button', { name: 'Importar 2 carregamentos' })

  await userEvent.selectOptions(screen.getByLabelText('Veículo das linhas sem matrícula'), '2')
  expect(screen.queryByRole('button', { name: 'Importar 2 carregamentos' })).toBeNull()
  await userEvent.upload(screen.getByLabelText('Ficheiro CSV'), file)
  expect(checkImport).toHaveBeenLastCalledWith(file, '2')
})
