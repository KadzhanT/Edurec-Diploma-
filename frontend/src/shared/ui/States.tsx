import type { ReactNode } from 'react'
import { Button } from './Button'
import s from './ui.module.css'

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className={s.spinnerWrap} role="status" aria-live="polite">
      <div className={s.spinner} />
      <span>{label}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string | null | undefined; onRetry?: () => void }) {
  return (
    <div className={`${s.state} ${s.error}`} role="alert">
      <p>{message || 'Something went wrong'}</p>
      {onRetry && <Button onClick={onRetry}>Retry</Button>}
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className={s.state}>{children}</div>
}
