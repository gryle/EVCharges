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

const isLanguage = (value: string): value is Language => Object.hasOwn(LANGUAGES, value)

/** The first language that the browser prefers and the application has. */
const browserLanguage = () =>
  navigator.languages.map((tag) => tag.slice(0, 2).toLowerCase()).find(isLanguage) ?? DEFAULT

const createValue = (language: Language, setLanguage: (language: Language | null) => void) => ({
  language,
  setLanguage,
  t: LANGUAGES[language].messages as Messages,
  ...createFormat(LANGUAGES[language].locale),
})

const I18nContext = createContext(createValue(DEFAULT, () => {}))

export const useI18n = () => use(I18nContext)

export function I18nProvider({ children }: { children: ReactNode }) {
  // The one of the user, or null to follow the browser.
  const [chosen, setLanguage] = useState<Language | null>(null)
  const language = chosen ?? browserLanguage()
  const value = useMemo(() => createValue(language, setLanguage), [language])

  useEffect(() => {
    document.documentElement.lang = LANGUAGES[language].locale
    document.title = LANGUAGES[language].messages.pages.charges
  }, [language])

  return <I18nContext value={value}>{children}</I18nContext>
}
