import { Profiler, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { ErrorState, Spinner } from '../../../shared/ui'
import { FACULTIES } from '../../../shared/lib/constants'
import { fmtDate, fmtNumber } from '../../../shared/lib/format'
import type { StudentSummary } from '../../../shared/lib/types'
import { fetchStudents } from '../managementSlice'
import { COLUMNS, compareBy, computeRanksNaive, facultySummary, isLearner, matches, type SortDir, type SortKey } from './studentsData'
import { RenderStats } from './RenderStats'
import { createTableStats } from './tableStats'
import StudentDetails from './StudentDetails'
import FacultySummary from './FacultySummary'
import s from './students.module.css'

const stats = createTableStats()

/**
 * BASELINE (unoptimized) version of the students table, kept for the before/after comparison.
 * Known problems, all fixed in StudentsTablePage:
 *  1. filter, O(n²) ranking, sorting and the summary run in the render body on every render;
 *  2. all ~3,000 rows are mounted in the DOM;
 *  3. rows are not memoized and get new inline callbacks, so every row re-renders on any state change;
 *  4. the search filters on every keystroke (no debounce);
 *  5. a "loaded N s ago" clock in the page state re-renders the whole page every second;
 *  6. the chart (Recharts) is imported statically.
 */
export default function StudentsNaivePage() {
  const dispatch = useAppDispatch()
  const { items, status, error, loadedAt } = useAppSelector((st) => st.management.students)
  const [search, setSearch] = useState('')
  const [faculty, setFaculty] = useState('')
  const [year, setYear] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('fullName')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    dispatch(fetchStudents())
  }, [dispatch])

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  if (status === 'failed') return <ErrorState message={error} onRetry={() => dispatch(fetchStudents({ force: true }))} />
  if (status !== 'succeeded') return <Spinner label="Loading students…" />

  // (1) recomputed on every render, including every clock tick
  const learners = items.filter(isLearner)
  const ranks = computeRanksNaive(learners)
  const filters = { q: search, faculty, year }
  const rows = learners.filter((u) => matches(u, filters)).sort(compareBy(sortKey, sortDir, ranks))
  const summary = facultySummary(rows)
  const selected = learners.find((u) => u.id === selectedId) ?? null

  const sortBy = (key: SortKey) => {
    setSortDir(key === sortKey && sortDir === 'asc' ? 'desc' : 'asc')
    setSortKey(key)
  }

  return (
    <div className={s.page}>
      <div className={s.toolbar}>
        <input type="search" aria-label="Search students" placeholder="Search name, email, group…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Faculty" value={faculty} onChange={(e) => setFaculty(e.target.value)}>
          <option value="">All faculties</option>
          {FACULTIES.map((f) => <option key={f}>{f}</option>)}
        </select>
        <select aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">All years</option>
          {[1, 2, 3, 4].map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>
      <div className={s.meta}>
        <span>Baseline version · <Link to="/manage/students">open the optimized table</Link></span>
        <span>{rows.length.toLocaleString()} of {learners.length.toLocaleString()} students</span>
        <span>loaded {Math.round((now - (loadedAt ?? now)) / 1000)} s ago</span>
        <RenderStats stats={stats} />
      </div>
      <div className={s.layout}>
        <Profiler id="students-naive" onRender={stats.onRender}>
          <div className={s.table}>
            <div className={s.scroll}>
              <div className={s.inner}>
                <div className={`${s.cols} ${s.head}`}>
                  {COLUMNS.map((c) => (
                    <button key={c.key} className={`${c.numeric ? s.num : ''} ${c.key === sortKey ? s.sorted : ''}`} onClick={() => sortBy(c.key)}>
                      {c.label}{c.key === sortKey ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                    </button>
                  ))}
                </div>
                {/* (2) every row is in the DOM */}
                <div className={s.body}>
                  {rows.map((u) => (
                    // (3) new closure per row on every render; NaiveRow is not memoized
                    <NaiveRow key={u.id} student={u} rank={ranks.get(u.id)} selected={u.id === selectedId} onSelect={() => setSelectedId(u.id)} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Profiler>
        <div className={s.side}>
          <StudentDetails student={selected} rank={selected ? ranks.get(selected.id) : undefined} />
          <FacultySummary stats={summary} />
        </div>
      </div>
    </div>
  )
}

function NaiveRow({ student: u, rank, selected, onSelect }: { student: StudentSummary; rank: number | undefined; selected: boolean; onSelect: () => void }) {
  stats.rows.inc()
  return (
    <div className={`${s.cols} ${s.row} ${selected ? s.selected : ''}`} onClick={onSelect}>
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
}
