import { useI18n } from './i18n'

interface Props {
  page: number // from 0
  count: number
  disabled?: boolean
  onChange: (page: number) => void
}

export function Pages({ page, count, disabled = false, onChange }: Props) {
  const { t } = useI18n()
  if (count <= 1) return null
  return (
    <nav className="pages" aria-label={t.paging.label}>
      <button disabled={disabled || page === 0} onClick={() => onChange(page - 1)}>
        {t.paging.previous}
      </button>
      <span>{t.paging.position(page + 1, count)}</span>
      <button disabled={disabled || page + 1 >= count} onClick={() => onChange(page + 1)}>
        {t.paging.next}
      </button>
    </nav>
  )
}
