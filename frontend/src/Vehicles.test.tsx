import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ApiError, deleteVehicle, listVehicles, saveVehicle } from './api'
import { Vehicles } from './Vehicles'

vi.mock('./api', { spy: true })

const vehicle = { id: 1, brand: 'Renault', model: 'Zoe', plate: 'AA-00-BB' }

beforeEach(() => {
  vi.mocked(listVehicles).mockResolvedValue([vehicle])
  vi.mocked(saveVehicle).mockResolvedValue()
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

async function add() {
  await userEvent.type(screen.getByLabelText('Marca'), 'Kia')
  await userEvent.type(screen.getByLabelText('Modelo'), 'EV3')
  await userEvent.type(screen.getByLabelText('Matrícula'), 'cc11dd')
  await userEvent.click(screen.getByRole('button', { name: 'Adicionar' }))
}

test('adds a vehicle', async () => {
  render(<Vehicles />)
  await add()
  expect(saveVehicle).toHaveBeenCalledWith(
    { brand: 'Kia', model: 'EV3', plate: 'cc11dd' },
    undefined,
  )
})

test('edits a vehicle', async () => {
  render(<Vehicles />)
  await userEvent.click(await screen.findByRole('button', { name: 'Editar' }))
  await userEvent.type(screen.getByLabelText('Modelo'), ' 2')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar alterações' }))
  const { id, ...rest } = vehicle
  expect(saveVehicle).toHaveBeenCalledWith({ ...rest, model: 'Zoe 2' }, id)
})

test('explains a repeated plate and a vehicle in use', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  vi.mocked(saveVehicle).mockRejectedValue(new ApiError('conflict', 409))
  vi.mocked(deleteVehicle).mockRejectedValue(new ApiError('conflict', 409))
  render(<Vehicles />)
  await add()
  expect((await screen.findByRole('alert')).textContent).toMatch(/esta matrícula/)

  await userEvent.click(screen.getByRole('button', { name: 'Apagar' }))
  expect((await screen.findByText(/tem carregamentos registados/)).role).toBe('alert')
})
