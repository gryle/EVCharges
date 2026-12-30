import { useEffect, useState, type ComponentType } from 'react'
import { App } from './App'
import { Budgets } from './Budgets'
import { Dashboard } from './Dashboard'
import { useI18n, type Messages } from './i18n'
import { LanguageSelect } from './LanguageSelect'
import { Vehicles } from './Vehicles'

const PAGES: { hash: string; name: keyof Messages['pages']; Page: ComponentType }[] = [
  { hash: '#carregamentos', name: 'charges', Page: App },
  { hash: '#dashboard', name: 'dashboard', Page: Dashboard },
  { hash: '#plafonds', name: 'budgets', Page: Budgets },
  { hash: '#veiculos', name: 'vehicles', Page: Vehicles },
]

const currentPage = () => PAGES.find(({ hash }) => hash === window.location.hash) ?? PAGES[0]!

interface Props {
  username: string
  onLogout: () => void
}

export function Shell({ username, onLogout }: Props) {
  const { t } = useI18n()
  const [current, setCurrent] = useState(currentPage)

  useEffect(() => {
    const update = () => setCurrent(currentPage())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  return (
    <>
      <nav className="site-nav">
        {PAGES.map(({ hash, name }) => (
          <a key={hash} href={hash} aria-current={hash === current.hash ? 'page' : undefined}>
            {t.pages[name]}
          </a>
        ))}
        <span className="account">
          {username}
          <LanguageSelect />
          <button onClick={onLogout}>{t.auth.logout}</button>
        </span>
      </nav>
      <current.Page />
    </>
  )
}
