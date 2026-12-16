import { Suspense, useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from './hooks'
import { fetchMe, selectAuth } from '../features/auth'
import { hasAnyRole } from '../shared/lib/roles'
import type { Role } from '../shared/lib/types'
import { Spinner } from '../shared/ui'

/** Protected route: guests go to /login, remembering where they wanted to go. */
export function RequireAuth() {
  const dispatch = useAppDispatch()
  const location = useLocation()
  const { token, user, status } = useAppSelector(selectAuth)

  useEffect(() => {
    if (token && !user && status === 'idle') dispatch(fetchMe()) // page reload with a stored token
  }, [dispatch, token, user, status])

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (!user) return <Spinner label="Restoring session…" />
  return <Outlet />
}

/** Role-based route: signed-in users without one of `roles` get /403. Must be nested inside RequireAuth. */
export function RequireRole({ roles }: { roles: readonly Role[] }) {
  const userRoles = useAppSelector((s) => s.auth.user?.roles)
  const location = useLocation()
  if (!hasAnyRole(userRoles, roles)) return <Navigate to="/403" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** /login and /register are pointless for a signed-in user. */
export function PublicOnly() {
  const token = useAppSelector((s) => s.auth.token)
  if (token) return <Navigate to="/" replace />
  return (
    <Suspense fallback={<Spinner />}>
      <Outlet />
    </Suspense>
  )
}
