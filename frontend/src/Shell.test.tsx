import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { Shell } from './Shell'

vi.mock('./Account', () => ({
  Account: ({ username }: { username: string }) => <h1>Conta de {username}</h1>,
}))
vi.mock('./App', () => ({ App: () => <h1>Carregamentos</h1> }))
vi.mock('./Dashboard', () => ({ Dashboard: () => <h1>Dashboard</h1> }))
vi.mock('./Budgets', () => ({ Budgets: () => <h1>Plafonds</h1> }))
vi.mock('./Vehicles', () => ({ Vehicles: () => <h1>Veículos</h1> }))

afterEach(cleanup)

test('follows the address and marks the current page', async () => {
  const onLogout = vi.fn()
  render(<Shell username="nuno" onLogout={onLogout} />)
  expect(screen.getByRole('heading').textContent).toBe('Carregamentos')

  window.location.hash = '#dashboard'
  await screen.findByRole('heading', { name: 'Dashboard' })
  expect(screen.getByRole('link', { current: 'page' }).textContent).toBe('Dashboard')

  await userEvent.click(screen.getByRole('link', { name: 'nuno' }))
  await screen.findByRole('heading', { name: 'Conta de nuno' })
  expect(screen.getByRole('link', { current: 'page' }).textContent).toBe('nuno')

  await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
  expect(onLogout).toHaveBeenCalledOnce()
})
