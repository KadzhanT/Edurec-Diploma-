import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { Card, ErrorState, Spinner } from '../../../shared/ui'
import { ALL_ROLES, type Role, type StudentSummary } from '../../../shared/lib/types'
import { fetchStudents, updateRoles } from '../managementSlice'
import s from '../components/manage.module.css'

const SHOWN = 50

/** ADMIN only: grant and revoke roles. */
export default function UsersRolesPage() {
  const dispatch = useAppDispatch()
  const { items, status, error } = useAppSelector((st) => st.management.students)
  const myId = useAppSelector((st) => st.auth.user?.id)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'' | Role>('')
  const q = useDebounce(search.trim().toLowerCase(), 250)

  useEffect(() => {
    dispatch(fetchStudents())
  }, [dispatch])

  const matches = useMemo(() => {
    const byRole = roleFilter ? items.filter((u) => u.roles.includes(roleFilter)) : items
    return q ? byRole.filter((u) => `${u.fullName} ${u.email}`.toLowerCase().includes(q)) : byRole
  }, [items, q, roleFilter])

  if (status === 'failed') return <ErrorState message={error} onRetry={() => dispatch(fetchStudents({ force: true }))} />
  if (status !== 'succeeded') return <Spinner />

  return (
    <div>
      <div className={s.toolbar}>
        <input type="search" aria-label="Search users" placeholder="Search name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Role filter" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as '' | Role)}>
          <option value="">All roles</option>
          {ALL_ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        <span className="sub" style={{ margin: 0 }}>{matches.length} users{matches.length > SHOWN ? `, first ${SHOWN} shown` : ''}</span>
      </div>
      <Card>
        <table className={s.table}>
          <thead><tr><th>Name</th><th>Email</th><th>Faculty</th><th>Roles</th></tr></thead>
          <tbody>
            {matches.slice(0, SHOWN).map((u) => <UserRow key={u.id} user={u} self={u.id === myId} />)}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

function UserRow({ user, self }: { user: StudentSummary; self: boolean }) {
  const dispatch = useAppDispatch()
  const [saving, setSaving] = useState(false)

  const toggle = async (role: Role) => {
    const roles = user.roles.includes(role) ? user.roles.filter((r) => r !== role) : [...user.roles, role]
    if (roles.length === 0) return
    setSaving(true)
    await dispatch(updateRoles({ id: user.id, roles }))
    setSaving(false)
  }

  return (
    <tr>
      <td>{user.fullName}{self && ' (you)'}</td>
      <td>{user.email}</td>
      <td>{user.faculty ?? '—'}</td>
      <td>
        <div className={s.roles}>
          {ALL_ROLES.map((r) => (
            <label key={r}>
              <input
                type="checkbox"
                checked={user.roles.includes(r)}
                // an admin cannot lock themselves out, and a user keeps at least one role
                disabled={saving || (self && r === 'ADMIN') || (user.roles.length === 1 && user.roles[0] === r)}
                onChange={() => toggle(r)}
              />
              {r}
            </label>
          ))}
        </div>
      </td>
    </tr>
  )
}
