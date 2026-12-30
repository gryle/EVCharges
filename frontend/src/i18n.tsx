import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createFormat } from './format'
import { de } from './locales/de'
import { en } from './locales/en'
import { es } from './locales/es'
import { fr } from './locales/fr'
import { pt, type Messages } from './locales/pt'

export type { Messages }
export type ErrorKey = keyof Messages['errors']

export const LANGUAGES = {
  pt: { name: 'Português', locale: 'pt-PT', messages: pt },
  en: { name: 'English', locale: 'en-GB', messages: en },
  es: { name: 'Español', locale: 'es-ES', messages: es },
  fr: { name: 'Français', locale: 'fr-FR', messages: fr },
  de: { name: 'Deutsch', locale: 'de-DE', messages: de },
} satisfies Record<string, { name: string; locale: string; messages: Messages }>

export type Language = keyof typeof LANGUAGES

const DEFAULT: Language = 'pt'
const STORAGE_KEY = 'evcharges:language'

const isLanguage = (value: string | null): value is Language =>
  value !== null && Object.hasOwn(LANGUAGES, value)

/** The language chosen in this browser or else the first one it prefers that is supported. */
function initialLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (isLanguage(stored)) return stored
  } catch {
    // The browser may block the storage; the choice then lasts until the page is closed.
  }
  const preferred = navigator.languages.map((tag) => tag.slice(0, 2).toLowerCase())
  return preferred.find(isLanguage) ?? DEFAULT
}

const createValue = (language: Language, setLanguage: (language: Language) => void) => ({
  language,
  setLanguage,
  t: LANGUAGES[language].messages as Messages,
  ...createFormat(LANGUAGES[language].locale),
})

const I18nContext = createContext(createValue(DEFAULT, () => {}))

export const useI18n = () => use(I18nContext)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(initialLanguage)

  const value = useMemo(
    () =>
      createValue(language, (chosen) => {
        setLanguage(chosen)
        try {
          localStorage.setItem(STORAGE_KEY, chosen)
        } catch {
          // See initialLanguage.
        }
      }),
    [language],
  )

  useEffect(() => {
    document.documentElement.lang = LANGUAGES[language].locale
    document.title = LANGUAGES[language].messages.pages.charges
  }, [language])

  return <I18nContext value={value}>{children}</I18nContext>
}
