import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ApiError, getAuthStatus, login } from './api'
import { Auth } from './Auth'
import { createFormat } from './format'
import { I18nProvider, LANGUAGES } from './i18n'

vi.mock('./api', { spy: true })

const browserPrefers = (...languages: string[]) =>
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)

beforeEach(() => {
  localStorage.clear()
  vi.mocked(getAuthStatus).mockResolvedValue({
    user: null,
    setup_required: false,
    registration_open: true,
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const open = () =>
  render(
    <I18nProvider>
      <Auth />
    </I18nProvider>,
  )

test.each([
  [['de-AT', 'en'], 'Anmelden', 'de-DE'],
  [['it', 'fr-CA'], 'Se connecter', 'fr-FR'],
  [['it'], 'Entrar', 'pt-PT'],
])('starts in the first supported language of %j', async (languages, button, lang) => {
  browserPrefers(...languages)
  open()
  expect(await screen.findByRole('button', { name: button })).toBeTruthy()
  expect(document.documentElement.lang).toBe(lang)
})

test('changes the language, errors included, and remembers it', async () => {
  browserPrefers('pt-PT')
  vi.mocked(login).mockRejectedValue(new ApiError('unauthorized', 401))
  open()
  await userEvent.type(await screen.findByLabelText('Utilizador'), 'nuno')
  await userEvent.type(screen.getByLabelText('Password'), 'uma password')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
  await screen.findByText('Utilizador ou password errados.')

  await userEvent.selectOptions(screen.getByLabelText('Língua'), 'English')
  expect(screen.getByRole('alert').textContent).toBe('Wrong username or password.')
  // What was typed is kept.
  expect(screen.getByLabelText<HTMLInputElement>('Username').value).toBe('nuno')
  expect(document.title).toBe('Charging sessions')

  cleanup()
  open()
  expect(await screen.findByRole('button', { name: 'Log in' })).toBeTruthy()
})

test('writes numbers, amounts and dates as each language does', () => {
  const en = createFormat('en-GB')
  expect(en.formatCost('1234.5')).toBe('€1,234.50')
  expect(en.formatInput('12.98')).toBe('12.98')
  const de = createFormat('de-DE')
  expect(de.formatDate('2026-01-05')).toBe('05.01.2026')
  expect(de.formatCostPerKwh('0.4')).toMatch(/^0,400\s€$/)
  expect(de.formatInput('12.98')).toBe('12,98')
})

test('counts one and many in every language', () => {
  const counts = Object.values(LANGUAGES).map(({ messages }) => [
    messages.charges.count(1),
    messages.charges.count(2),
  ])
  expect(counts).toEqual([
    ['1 carregamento', '2 carregamentos'],
    ['1 charging session', '2 charging sessions'],
    ['1 recarga', '2 recargas'],
    ['1 recharge', '2 recharges'],
    ['1 Ladevorgang', '2 Ladevorgänge'],
  ])
})
