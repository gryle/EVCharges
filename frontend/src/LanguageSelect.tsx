import { useState } from 'react'
import { changeLanguage } from './api'
import { LANGUAGES, useI18n, type Language } from './i18n'

/** The language of the user, saved as soon as it is chosen. */
export function LanguageSelect() {
  const { language, setLanguage, t } = useI18n()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function change(chosen: Language) {
    setFailed(false)
    setSaving(true)
    try {
      await changeLanguage(chosen)
      setLanguage(chosen)
    } catch {
      setFailed(true)
    }
    setSaving(false)
  }

  return (
    <div className="card">
      <label>
        {t.language}
        <select
          value={language}
          disabled={saving}
          onChange={(event) => change(event.target.value as Language)}
        >
          {Object.entries(LANGUAGES).map(([code, { name }]) => (
            <option key={code} value={code} lang={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {failed && (
        <p className="error" role="alert">
          {t.errors.changeLanguage}
        </p>
      )}
    </div>
  )
}
