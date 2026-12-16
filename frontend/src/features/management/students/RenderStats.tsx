import { useEffect, useState } from 'react'
import type { ProfilerOnRenderCallback } from 'react'
import { createRenderCounter } from '../../../shared/lib/renderCounter'
import s from './students.module.css'

/** Dev-only measurements shown above the table: row renders and the last React commit time of the table. */
export function createTableStats() {
  const rows = createRenderCounter()
  let lastCommitMs = 0
  const onRender: ProfilerOnRenderCallback = (_id, _phase, actualDuration) => {
    lastCommitMs = actualDuration
  }
  return { rows, onRender, lastCommit: () => lastCommitMs }
}

export type TableStats = ReturnType<typeof createTableStats>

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
