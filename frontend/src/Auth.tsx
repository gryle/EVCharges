import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ApiError, getAuthStatus, login, logout, register, SESSION_ENDED, type AuthStatus } from './api'
import { Shell } from './Shell'

/** Shows the application only to a logged in user; without any users, asks for the first one. */
export function Auth() {
  const [status, setStatus] = useState<AuthStatus | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      getAuthStatus().then(
        (result) => {
          setStatus(result)
          setError('')
        },
        () => setError('Não foi possível contactar o servidor.'),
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
      setError('Não foi possível terminar a sessão.')
      return
    }
    await load()
  }

  return (
    <>
      {error && (
        <p className="error notice" role="alert">
          {error} {!status && <button onClick={load}>Tentar outra vez</button>}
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
  const [wantsAccount, setWantsAccount] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const registering = status.setup_required || (wantsAccount && status.registration_open)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (registering && password !== confirmation) {
      setError('As passwords não são iguais.')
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
      <h1>EVCharges</h1>
      <form className="card" onSubmit={submit}>
        <h2>{registering ? 'Criar conta' : 'Entrar'}</h2>
        {status.setup_required && (
          <p className="hint">
            Ainda não há utilizadores. Cria o primeiro para começar; os carregamentos e plafonds que
            já existam ficam nesta conta.
          </p>
        )}
        <div className="fields">
          <label>
            Utilizador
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
            Password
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
              Repetir password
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
        {registering && <p className="hint">A password tem de ter pelo menos 8 caracteres.</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button className="primary" disabled={busy}>
            {registering ? 'Criar conta' : 'Entrar'}
          </button>
          {!status.setup_required && status.registration_open && (
            <button
              type="button"
              onClick={() => {
                setWantsAccount(!registering)
                setError('')
              }}
            >
              {registering ? 'Já tenho conta' : 'Criar uma conta nova'}
            </button>
          )}
        </div>
      </form>
    </main>
  )
}

function describe(failure: unknown, registering: boolean) {
  const status = failure instanceof ApiError ? failure.status : 0
  if (!registering) {
    return status === 401 || status === 422
      ? 'Utilizador ou password errados.'
      : 'Não foi possível entrar.'
  }
  if (status === 409) return 'Este utilizador já existe.'
  if (status === 403) return 'A criação de novos utilizadores está desligada.'
  if (status === 422) {
    return 'O utilizador só pode ter letras, números e os símbolos . _ - @ +, com pelo menos 3 caracteres.'
  }
  return 'Não foi possível criar a conta.'
}
