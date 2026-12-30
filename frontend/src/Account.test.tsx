import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { Account } from './Account'
import { ApiError, changePassword, SESSION_ENDED } from './api'

vi.mock('./api', { spy: true })

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

const input = (label: string) => screen.getByLabelText<HTMLInputElement>(label)
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Alterar password' }))

async function fill(confirmation: string) {
  await userEvent.type(input('Password atual'), 'uma password')
  await userEvent.type(input('Password nova'), 'password nova')
  await userEvent.type(input('Repetir password nova'), confirmation)
}

test('changes the password and clears the form', async () => {
  vi.mocked(changePassword).mockResolvedValue()
  render(<Account username="nuno" />)
  await fill('password nova')
  await submit()
  expect(changePassword).toHaveBeenCalledWith({
    current_password: 'uma password',
    new_password: 'password nova',
  })
  expect((await screen.findByRole('status')).textContent).toBe('Password alterada.')
  expect(input('Password atual').value).toBe('')
  expect(input('Password nova').value).toBe('')
})

test('does not send two different new passwords', async () => {
  render(<Account username="nuno" />)
  await fill('password novo')
  await submit()
  expect(screen.getByRole('alert').textContent).toMatch(/não são iguais/)
  expect(changePassword).not.toHaveBeenCalled()
})

test('says when the current password is wrong', async () => {
  vi.mocked(changePassword).mockRejectedValue(new ApiError('forbidden', 403))
  render(<Account username="nuno" />)
  await fill('password nova')
  await submit()
  expect((await screen.findByRole('alert')).textContent).toMatch(/atual está errada/)
  expect(input('Password nova').value).toBe('password nova')
})

test('a change without a session asks to log in again', async () => {
  const ended = vi.fn()
  window.addEventListener(SESSION_ENDED, ended, { once: true })
  vi.stubGlobal('fetch', async () => new Response(null, { status: 401 }))
  const { changePassword: realChange } = await vi.importActual<typeof import('./api')>('./api')
  await expect(realChange({ current_password: 'a', new_password: 'b' })).rejects.toThrow('401')
  expect(ended).toHaveBeenCalledOnce()
})
