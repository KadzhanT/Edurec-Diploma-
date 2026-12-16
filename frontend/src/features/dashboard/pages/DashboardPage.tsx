import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { fetchAllCourses, fetchStudents } from '../../management'
import { Card, ErrorState, Spinner } from '../../../shared/ui'
import BarChartCard from '../../../shared/charts/BarChartCard'
import { fmtNumber } from '../../../shared/lib/format'
import { selectEnrollmentsByCategory, selectGradeByFaculty, selectKpis, selectTopCourses } from '../selectors'
import s from './dashboard.module.css'

export default function DashboardPage() {
  const dispatch = useAppDispatch()
  const courses = useAppSelector((st) => st.management.courses)
  const students = useAppSelector((st) => st.management.students)
  const kpis = useAppSelector(selectKpis)
  const top = useAppSelector(selectTopCourses)
  const byCategory = useAppSelector(selectEnrollmentsByCategory)
  const byFaculty = useAppSelector(selectGradeByFaculty)

  useEffect(() => {
    dispatch(fetchAllCourses())
    dispatch(fetchStudents())
  }, [dispatch])

  const error = courses.error || students.error
  if (error) return <ErrorState message={error} onRetry={() => { dispatch(fetchAllCourses()); dispatch(fetchStudents({ force: true })) }} />
  if (courses.status !== 'succeeded' || students.status !== 'succeeded') return <Spinner label="Loading analytics…" />

  return (
    <div className={s.page}>
      <div className={s.kpis}>
        <Kpi label="Courses" value={kpis.courses} />
        <Kpi label="Students" value={kpis.students} />
        <Kpi label="Active students" value={kpis.active} />
        <Kpi label="Enrollments" value={kpis.enrollments} />
        <Kpi label="Average rating" value={fmtNumber(kpis.avgRating, 2)} />
      </div>
      <BarChartCard title="Top 10 courses by enrollments" data={top} valueLabel="Enrollments" horizontal height={320} />
      <div className={s.two}>
        <BarChartCard title="Enrollments by category" data={byCategory} valueLabel="Enrollments" />
        <BarChartCard title="Average grade by faculty" data={byFaculty} valueLabel="Average grade" digits={1} />
      </div>
    </div>
  )
}

function Kpi({ label, value }: { label: string; value: number | string }) {
  return (
    <Card className={s.kpi}>
      <span>{label}</span>
      <b>{typeof value === 'number' ? value.toLocaleString() : value}</b>
    </Card>
  )
}
