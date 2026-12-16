import { lazy, memo, Profiler, Suspense, useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { List, type RowComponentProps } from 'react-window'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { useQueryParams } from '../../../shared/hooks/useQueryParams'
import { ErrorState, Spinner } from '../../../shared/ui'
import { FACULTIES } from '../../../shared/lib/constants'
import { fmtDate, fmtNumber } from '../../../shared/lib/format'
import type { StudentSummary } from '../../../shared/lib/types'
import { fetchStudents } from '../managementSlice'
import { COLUMNS, compareBy, computeRanks, facultySummary, isLearner, matches, type SortDir, type SortKey } from './studentsData'
import { RenderStats } from './RenderStats'
import { createTableStats } from './tableStats'
import s from './students.module.css'

// Loading optimization: Recharts (the largest dependency) and the details card are separate chunks,
// fetched after the table is on screen.
const FacultySummary = lazy(() => import('./FacultySummary'))
const StudentDetails = lazy(() => import('./StudentDetails'))

const stats = createTableStats()
const ROW_HEIGHT = 40
const DEFAULTS = { q: '', faculty: '', year: '', sort: 'fullName', dir: 'asc' }

/**
 * OPTIMIZED students table (compare with StudentsNaivePage):
 *  - derived data in useMemo, each step recomputed only when its inputs change; ranking is O(n log n);
 *  - react-window virtualization: only the visible rows (~15) are mounted;
 *  - rows are React.memo with stable props, so selecting a row re-renders two rows, not all;
 *  - useCallback keeps handler identities stable;
 *  - debounced search; filters and sorting live in the URL;
 *  - the clock is isolated in its own component;
 *  - the chart and the details card are lazy-loaded.
 */
export default function StudentsTablePage() {
  const dispatch = useAppDispatch()
  const { items, status, error, loadedAt } = useAppSelector((st) => st.management.students)
  const [params, setParams] = useQueryParams(DEFAULTS)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [search, setSearch] = useState(params.q)
  const debouncedSearch = useDebounce(search, 250)
  useEffect(() => {
    if (debouncedSearch !== params.q) setParams({ q: debouncedSearch })
  }, [debouncedSearch]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    dispatch(fetchStudents())
  }, [dispatch])

  const sortKey = params.sort as SortKey
  const sortDir = params.dir as SortDir

  const learners = useMemo(() => items.filter(isLearner), [items])
  const ranks = useMemo(() => computeRanks(learners), [learners])
  const filtered = useMemo(
    () => {
      const f = { q: params.q, faculty: params.faculty, year: params.year }
      const q = f.q.trim().toLowerCase()
      return learners.filter((u) => matches(u, f, q))
    },
    [learners, params.q, params.faculty, params.year],
  )
  const rows = useMemo(() => [...filtered].sort(compareBy(sortKey, sortDir, ranks)), [filtered, sortKey, sortDir, ranks])
  const summary = useMemo(() => facultySummary(filtered), [filtered])
  const selected = useMemo(() => learners.find((u) => u.id === selectedId) ?? null, [learners, selectedId])

  const onSelect = useCallback((id: string) => setSelectedId(id), [])
  const onSort = useCallback(
    (key: SortKey) => setParams({ sort: key, dir: key === sortKey && sortDir === 'asc' ? 'desc' : 'asc' }),
    [setParams, sortKey, sortDir],
  )
  const rowProps = useMemo(() => ({ rows, ranks, selectedId, onSelect }), [rows, ranks, selectedId, onSelect])

  if (status === 'failed') return <ErrorState message={error} onRetry={() => dispatch(fetchStudents({ force: true }))} />
  if (status !== 'succeeded') return <Spinner label="Loading students…" />

  return (
    <div className={s.page}>
      <div className={s.toolbar}>
        <input type="search" aria-label="Search students" placeholder="Search name, email, group…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Faculty" value={params.faculty} onChange={(e) => setParams({ faculty: e.target.value }, { replace: false })}>
          <option value="">All faculties</option>
          {FACULTIES.map((f) => <option key={f}>{f}</option>)}
        </select>
        <select aria-label="Year" value={params.year} onChange={(e) => setParams({ year: e.target.value }, { replace: false })}>
          <option value="">All years</option>
          {[1, 2, 3, 4].map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>
      <div className={s.meta}>
        <span>Optimized version · <Link to="/manage/students/naive">open the baseline</Link></span>
        <span>{rows.length.toLocaleString()} of {learners.length.toLocaleString()} students</span>
        <LoadedAgo loadedAt={loadedAt} />
        <RenderStats stats={stats} />
      </div>
      <div className={s.layout}>
        <Profiler id="students-optimized" onRender={stats.onRender}>
          <div className={s.table}>
            <div className={s.scroll}>
              <div className={s.inner}>
                <TableHeader sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
                <List
                  rowComponent={VirtualRow}
                  rowCount={rows.length}
                  rowHeight={ROW_HEIGHT}
                  rowProps={rowProps}
                  overscanCount={6}
                  style={{ height: 560 }}
                />
              </div>
            </div>
          </div>
        </Profiler>
        <div className={s.side}>
          <Suspense fallback={<Spinner />}>
            <StudentDetails student={selected} rank={selected ? ranks.get(selected.id) : undefined} />
            <FacultySummary stats={summary} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}

/** State colocation: only this component re-renders every second. */
function LoadedAgo({ loadedAt }: { loadedAt: number | null }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return <span>loaded {Math.round((now - (loadedAt ?? now)) / 1000)} s ago</span>
}

const TableHeader = memo(function TableHeader({ sortKey, sortDir, onSort }: { sortKey: SortKey; sortDir: SortDir; onSort: (k: SortKey) => void }) {
  return (
    <div className={`${s.cols} ${s.head}`} role="row">
      {COLUMNS.map((c) => (
        <button key={c.key} className={`${c.numeric ? s.num : ''} ${c.key === sortKey ? s.sorted : ''}`} onClick={() => onSort(c.key)}>
          {c.label}{c.key === sortKey ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
        </button>
      ))}
    </div>
  )
})

interface RowData {
  rows: StudentSummary[]
  ranks: Map<string, number>
  selectedId: string | null
  onSelect: (id: string) => void
}

/** Adapter called by react-window for each visible index; picks the row-specific props. */
function VirtualRow({ index, style, ariaAttributes, rows, ranks, selectedId, onSelect }: RowComponentProps<RowData>) {
  const u = rows[index]
  return <StudentRow student={u} rank={ranks.get(u.id)} selected={u.id === selectedId} onSelect={onSelect} style={style} aria={ariaAttributes} />
}

interface RowProps {
  student: StudentSummary
  rank: number | undefined
  selected: boolean
  onSelect: (id: string) => void
  style: CSSProperties
  aria: RowComponentProps<RowData>['ariaAttributes']
}

/**
 * Memoized: re-renders only when its own student, selection or position changes.
 * react-window passes a new `style` object on every render, so positions are compared by value.
 */
const sameRow = (a: RowProps, b: RowProps) =>
  a.student === b.student && a.rank === b.rank && a.selected === b.selected && a.onSelect === b.onSelect &&
  a.style.top === b.style.top && a.style.height === b.style.height && a.aria['aria-posinset'] === b.aria['aria-posinset']

const StudentRow = memo(function StudentRow({ student: u, rank, selected, onSelect, style, aria }: RowProps) {
  stats.rows.inc()
  return (
    <div {...aria} style={style} className={`${s.cols} ${s.row} ${selected ? s.selected : ''}`} onClick={() => onSelect(u.id)}>
      <div className={s.cell}>{u.fullName}<small>{u.email}</small></div>
      <div className={s.cell}>{u.faculty ?? '—'}<small>{u.group}</small></div>
      <div className={`${s.cell} ${s.num}`}>{u.yearOfStudy ?? '—'}</div>
      <div className={`${s.cell} ${s.num}`}>{u.interactionCount}</div>
      <div className={`${s.cell} ${s.num}`}>{u.enrollCount}</div>
      <div className={`${s.cell} ${s.num}`}>{u.completeCount}</div>
      <div className={`${s.cell} ${s.num}`}>{fmtNumber(u.avgGrade)}</div>
      <div className={`${s.cell} ${s.num}`}>{fmtNumber(u.avgRating)}</div>
      <div className={`${s.cell} ${s.num}`}>{rank ?? '—'}</div>
      <div className={`${s.cell} ${s.num}`}>{fmtDate(u.lastActivity)}</div>
    </div>
  )
}, sameRow)
