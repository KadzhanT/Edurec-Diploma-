import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'
import type { BarDatum } from '../../shared/charts/BarChartCard'

const selectCourses = (s: RootState) => s.management.courses.items
const selectStudents = (s: RootState) => s.management.students.items

/** Memoized derived data: recomputed only when the source arrays change. */
export const selectKpis = createSelector([selectCourses, selectStudents], (courses, students) => {
  const learners = students.filter((u) => u.roles.includes('STUDENT'))
  const ratingCount = courses.reduce((a, c) => a + c.ratingCount, 0)
  const ratingSum = courses.reduce((a, c) => a + (c.avgRating ?? 0) * c.ratingCount, 0)
  return {
    courses: courses.length,
    students: learners.length,
    enrollments: courses.reduce((a, c) => a + c.enrollCount, 0),
    avgRating: ratingCount ? ratingSum / ratingCount : null,
    active: learners.filter((u) => u.interactionCount > 0).length,
  }
})

export const selectTopCourses = createSelector([selectCourses], (courses): BarDatum[] =>
  [...courses].sort((a, b) => b.enrollCount - a.enrollCount).slice(0, 10).map((c) => ({ label: c.name, value: c.enrollCount })),
)

export const selectEnrollmentsByCategory = createSelector([selectCourses], (courses): BarDatum[] => {
  const by = new Map<string, number>()
  for (const c of courses) by.set(c.category, (by.get(c.category) ?? 0) + c.enrollCount)
  return [...by].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
})

export const selectGradeByFaculty = createSelector([selectStudents], (students): BarDatum[] => {
  const by = new Map<string, { sum: number; n: number }>()
  for (const u of students) {
    if (!u.faculty || u.avgGrade === null) continue
    const g = by.get(u.faculty) ?? { sum: 0, n: 0 }
    g.sum += u.avgGrade
    g.n++
    by.set(u.faculty, g)
  }
  return [...by].map(([label, g]) => ({ label, value: g.sum / g.n })).sort((a, b) => b.value - a.value)
})
