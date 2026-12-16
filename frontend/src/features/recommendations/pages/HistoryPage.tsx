import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { useQueryParams } from '../../../shared/hooks/useQueryParams'
import { Badge, Card, EmptyState, ErrorState, Pager, Spinner } from '../../../shared/ui'
import { fmtDateTime } from '../../../shared/lib/format'
import { fetchHistory, HISTORY_PAGE_SIZE } from '../learningSlice'
import s from './history.module.css'

export default function HistoryPage() {
  const dispatch = useAppDispatch()
  const [{ page }, setParams] = useQueryParams({ page: '0' })
  const history = useAppSelector((st) => st.learning.history)
  const pageNum = Number(page) || 0

  useEffect(() => {
    const p = dispatch(fetchHistory(pageNum))
    return () => p.abort()
  }, [dispatch, pageNum])

  return (
    <div>
      <h1>My activity</h1>
      <p className="sub">Every view, enrollment, rating and grade is an input of the recommendation model.</p>
      {history.status === 'failed' ? (
        <ErrorState message={history.error} onRetry={() => dispatch(fetchHistory(pageNum))} />
      ) : history.status === 'loading' && history.items.length === 0 ? (
        <Spinner />
      ) : history.status === 'succeeded' && history.items.length === 0 ? (
        <EmptyState>No activity yet.</EmptyState>
      ) : (
        <Card>
          <table className={s.table}>
            <thead>
              <tr><th>When</th><th>Action</th><th>Course</th><th>Value</th></tr>
            </thead>
            <tbody>
              {history.items.map((i) => (
                <tr key={i.id}>
                  <td>{fmtDateTime(i.occurredAt)}</td>
                  <td><Badge muted={i.type === 'VIEW'}>{i.type}</Badge></td>
                  <td><Link to={`/courses/${i.courseId}`}>{i.courseName ?? i.courseId}</Link></td>
                  <td>{i.value ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={pageNum} size={HISTORY_PAGE_SIZE} total={history.total} onChange={(p) => setParams({ page: String(p) }, { replace: false })} />
        </Card>
      )}
    </div>
  )
}
