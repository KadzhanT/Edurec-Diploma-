import { Badge, Card } from '../../../shared/ui'
import { fmtDateTime, fmtNumber } from '../../../shared/lib/format'
import type { StudentSummary } from '../../../shared/lib/types'
import s from './students.module.css'

export default function StudentDetails({ student, rank }: { student: StudentSummary | null; rank: number | undefined }) {
  return (
    <Card className={s.details}>
      <h2>Student</h2>
      {!student ? (
        <p className="sub">Click a row to see details.</p>
      ) : (
        <dl>
          <dt>Name</dt><dd>{student.fullName}</dd>
          <dt>Email</dt><dd>{student.email}</dd>
          <dt>Faculty</dt><dd>{student.faculty ?? '—'}</dd>
          <dt>Group</dt><dd>{student.group ?? '—'}</dd>
          <dt>Year</dt><dd>{student.yearOfStudy ?? '—'}</dd>
          <dt>Roles</dt><dd>{student.roles.map((r) => <Badge key={r}>{r}</Badge>)}</dd>
          <dt>Events</dt><dd>{student.interactionCount}</dd>
          <dt>Enrolled</dt><dd>{student.enrollCount}</dd>
          <dt>Completed</dt><dd>{student.completeCount}</dd>
          <dt>Avg grade</dt><dd>{fmtNumber(student.avgGrade)}</dd>
          <dt>Avg rating</dt><dd>{fmtNumber(student.avgRating)}</dd>
          <dt>Activity</dt><dd>{rank ?? '—'} percentile</dd>
          <dt>Last active</dt><dd>{fmtDateTime(student.lastActivity)}</dd>
        </dl>
      )}
    </Card>
  )
}
