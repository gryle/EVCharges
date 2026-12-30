import { useEffect, useState, type ComponentType } from 'react'
import { Account } from './Account'
import { App } from './App'
import { Budgets } from './Budgets'
import { Dashboard } from './Dashboard'
import { useI18n, type Messages } from './i18n'
import { LanguageSelect } from './LanguageSelect'
import { Vehicles } from './Vehicles'

interface Page {
  hash: string
  name: keyof Messages['pages']
  Page: ComponentType<{ username: string }>
}

const PAGES: Page[] = [
  { hash: '#carregamentos', name: 'charges', Page: App },
  { hash: '#dashboard', name: 'dashboard', Page: Dashboard },
  { hash: '#plafonds', name: 'budgets', Page: Budgets },
  { hash: '#veiculos', name: 'vehicles', Page: Vehicles },
]

// Opened from the username, so it is not among the links to the other pages.
const ACCOUNT = { hash: '#conta', Page: Account }

const currentPage = () =>
  [...PAGES, ACCOUNT].find(({ hash }) => hash === window.location.hash) ?? PAGES[0]!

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
          <a
            href={ACCOUNT.hash}
            title={t.account.title}
            aria-current={current.hash === ACCOUNT.hash ? 'page' : undefined}
          >
            {username}
          </a>
          <LanguageSelect />
          <button onClick={onLogout}>{t.auth.logout}</button>
        </span>
      </nav>
      <current.Page username={username} />
    </>
  )
}
