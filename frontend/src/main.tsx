import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Auth } from './Auth'
import { I18nProvider } from './i18n'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <Auth />
    </I18nProvider>
  </StrictMode>,
)
