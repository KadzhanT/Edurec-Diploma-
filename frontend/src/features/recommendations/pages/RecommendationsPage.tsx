import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { CourseCard, CourseGrid, EmptyState, ErrorState, Spinner } from '../../../shared/ui'
import { fetchRecommendations } from '../learningSlice'

export default function RecommendationsPage() {
  const dispatch = useAppDispatch()
  const limit = useAppSelector((s) => s.settings.recommendationsLimit)
  const { items, status, error } = useAppSelector((s) => s.learning.recommendations)
  const name = useAppSelector((s) => s.auth.user?.fullName)

  // The thunk's `condition` decides whether a request is needed (cached, invalidated or a new limit).
  useEffect(() => {
    dispatch(fetchRecommendations(limit))
  }, [dispatch, limit])

  return (
    <div>
      <h1>Recommended for you{name ? `, ${name.split(' ')[0]}` : ''}</h1>
      <p className="sub">Item-based collaborative filtering: courses that students with similar choices also took.</p>
      {status === 'failed' ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchRecommendations(limit))} />
      ) : status !== 'succeeded' ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState>No recommendations yet. <Link to="/courses">Browse the catalog</Link> and enroll in a few courses.</EmptyState>
      ) : (
        <CourseGrid>
          {items.map((r) => <CourseCard key={r.course.id} course={r.course} note={r.reason} score={r.score} />)}
        </CourseGrid>
      )}
    </div>
  )
}
