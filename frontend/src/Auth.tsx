import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ApiError, getAuthStatus, login, logout, register, SESSION_ENDED, type AuthStatus } from './api'
import { useI18n, type ErrorKey } from './i18n'
import { LanguageSelect } from './LanguageSelect'
import { Shell } from './Shell'

/** Shows the application only to a logged in user; without any users, asks for the first one. */
export function Auth() {
  const { t } = useI18n()
  const [status, setStatus] = useState<AuthStatus | null>(null)
  const [error, setError] = useState<ErrorKey | null>(null)

  const load = useCallback(
    () =>
      getAuthStatus().then(
        (result) => {
          setStatus(result)
          setError(null)
        },
        () => setError('server'),
      ),
    [],
  )

  useEffect(() => {
    void load()
    window.addEventListener(SESSION_ENDED, load)
    return () => window.removeEventListener(SESSION_ENDED, load)
  }, [load])

  async function leave() {
    try {
      await logout()
    } catch {
      setError('logout')
      return
    }
    await load()
  }

  return (
    <>
      {error && (
        <p className="error notice" role="alert">
          {t.errors[error]} {!status && <button onClick={load}>{t.retry}</button>}
        </p>
      )}
      {status?.user && (
        <Shell key={status.user.id} username={status.user.username} onLogout={leave} />
      )}
      {status && !status.user && <AccessForm status={status} onEntered={load} />}
    </>
  )
}

interface FormProps {
  status: AuthStatus
  onEntered: () => Promise<void>
}

function AccessForm({ status, onEntered }: FormProps) {
  const { t } = useI18n()
  const [wantsAccount, setWantsAccount] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<ErrorKey | null>(null)
  const [busy, setBusy] = useState(false)
  const registering = status.setup_required || (wantsAccount && status.registration_open)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (registering && password !== confirmation) {
      setError('differentPasswords')
      return
    }
    setBusy(true)
    try {
      await (registering ? register : login)({ username, password })
      await onEntered()
    } catch (failure) {
      setError(describe(failure, registering))
    }
    setBusy(false)
  }

  return (
    <main className="access">
      <header>
        <h1>EVCharges</h1>
        <LanguageSelect />
      </header>
      <form className="card" onSubmit={submit}>
        <h2>{registering ? t.auth.register : t.auth.login}</h2>
        {status.setup_required && (
          <p className="hint">
            {t.auth.firstUserHint}
          </p>
        )}
        <div className="fields">
          <label>
            {t.auth.username}
            <input
              required
              minLength={registering ? 3 : undefined}
              maxLength={100}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
          <label>
            {t.auth.password}
            <input
              type="password"
              required
              minLength={registering ? 8 : undefined}
              maxLength={200}
              autoComplete={registering ? 'new-password' : 'current-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {registering && (
            <label>
              {t.auth.repeatPassword}
              <input
                type="password"
                required
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </label>
          )}
        </div>
        {registering && <p className="hint">{t.auth.passwordHint}</p>}
        {error && (
          <p className="error" role="alert">
            {t.errors[error]}
          </p>
        )}
        <div className="actions">
          <button className="primary" disabled={busy}>
            {registering ? t.auth.register : t.auth.login}
          </button>
          {!status.setup_required && status.registration_open && (
            <button
              type="button"
              onClick={() => {
                setWantsAccount(!registering)
                setError(null)
              }}
            >
              {registering ? t.auth.wantsLogin : t.auth.wantsAccount}
            </button>
          )}
        </div>
      </form>
    </main>
  )
}

function describe(failure: unknown, registering: boolean): ErrorKey {
  const status = failure instanceof ApiError ? failure.status : 0
  if (!registering) {
    return status === 401 || status === 422 ? 'wrongCredentials' : 'login'
  }
  if (status === 409) return 'usernameTaken'
  if (status === 403) return 'registrationClosed'
  if (status === 422) return 'invalidUsername'
  return 'register'
}
