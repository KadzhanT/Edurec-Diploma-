import { Button } from './Button'
import s from './ui.module.css'

export function Pager({ page, size, total, onChange }: { page: number; size: number; total: number; onChange: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size))
  if (pages <= 1) return null
  return (
    <nav className={s.pager} aria-label="Pagination">
      <Button size="small" disabled={page <= 0} onClick={() => onChange(page - 1)}>‹ Prev</Button>
      <span>Page {page + 1} of {pages}</span>
      <Button size="small" disabled={page >= pages - 1} onClick={() => onChange(page + 1)}>Next ›</Button>
    </nav>
  )
}
