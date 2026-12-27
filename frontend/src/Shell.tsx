import { useEffect, useState } from 'react'
import { App } from './App'
import { Budgets } from './Budgets'
import { Dashboard } from './Dashboard'

const PAGES = [
  { hash: '#carregamentos', title: 'Carregamentos', Page: App },
  { hash: '#dashboard', title: 'Dashboard', Page: Dashboard },
  { hash: '#plafonds', title: 'Plafonds', Page: Budgets },
]

const currentPage = () => PAGES.find(({ hash }) => hash === window.location.hash) ?? PAGES[0]!

export function Shell() {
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
      </nav>
      <current.Page />
    </>
  )
}
