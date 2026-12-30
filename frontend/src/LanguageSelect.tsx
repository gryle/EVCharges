import { LANGUAGES, useI18n, type Language } from './i18n'

export function LanguageSelect() {
  const { language, setLanguage, t } = useI18n()
  return (
    <select
      className="language"
      aria-label={t.language}
      value={language}
      onChange={(event) => setLanguage(event.target.value as Language)}
    >
      {Object.entries(LANGUAGES).map(([code, { name }]) => (
        <option key={code} value={code} lang={code}>
          {name}
        </option>
      ))}
    </select>
  )
}
