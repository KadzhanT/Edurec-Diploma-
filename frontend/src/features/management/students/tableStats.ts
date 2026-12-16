import type { ProfilerOnRenderCallback } from 'react'
import { createRenderCounter } from '../../../shared/lib/renderCounter'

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
