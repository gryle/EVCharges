import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  ApiError,
  getAuthStatus,
  login,
  logout,
  register,
  SESSION_ENDED,
  type AuthStatus,
} from './api'
import { Auth } from './Auth'

vi.mock('./api', { spy: true })
vi.mock('./Shell', () => ({
  Shell: ({ username, onLogout }: { username: string; onLogout: () => void }) => (
    <button onClick={onLogout}>Sair de {username}</button>
  ),
}))

const LOGGED_OUT: AuthStatus = { user: null, setup_required: false, registration_open: true }
const LOGGED_IN: AuthStatus = { ...LOGGED_OUT, user: { id: 1, username: 'nuno', language: null } }

beforeEach(() => {
  vi.mocked(login).mockResolvedValue()
  vi.mocked(logout).mockResolvedValue()
  vi.mocked(register).mockResolvedValue()
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

async function fill(password: string, confirmation?: string) {
  await userEvent.type(await screen.findByLabelText('Utilizador'), 'nuno')
  await userEvent.type(screen.getByLabelText('Password'), password)
  if (confirmation !== undefined) {
    await userEvent.type(screen.getByLabelText('Repetir password'), confirmation)
  }
}

test('without users, only lets the first one be created', async () => {
  vi.mocked(getAuthStatus).mockResolvedValue({ ...LOGGED_OUT, setup_required: true })
  render(<Auth />)
  await fill('uma password', 'outra password')
  expect(screen.queryByRole('button', { name: 'Já tenho conta' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
  expect(screen.getByRole('alert').textContent).toMatch(/não são iguais/)
  expect(register).not.toHaveBeenCalled()

  await userEvent.clear(screen.getByLabelText('Repetir password'))
  await userEvent.type(screen.getByLabelText('Repetir password'), 'uma password')
  vi.mocked(getAuthStatus).mockResolvedValue(LOGGED_IN)
  await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
  expect(register).toHaveBeenCalledWith({ username: 'nuno', password: 'uma password' })
  expect(await screen.findByRole('button', { name: 'Sair de nuno' })).toBeTruthy()
})

test('logs in and out', async () => {
  vi.mocked(getAuthStatus).mockResolvedValue(LOGGED_OUT)
  vi.mocked(login).mockRejectedValueOnce(new ApiError('unauthorized', 401))
  render(<Auth />)
  await fill('uma password')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  expect((await screen.findByRole('alert')).textContent).toMatch(/errados/)

  vi.mocked(getAuthStatus).mockResolvedValue(LOGGED_IN)
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  vi.mocked(getAuthStatus).mockResolvedValue(LOGGED_OUT)
  await userEvent.click(await screen.findByRole('button', { name: 'Sair de nuno' }))
  expect(logout).toHaveBeenCalledOnce()
  expect(await screen.findByLabelText('Utilizador')).toBeTruthy()
})

test('offers to create an account only when registration is open', async () => {
  vi.mocked(getAuthStatus).mockResolvedValue({ ...LOGGED_OUT, registration_open: false })
  render(<Auth />)
  await screen.findByRole('button', { name: 'Entrar' })
  expect(screen.queryByRole('button', { name: 'Criar uma conta nova' })).toBeNull()

  vi.mocked(getAuthStatus).mockResolvedValue(LOGGED_OUT)
  await act(async () => window.dispatchEvent(new Event(SESSION_ENDED)))
  await userEvent.click(screen.getByRole('button', { name: 'Criar uma conta nova' }))
  expect(screen.getByLabelText('Repetir password')).toBeTruthy()
})

test('asks to log in again when the session ends', async () => {
  vi.mocked(getAuthStatus).mockResolvedValue(LOGGED_IN)
  render(<Auth />)
  await screen.findByRole('button', { name: 'Sair de nuno' })

  vi.mocked(getAuthStatus).mockResolvedValue(LOGGED_OUT)
  vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }))
  const { listVehicles: realListVehicles } = await vi.importActual<typeof import('./api')>('./api')
  await expect(realListVehicles()).rejects.toThrow('401')
  expect(await screen.findByRole('button', { name: 'Entrar' })).toBeTruthy()
})
