import { useEffect, useState } from 'react'
import { Account } from './Account'
import { App } from './App'
import { Budgets } from './Budgets'
import { Dashboard } from './Dashboard'
import { Vehicles } from './Vehicles'

const PAGES = [
  { hash: '#carregamentos', title: 'Carregamentos', Page: App },
  { hash: '#dashboard', title: 'Dashboard', Page: Dashboard },
  { hash: '#plafonds', title: 'Plafonds', Page: Budgets },
  { hash: '#veiculos', title: 'Veículos', Page: Vehicles },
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
  const [current, setCurrent] = useState(currentPage)

  useEffect(() => {
    const update = () => setCurrent(currentPage())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  return (
    <>
      <nav className="site-nav">
        {PAGES.map(({ hash, title }) => (
          <a key={hash} href={hash} aria-current={hash === current.hash ? 'page' : undefined}>
            {title}
          </a>
        ))}
        <span className="account">
          <a
            href={ACCOUNT.hash}
            title="A minha conta"
            aria-current={current.hash === ACCOUNT.hash ? 'page' : undefined}
          >
            {username}
          </a>
          <button onClick={onLogout}>Sair</button>
        </span>
      </nav>
      <current.Page username={username} />
    </>
  )
}
