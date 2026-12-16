import { useEffect, type ReactNode } from 'react'
import { Button } from './Button'
import s from './ui.module.css'

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={s.backdrop} onClick={onClose}>
      <div className={`${s.card} ${s.modal}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className={s.modalHead}>
          <h2>{title}</h2>
          <Button variant="ghost" aria-label="Close" onClick={onClose}>✕</Button>
        </div>
        {children}
      </div>
    </div>
  )
}
