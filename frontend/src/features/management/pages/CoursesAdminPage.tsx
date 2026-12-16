import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { invalidateCatalog } from '../../catalog'
import { Button, Card, ErrorState, Modal, Spinner } from '../../../shared/ui'
import { difficultyLabel, fmtNumber } from '../../../shared/lib/format'
import type { Course } from '../../../shared/lib/types'
import { deleteCourse, fetchAllCourses } from '../managementSlice'
import s from '../components/manage.module.css'

export default function CoursesAdminPage() {
  const dispatch = useAppDispatch()
  const { items, status, error } = useAppSelector((st) => st.management.courses)
  const [filter, setFilter] = useState('')
  const [toDelete, setToDelete] = useState<Course | null>(null)

  useEffect(() => {
    const p = dispatch(fetchAllCourses())
    return () => p.abort()
  }, [dispatch])

  const visible = useMemo(() => {
    const f = filter.trim().toLowerCase()
    const list = f ? items.filter((c) => `${c.code} ${c.name} ${c.category}`.toLowerCase().includes(f)) : items
    return [...list].sort((a, b) => a.code.localeCompare(b.code))
  }, [items, filter])

  const confirmDelete = async () => {
    if (!toDelete) return
    const res = await dispatch(deleteCourse(toDelete))
    if (deleteCourse.fulfilled.match(res)) dispatch(invalidateCatalog())
    setToDelete(null)
  }

  if (status === 'failed') return <ErrorState message={error} onRetry={() => dispatch(fetchAllCourses())} />
  if (status !== 'succeeded') return <Spinner />

  return (
    <div>
      <div className={s.toolbar}>
        <input type="search" aria-label="Filter courses" placeholder="Filter by code, name, category…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <Link to="new"><Button variant="primary">+ New course</Button></Link>
      </div>
      <Card>
        <table className={s.table}>
          <thead>
            <tr><th>Code</th><th>Name</th><th>Category</th><th>Difficulty</th><th className={s.num}>Enrolled</th><th className={s.num}>Rating</th><th /></tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c.id}>
                <td>{c.code}</td>
                <td><Link to={`/courses/${c.id}`}>{c.name}</Link></td>
                <td>{c.category}</td>
                <td>{difficultyLabel(c.difficulty)}</td>
                <td className={s.num}>{c.enrollCount}</td>
                <td className={s.num}>{fmtNumber(c.avgRating)}</td>
                <td>
                  <div className={s.actions}>
                    <Link to={`${c.id}/edit`}><Button size="small">Edit</Button></Link>
                    <Button size="small" variant="danger" onClick={() => setToDelete(c)}>Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {toDelete && (
        <Modal title="Delete course?" onClose={() => setToDelete(null)}>
          <p>{toDelete.code} · {toDelete.name} will be removed from the catalog.</p>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button onClick={() => setToDelete(null)}>Cancel</Button>
            <Button variant="primary" onClick={confirmDelete}>Delete</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
