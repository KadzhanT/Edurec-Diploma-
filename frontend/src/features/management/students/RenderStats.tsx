import { useEffect, useState } from 'react'
import type { TableStats } from './tableStats'
import s from './students.module.css'

/** Polls the counters twice a second, so displaying them does not re-render the table itself. */
export function RenderStats({ stats }: { stats: TableStats }) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 500)
    return () => clearInterval(id)
  }, [])
  if (!import.meta.env.DEV) return null
  return (
    <span className={s.stats} title="Dev only: row component renders since the page opened, and the duration of the last table commit">
      row renders: {stats.rows.get().toLocaleString()} · last commit: {stats.lastCommit().toFixed(1)} ms
    </span>
  )
}
