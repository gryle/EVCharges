import { useState, type FormEvent } from 'react'
import { ApiError, changePassword } from './api'
import { useI18n, type ErrorKey } from './i18n'
import { LanguageSelect } from './LanguageSelect'

const EMPTY = { current: '', next: '', confirmation: '' }

export function Account({ username }: { username: string }) {
  const { t } = useI18n()
  const [values, setValues] = useState(EMPTY)
  const [error, setError] = useState<ErrorKey | null>(null)
  const [changed, setChanged] = useState(false)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setChanged(false)
    if (values.next !== values.confirmation) {
      setError('differentNewPasswords')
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
      <h1>{t.account.title}</h1>
      <LanguageSelect />
      <form className="card" onSubmit={submit}>
        <h2>{t.account.changePassword}</h2>
        {/* Tells password managers which account to update. */}
        <input type="text" hidden readOnly autoComplete="username" value={username} />
        <div className="fields">
          {field('current', t.account.currentPassword)}
          {field('next', t.account.newPassword, 8)}
          {field('confirmation', t.account.repeatNewPassword)}
        </div>
        <p className="hint">
          {t.auth.passwordHint} {t.account.sessionsHint}
        </p>
        {error && (
          <p className="error" role="alert">
            {t.errors[error]}
          </p>
        )}
        {changed && <p role="status">{t.account.changed}</p>}
        <div className="actions">
          <button className="primary" disabled={saving}>
            {t.account.changePassword}
          </button>
        </div>
      </form>
    </main>
  )
}

function describe(failure: unknown): ErrorKey {
  const status = failure instanceof ApiError ? failure.status : 0
  if (status === 403) return 'wrongCurrentPassword'
  if (status === 422) return 'invalidNewPassword'
  return 'changePassword'
}
