import type { HTMLAttributes } from 'react'
import s from './ui.module.css'

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`${s.card} ${className}`} {...rest} />
}

export function Badge({ muted, children }: { muted?: boolean; children: React.ReactNode }) {
  return <span className={`${s.badge} ${muted ? s.badgeMuted : ''}`}>{children}</span>
}
