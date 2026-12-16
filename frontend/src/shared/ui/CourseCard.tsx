import { memo } from 'react'
import { Link } from 'react-router-dom'
import type { Course } from '../lib/types'
import { difficultyLabel, fmtNumber } from '../lib/format'
import { Badge } from './Card'
import s from './courseCard.module.css'

interface Props {
  course: Course
  /** Extra line under the title, e.g. the recommendation reason. */
  note?: string
  score?: number
}

/** Presentational course tile, shared by the catalog, recommendations and the course page. */
export const CourseCard = memo(function CourseCard({ course, note, score }: Props) {
  return (
    <Link to={`/courses/${course.id}`} className={s.card}>
      <div className={s.top}>
        <span className={s.code}>{course.code}</span>
        <Badge muted>{difficultyLabel(course.difficulty)}</Badge>
      </div>
      <div className={s.name}>{course.name}</div>
      <div className={s.meta}>{course.category} · {course.credits} cr · {course.instructor}</div>
      {note && <div className={s.note}>{note}</div>}
      <div className={s.stats}>
        <span>👥 {course.enrollCount}</span>
        <span>★ {fmtNumber(course.avgRating)}</span>
        {score !== undefined && <span className={s.score}>score {score.toFixed(2)}</span>}
      </div>
    </Link>
  )
})

export function CourseGrid({ children }: { children: React.ReactNode }) {
  return <div className={s.grid}>{children}</div>
}
