import type { ButtonHTMLAttributes } from 'react'
import s from './ui.module.css'

type Variant = 'default' | 'primary' | 'danger' | 'ghost'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'normal' | 'small'
}

export function Button({ variant = 'default', size = 'normal', className = '', type = 'button', ...rest }: Props) {
  const cls = [s.button, variant !== 'default' && s[variant], size === 'small' && s.small, className].filter(Boolean).join(' ')
  return <button type={type} className={cls} {...rest} />
}
