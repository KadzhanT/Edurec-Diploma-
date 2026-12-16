import type { StudentSummary } from '../../../shared/lib/types'

/** Pure data processing for the students table, shared by the naive and the optimized pages. */

export type SortKey = 'fullName' | 'faculty' | 'yearOfStudy' | 'interactionCount' | 'enrollCount' | 'completeCount' | 'avgGrade' | 'avgRating' | 'lastActivity' | 'rank'
export type SortDir = 'asc' | 'desc'

export interface StudentFilters {
  q: string
  faculty: string
  year: string
}

export interface FacultyStats {
  faculty: string
  students: number
  avgGrade: number
  avgActivity: number
}

/** Only learners are shown: staff accounts have no activity. */
export const isLearner = (u: StudentSummary) => u.roles.includes('STUDENT')

export function matches(u: StudentSummary, f: StudentFilters, q = f.q.trim().toLowerCase()) {
  if (f.faculty && u.faculty !== f.faculty) return false
  if (f.year && String(u.yearOfStudy) !== f.year) return false
  return !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.group ?? '').toLowerCase().includes(q)
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base' })

function value(u: StudentSummary, key: SortKey, ranks: Map<string, number>): string | number | null {
  if (key === 'rank') return ranks.get(u.id) ?? null
  if (key === 'lastActivity') return u.lastActivity ? Date.parse(u.lastActivity) : null
  return u[key]
}

export function compareBy(key: SortKey, dir: SortDir, ranks: Map<string, number>) {
  const sign = dir === 'asc' ? 1 : -1
  return (a: StudentSummary, b: StudentSummary) => {
    const va = value(a, key, ranks)
    const vb = value(b, key, ranks)
    if (va === null || vb === null) return va === vb ? 0 : va === null ? 1 : -1 // empty values last
    return sign * (typeof va === 'string' ? collator.compare(va, vb as string) : va - (vb as number))
  }
}

/**
 * Activity percentile of each student (100 = most active). Sorting once: O(n log n).
 */
export function computeRanks(rows: StudentSummary[]): Map<string, number> {
  const sorted = [...rows].sort((a, b) => a.interactionCount - b.interactionCount)
  const ranks = new Map<string, number>()
  let below = 0
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].interactionCount !== sorted[i - 1].interactionCount) below = i
    ranks.set(sorted[i].id, Math.round((below / Math.max(1, sorted.length - 1)) * 100))
  }
  return ranks
}

/**
 * The same percentile computed the naive way: for every student, count the students below. O(n²),
 * about 9 million comparisons for 3,000 rows. Used by the unoptimized page on purpose.
 */
export function computeRanksNaive(rows: StudentSummary[]): Map<string, number> {
  const ranks = new Map<string, number>()
  for (const u of rows) {
    let below = 0
    for (const other of rows) if (other.interactionCount < u.interactionCount) below++
    ranks.set(u.id, Math.round((below / Math.max(1, rows.length - 1)) * 100))
  }
  return ranks
}

export function facultySummary(rows: StudentSummary[]): FacultyStats[] {
  const by = new Map<string, { students: number; grades: number; gradeSum: number; activity: number }>()
  for (const u of rows) {
    const key = u.faculty ?? 'Not set'
    const g = by.get(key) ?? { students: 0, grades: 0, gradeSum: 0, activity: 0 }
    g.students++
    g.activity += u.interactionCount
    if (u.avgGrade !== null) {
      g.grades++
      g.gradeSum += u.avgGrade
    }
    by.set(key, g)
  }
  return [...by]
    .map(([faculty, g]) => ({ faculty, students: g.students, avgGrade: g.grades ? g.gradeSum / g.grades : 0, avgActivity: g.activity / g.students }))
    .sort((a, b) => b.students - a.students)
}

export const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: 'fullName', label: 'Student' },
  { key: 'faculty', label: 'Faculty' },
  { key: 'yearOfStudy', label: 'Year', numeric: true },
  { key: 'interactionCount', label: 'Events', numeric: true },
  { key: 'enrollCount', label: 'Enrolled', numeric: true },
  { key: 'completeCount', label: 'Completed', numeric: true },
  { key: 'avgGrade', label: 'Avg grade', numeric: true },
  { key: 'avgRating', label: 'Avg rating', numeric: true },
  { key: 'rank', label: 'Activity %', numeric: true },
  { key: 'lastActivity', label: 'Last active', numeric: true },
]
