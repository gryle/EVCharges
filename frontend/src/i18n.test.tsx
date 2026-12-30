import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ApiError, changeLanguage, changePassword, getAuthStatus, logout } from './api'
import { Auth } from './Auth'
import { createFormat } from './format'
import { I18nProvider, LANGUAGES } from './i18n'

vi.mock('./api', { spy: true })

const browserPrefers = (...languages: string[]) =>
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)

beforeEach(() => {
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

const LOGGED_IN = {
  user: { id: 1, username: 'nuno', language: 'fr' as const },
  setup_required: false,
  registration_open: true,
}

test('follows the user while logged in and the browser otherwise', async () => {
  browserPrefers('de')
  window.location.hash = '#conta'
  vi.mocked(getAuthStatus).mockResolvedValueOnce(LOGGED_IN)
  vi.mocked(logout).mockResolvedValue()
  open()
  await userEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }))
  expect(await screen.findByRole('button', { name: 'Anmelden' })).toBeTruthy()
})

test('changes the language of the user, errors included', async () => {
  window.location.hash = '#conta'
  vi.mocked(getAuthStatus).mockResolvedValue(LOGGED_IN)
  vi.mocked(changePassword).mockRejectedValue(new ApiError('forbidden', 403))
  vi.mocked(changeLanguage).mockRejectedValueOnce(new Error('500')).mockResolvedValue()
  open()
  await userEvent.type(await screen.findByLabelText('Mot de passe actuel'), 'errada')
  await userEvent.type(screen.getByLabelText('Nouveau mot de passe'), 'password nova')
  await userEvent.type(screen.getByLabelText('Répéter le nouveau mot de passe'), 'password nova')
  await userEvent.click(screen.getByRole('button', { name: 'Changer le mot de passe' }))
  await screen.findByText('Le mot de passe actuel est incorrect.')

  await userEvent.selectOptions(screen.getByLabelText('Langue'), 'English')
  await screen.findByText('Impossible de changer la langue.')
  expect(screen.getByLabelText<HTMLSelectElement>('Langue').value).toBe('fr')

  await userEvent.selectOptions(screen.getByLabelText('Langue'), 'English')
  expect(await screen.findByText('The current password is wrong.')).toBeTruthy()
  expect(changeLanguage).toHaveBeenLastCalledWith('en')
  // What was typed is kept.
  expect(screen.getByLabelText<HTMLInputElement>('Current password').value).toBe('errada')
  expect(document.title).toBe('Charging sessions')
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
