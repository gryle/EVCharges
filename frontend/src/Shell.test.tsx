import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { Shell } from './Shell'

vi.mock('./App', () => ({ App: () => <h1>Carregamentos</h1> }))
vi.mock('./Dashboard', () => ({ Dashboard: () => <h1>Dashboard</h1> }))
vi.mock('./Budgets', () => ({ Budgets: () => <h1>Plafonds</h1> }))

afterEach(cleanup)

test('follows the address and marks the current page', async () => {
  render(<Shell />)
  expect(screen.getByRole('heading').textContent).toBe('Carregamentos')

  window.location.hash = '#dashboard'
  await screen.findByRole('heading', { name: 'Dashboard' })
  expect(screen.getByRole('link', { current: 'page' }).textContent).toBe('Dashboard')
})
