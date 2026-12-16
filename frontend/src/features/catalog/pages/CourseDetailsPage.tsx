import { useEffect, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { recordInteraction } from '../../recommendations'
import { selectCan } from '../../auth'
import { Badge, Button, Card, CourseCard, ErrorState, Spinner } from '../../../shared/ui'
import { difficultyLabel, fmtNumber } from '../../../shared/lib/format'
import type { InteractionType } from '../../../shared/lib/types'
import { fetchCourseDetails } from '../catalogSlice'
import s from '../components/catalog.module.css'

/** /courses/:courseId: the dynamic URL parameter drives the thunk. */
export default function CourseDetailsPage() {
  const { courseId = '' } = useParams()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const { course, similar, status, error } = useAppSelector((st) => st.catalog.details)
  const recorded = useAppSelector((st) => st.learning.recorded[courseId]) ?? []
  const canManage = useAppSelector(selectCan('courses:manage'))

  const viewed = useRef<string | null>(null)

  useEffect(() => {
    const p = dispatch(fetchCourseDetails(courseId))
    if (viewed.current !== courseId) {
      viewed.current = courseId // StrictMode runs effects twice in dev: log one VIEW per visit
      dispatch(recordInteraction({ courseId, type: 'VIEW' })) // implicit feedback for the CF model
    }
    return () => p.abort()
  }, [dispatch, courseId])

  const act = (type: InteractionType, value?: number) => dispatch(recordInteraction({ courseId, type, value }))

  if (status === 'failed') return <ErrorState message={error} onRetry={() => dispatch(fetchCourseDetails(courseId))} />
  if (!course || course.id !== courseId) return <Spinner />

  const enrolled = recorded.includes('ENROLL')
  const completed = recorded.includes('COMPLETE')
  const rated = recorded.includes('RATE')

  return (
    <div>
      {/* history.back keeps the catalog filters, which live in the previous URL */}
      <a className={s.back} href="/courses" onClick={(e) => { e.preventDefault(); navigate(-1) }}>← Back</a>
      <div className={s.details}>
        <Card>
          <div className="row">
            <Badge muted>{course.code}</Badge>
            <Badge>{course.category}</Badge>
            <span className="spacer" />
            {canManage && <Link to={`/manage/courses/${course.id}/edit`}>Edit course</Link>}
          </div>
          <h1 style={{ marginTop: '0.6rem' }}>{course.name}</h1>
          <p>{course.description}</p>
          <div className={s.tags}>{course.tags.map((t) => <Badge key={t} muted>#{t}</Badge>)}</div>
          <div className={s.facts}>
            <div className={s.fact}><b>{course.credits}</b><span>credits</span></div>
            <div className={s.fact}><b>{difficultyLabel(course.difficulty)}</b><span>difficulty</span></div>
            <div className={s.fact}><b>{course.instructor}</b><span>instructor</span></div>
            <div className={s.fact}><b>{course.teachingLanguage}</b><span>language</span></div>
            <div className={s.fact}><b>{course.enrollCount}</b><span>enrolled</span></div>
            <div className={s.fact}><b>★ {fmtNumber(course.avgRating)}</b><span>{course.ratingCount} ratings</span></div>
          </div>
          <div className={s.actions}>
            <Button variant="primary" disabled={enrolled} onClick={() => act('ENROLL')}>{enrolled ? '✓ Enrolled' : 'Enroll'}</Button>
            <Button disabled={completed} onClick={() => act('COMPLETE')}>{completed ? '✓ Completed' : 'Mark completed'}</Button>
            <span className={s.stars} aria-label="Rate the course">
              {[1, 2, 3, 4, 5].map((n) => (
                <Button key={n} variant="ghost" disabled={rated} title={`Rate ${n}`} onClick={() => act('RATE', n)}>☆</Button>
              ))}
            </span>
            {rated && <span className="sub" style={{ margin: 0 }}>Rated</span>}
          </div>
        </Card>
        <div>
          <h2>Students who took this also took</h2>
          <div className={s.similar}>
            {similar.length === 0 ? <p className="sub">Not enough data yet.</p> : similar.map((r) => (
              <CourseCard key={r.course.id} course={r.course} score={r.score} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
