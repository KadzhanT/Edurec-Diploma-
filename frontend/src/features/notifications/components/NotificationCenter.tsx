import { useEffect, useRef, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { Button } from '../../../shared/ui'
import { clearNotifications, dismissToast, markAllRead } from '../notificationsSlice'
import s from './notifications.module.css'

/** Bell with an unread counter and a dropdown list. */
export function NotificationCenter() {
  const dispatch = useAppDispatch()
  const items = useAppSelector((st) => st.notifications.items)
  const unread = items.filter((n) => !n.read).length
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const toggle = () => {
    if (!open) dispatch(markAllRead())
    setOpen(!open)
  }

  return (
    <div className={s.wrap} ref={ref}>
      <Button variant="ghost" aria-label={`Notifications, ${unread} unread`} onClick={toggle}>
        🔔{unread > 0 && <span className={s.count}>{unread}</span>}
      </Button>
      {open && (
        <div className={s.panel}>
          <div className={s.head}>
            <b>Notifications</b>
            {items.length > 0 && <Button size="small" variant="ghost" onClick={() => dispatch(clearNotifications())}>Clear</Button>}
          </div>
          {items.length === 0 ? <p className={s.empty}>Nothing yet</p> : (
            <ul className={s.list}>
              {items.map((n) => (
                <li key={n.id} className={s[n.level]}>
                  <span>{n.text}</span>
                  <time>{new Date(n.at).toLocaleTimeString()}</time>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/** The newest notification as a toast for 4 seconds. */
export function Toast() {
  const dispatch = useAppDispatch()
  const toast = useAppSelector((st) => st.notifications.items.find((n) => n.id === st.notifications.toastId))

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => dispatch(dismissToast()), 4000)
    return () => clearTimeout(id)
  }, [toast, dispatch])

  if (!toast) return null
  return (
    <div className={`${s.toast} ${s[toast.level]}`} role="status" onClick={() => dispatch(dismissToast())}>
      {toast.text}
    </div>
  )
}
