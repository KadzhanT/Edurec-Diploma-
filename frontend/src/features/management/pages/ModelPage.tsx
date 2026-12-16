import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { Button, Card } from '../../../shared/ui'
import { rebuildModel } from '../managementSlice'
import s from '../components/manage.module.css'

/** ADMIN only: recompute the item-item similarity model on demand. */
export default function ModelPage() {
  const dispatch = useAppDispatch()
  const { result, status, error } = useAppSelector((st) => st.management.rebuild)

  return (
    <Card style={{ maxWidth: 640 }}>
      <h2>Recommendation model</h2>
      <p className="sub">
        The item-based CF model is rebuilt automatically every 10 minutes. Rebuild it now to apply the latest interactions.
      </p>
      <Button variant="primary" disabled={status === 'loading'} onClick={() => dispatch(rebuildModel())}>
        {status === 'loading' ? 'Rebuilding…' : 'Rebuild now'}
      </Button>
      {error && <p className={s.error} role="alert">{error}</p>}
      {result && (
        <div className={s.result}>
          <div><b>{result.students}</b><span>students</span></div>
          <div><b>{result.courses}</b><span>courses</span></div>
          <div><b>{result.pairs}</b><span>similar pairs</span></div>
          <div><b>{result.millis} ms</b><span>duration</span></div>
        </div>
      )}
    </Card>
  )
}
