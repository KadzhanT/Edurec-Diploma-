import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { Button, Card } from '../../../shared/ui'
import { DEMO_ACCOUNTS } from '../../../shared/lib/constants'
import { clearAuthError, login } from '../authSlice'
import { selectAuth } from '../selectors'
import s from './auth.module.css'

/** Where RequireAuth wanted to go before redirecting to /login. */
export function useRedirectTarget() {
  const location = useLocation()
  return (location.state as { from?: string } | null)?.from ?? '/'
}

export default function LoginPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const target = useRedirectTarget()
  const { submitStatus, error } = useAppSelector(selectAuth)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    dispatch(clearAuthError())
  }, [dispatch])

  const submit = async (creds: { email: string; password: string }) => {
    const res = await dispatch(login(creds))
    if (login.fulfilled.match(res)) navigate(target, { replace: true })
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    submit({ email, password })
  }

  const loading = submitStatus === 'loading'
  return (
    <div className={s.wrap}>
      <div className={s.box}>
        <div className={s.brand}>EduRec</div>
        <Card>
          <h1>Sign in</h1>
          <form className={s.form} onSubmit={onSubmit}>
            <label>
              Email
              <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              Password
              <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error && <div className={s.error} role="alert">{error}</div>}
            <Button type="submit" variant="primary" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</Button>
          </form>
        </Card>
        <Card>
          <p className={s.hint}>Demo accounts, one per role</p>
          <div className={s.demo}>
            {DEMO_ACCOUNTS.map((a) => (
              <Button key={a.email} disabled={loading} onClick={() => submit(a)}>{a.label}</Button>
            ))}
          </div>
        </Card>
        <p className={s.hint}>No account? <Link to="/register">Register</Link></p>
      </div>
    </div>
  )
}
