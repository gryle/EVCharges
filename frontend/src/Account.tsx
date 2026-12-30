import { useState, type FormEvent } from 'react'
import { ApiError, changePassword } from './api'

const EMPTY = { current: '', next: '', confirmation: '' }

export function Account({ username }: { username: string }) {
  const [values, setValues] = useState(EMPTY)
  const [error, setError] = useState('')
  const [changed, setChanged] = useState(false)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setChanged(false)
    if (values.next !== values.confirmation) {
      setError('As passwords novas não são iguais.')
      return
    }
    setSaving(true)
    try {
      await changePassword({ current_password: values.current, new_password: values.next })
      setValues(EMPTY)
      setChanged(true)
    } catch (failure) {
      setError(describe(failure))
    }
    setSaving(false)
  }

  const field = (name: keyof typeof EMPTY, label: string, minLength?: number) => (
    <label>
      {label}
      <input
        type="password"
        required
        minLength={minLength}
        maxLength={200}
        autoComplete={name === 'current' ? 'current-password' : 'new-password'}
        value={values[name]}
        onChange={(event) => setValues({ ...values, [name]: event.target.value })}
      />
    </label>
  )

  return (
    <main>
      <h1>A minha conta</h1>
      <form className="card" onSubmit={submit}>
        <h2>Alterar password</h2>
        {/* Tells password managers which account to update. */}
        <input type="text" hidden readOnly autoComplete="username" value={username} />
        <div className="fields">
          {field('current', 'Password atual')}
          {field('next', 'Password nova', 8)}
          {field('confirmation', 'Repetir password nova')}
        </div>
        <p className="hint">
          A password tem de ter pelo menos 8 caracteres. Ao alterá-la, a sessão termina nos outros
          dispositivos.
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {changed && <p role="status">Password alterada.</p>}
        <div className="actions">
          <button className="primary" disabled={saving}>
            Alterar password
          </button>
        </div>
      </form>
    </main>
  )
}

function describe(failure: unknown) {
  const status = failure instanceof ApiError ? failure.status : 0
  if (status === 403) return 'A password atual está errada.'
  if (status === 422) return 'A password nova tem de ter entre 8 e 200 caracteres.'
  return 'Não foi possível alterar a password.'
}
