import type { StudentSummary } from '../../../shared/lib/types'
import { compareBy, computeRanks, computeRanksNaive, facultySummary, matches } from './studentsData'

const student = (i: number, extra: Partial<StudentSummary> = {}): StudentSummary => ({
  id: `s${i}`, email: `s${i}@demo.kz`, fullName: `Student ${i}`, faculty: i % 2 ? 'Mathematics' : 'Economics', group: `G-${i}`,
  yearOfStudy: (i % 4) + 1, roles: ['STUDENT'], interactionCount: (i * 7) % 23, enrollCount: 1, completeCount: 0,
  avgGrade: i % 5 === 0 ? null : 50 + (i % 50), avgRating: null, lastActivity: null, ...extra,
})

describe('students data processing', () => {
  const rows = Array.from({ length: 300 }, (_, i) => student(i))

  it('the O(n log n) ranking gives the same percentiles as the naive O(n²) one', () => {
    expect(computeRanks(rows)).toEqual(computeRanksNaive(rows))
  })

  it('filters by text, faculty and year', () => {
    expect(matches(student(1), { q: 'G-1', faculty: '', year: '' })).toBe(true)
    expect(matches(student(1), { q: '', faculty: 'Economics', year: '' })).toBe(false)
    expect(matches(student(1), { q: '', faculty: '', year: '2' })).toBe(true)
  })

  it('sorts numbers and puts empty values last in both directions', () => {
    const list = [student(1, { avgGrade: 70 }), student(2, { avgGrade: null }), student(3, { avgGrade: 90 })]
    const ranks = new Map()
    expect([...list].sort(compareBy('avgGrade', 'desc', ranks)).map((u) => u.avgGrade)).toEqual([90, 70, null])
    expect([...list].sort(compareBy('avgGrade', 'asc', ranks)).map((u) => u.avgGrade)).toEqual([70, 90, null])
  })

  it('summarizes faculties, ignoring missing grades', () => {
    const summary = facultySummary([student(1, { avgGrade: 60 }), student(3, { avgGrade: 80 }), student(5, { avgGrade: null })])
    expect(summary).toEqual([{ faculty: 'Mathematics', students: 3, avgGrade: 70, avgActivity: expect.any(Number) }])
  })
})
