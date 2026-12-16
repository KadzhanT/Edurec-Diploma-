import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { Button, Card } from '../../../shared/ui'
import { FACULTIES } from '../../../shared/lib/constants'
import { clearAuthError, register } from '../authSlice'
import { selectAuth } from '../selectors'
import s from './auth.module.css'

export default function RegisterPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { submitStatus, error } = useAppSelector(selectAuth)
  const [form, setForm] = useState({ email: '', password: '', fullName: '', faculty: '', group: '', yearOfStudy: '' })
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  useEffect(() => {
    dispatch(clearAuthError())
  }, [dispatch])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const res = await dispatch(
      register({
        ...form,
        faculty: form.faculty || null,
        group: form.group || null,
        yearOfStudy: form.yearOfStudy ? Number(form.yearOfStudy) : null,
      }),
    )
    if (register.fulfilled.match(res)) navigate('/courses', { replace: true })
  }

  return (
    <div className={s.wrap}>
      <div className={s.box}>
        <div className={s.brand}>EduRec</div>
        <Card>
          <h1>Create an account</h1>
          <form className={s.form} onSubmit={onSubmit}>
            <label>Full name<input required value={form.fullName} onChange={set('fullName')} /></label>
            <label>Email<input type="email" required value={form.email} onChange={set('email')} /></label>
            <label>Password (min 6)<input type="password" required minLength={6} value={form.password} onChange={set('password')} /></label>
            <label>
              Faculty
              <select value={form.faculty} onChange={set('faculty')}>
                <option value="">—</option>
                {FACULTIES.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
            <div className={s.two}>
              <label>Group<input value={form.group} onChange={set('group')} placeholder="IT-23-1" /></label>
              <label>Year<input type="number" min={1} max={6} value={form.yearOfStudy} onChange={set('yearOfStudy')} /></label>
            </div>
            {error && <div className={s.error} role="alert">{error}</div>}
            <Button type="submit" variant="primary" disabled={submitStatus === 'loading'}>Register</Button>
          </form>
        </Card>
        <p className={s.hint}>Already registered? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  )
}
