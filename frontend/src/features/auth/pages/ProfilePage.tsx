import { useState, type FormEvent } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { Badge, Button, Card } from '../../../shared/ui'
import { FACULTIES } from '../../../shared/lib/constants'
import { fmtDate } from '../../../shared/lib/format'
import type { User } from '../../../shared/lib/types'
import { updateProfile } from '../authSlice'
import { selectUser } from '../selectors'
import s from './auth.module.css'

export default function ProfilePage() {
  const user = useAppSelector(selectUser)
  if (!user) return null
  return <ProfileForm key={user.id} user={user} />
}

function ProfileForm({ user }: { user: User }) {
  const dispatch = useAppDispatch()
  const [form, setForm] = useState({
    fullName: user.fullName,
    faculty: user.faculty ?? '',
    group: user.group ?? '',
    yearOfStudy: user.yearOfStudy?.toString() ?? '',
  })
  const [saving, setSaving] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await dispatch(
      updateProfile({
        fullName: form.fullName,
        faculty: form.faculty || null,
        group: form.group || null,
        yearOfStudy: form.yearOfStudy ? Number(form.yearOfStudy) : null,
      }),
    )
    setSaving(false)
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <h1>Profile</h1>
      <p className="sub">
        {user.email} · member since {fmtDate(user.createdAt)} · {user.roles.map((r) => <Badge key={r}>{r}</Badge>)}
      </p>
      <Card>
        <form className={s.form} onSubmit={onSubmit}>
          <label>Full name<input required value={form.fullName} onChange={set('fullName')} /></label>
          <label>
            Faculty
            <select value={form.faculty} onChange={set('faculty')}>
              <option value="">—</option>
              {FACULTIES.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <div className={s.two}>
            <label>Group<input value={form.group} onChange={set('group')} /></label>
            <label>Year<input type="number" min={1} max={6} value={form.yearOfStudy} onChange={set('yearOfStudy')} /></label>
          </div>
          <Button type="submit" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </form>
      </Card>
    </div>
  )
}
