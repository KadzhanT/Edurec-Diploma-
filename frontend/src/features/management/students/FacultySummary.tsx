import BarChartCard from '../../../shared/charts/BarChartCard'
import type { FacultyStats } from './studentsData'

/** Summary chart of the filtered rows. Depends on Recharts, the heaviest library of the app. */
export default function FacultySummary({ stats }: { stats: FacultyStats[] }) {
  return (
    <BarChartCard
      title="Average grade by faculty (filtered)"
      data={stats.map((f) => ({ label: f.faculty.replace('Information Technology', 'IT'), value: f.avgGrade }))}
      valueLabel="Average grade"
      digits={1}
      height={220}
    />
  )
}
