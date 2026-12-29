interface Props {
  page: number // from 0
  count: number
  disabled?: boolean
  onChange: (page: number) => void
}

export function Pages({ page, count, disabled = false, onChange }: Props) {
  if (count <= 1) return null
  return (
    <nav className="pages" aria-label="Páginas">
      <button disabled={disabled || page === 0} onClick={() => onChange(page - 1)}>
        Anterior
      </button>
      <span>
        Página {page + 1} de {count}
      </span>
      <button disabled={disabled || page + 1 >= count} onClick={() => onChange(page + 1)}>
        Seguinte
      </button>
    </nav>
  )
}
