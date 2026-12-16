import { Suspense } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../hooks'
import { logout, selectUser } from '../../features/auth'
import { NotificationCenter, Toast } from '../../features/notifications'
import { can } from '../../shared/lib/roles'
import { Button, Spinner } from '../../shared/ui'
import s from './layout.module.css'

/** Shared layout of every signed-in page: the navigation adapts to the user's permissions. */
export default function AppLayout() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const user = useAppSelector(selectUser)!
  const roles = user.roles

  const onLogout = () => {
    dispatch(logout())
    navigate('/login', { replace: true })
  }

  return (
    <div className={s.shell}>
      <header className={s.header}>
        <Link to="/" className={s.brand}>EduRec</Link>
        <nav className={s.nav} aria-label="Main">
          <NavLink to="/recommendations">For you</NavLink>
          <NavLink to="/courses">Catalog</NavLink>
          <NavLink to="/history">Activity</NavLink>
          {can(roles, 'dashboard:view') && <NavLink to="/manage">Manage</NavLink>}
          {can(roles, 'users:manage') && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className={s.user}>
          <NotificationCenter />
          <div className={s.who}>
            <Link to="/profile">{user.fullName}</Link>
            <small>{roles.join(' · ')}</small>
          </div>
          <NavLink to="/settings" aria-label="Settings" title="Settings">⚙︎</NavLink>
          <Button size="small" onClick={onLogout}>Log out</Button>
        </div>
      </header>
      <main className={s.main}>
        {/* lazy pages suspend here, the header stays on screen */}
        <Suspense fallback={<Spinner />}>
          <Outlet />
        </Suspense>
      </main>
      <Toast />
    </div>
  )
}
