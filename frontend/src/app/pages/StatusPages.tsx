import { Link, isRouteErrorResponse, useLocation, useRouteError } from 'react-router-dom'
import s from '../layouts/layout.module.css'

export function ForbiddenPage() {
  const from = (useLocation().state as { from?: string } | null)?.from
  return (
    <div className={s.center}>
      <div>
        <h1>403</h1>
        <p>You do not have permission to open {from ? <code>{from}</code> : 'this page'}.</p>
        <Link to="/">Go to the home page</Link>
      </div>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className={s.center}>
      <div>
        <h1>404</h1>
        <p>This page does not exist.</p>
        <Link to="/">Go to the home page</Link>
      </div>
    </div>
  )
}

export function RouteError() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error instanceof Error ? error.message : 'Unknown error'
  return (
    <div className={s.center}>
      <div>
        <h1>Oops</h1>
        <p>{message}</p>
        <a href="/">Reload the app</a>
      </div>
    </div>
  )
}
