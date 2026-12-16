import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { invalidateCatalog } from '../../catalog'
import { coursesApi, toErrorMessage } from '../../../shared/api'
import { Button, Card, ErrorState, Spinner } from '../../../shared/ui'
import { CATEGORIES } from '../../../shared/lib/constants'
import type { Course, CourseInput } from '../../../shared/lib/types'
import { createCourse, resetSaveStatus, updateCourse } from '../managementSlice'
import s from '../components/manage.module.css'

const EMPTY: CourseInput = {
  code: '', name: '', description: '', category: CATEGORIES[0], credits: 5, difficulty: 2, teachingLanguage: 'EN', instructor: '', tags: [],
}

/** /manage/courses/new and /manage/courses/:courseId/edit */
export default function CourseFormPage() {
  const { courseId } = useParams()
  const dispatch = useAppDispatch()
  const cached = useAppSelector((st) => st.management.courses.items.find((c) => c.id === courseId))
  const [loaded, setLoaded] = useState<Course | null>(cached ?? null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    dispatch(resetSaveStatus())
    if (!courseId || cached) return
    const ctrl = new AbortController()
    coursesApi.get(courseId, { signal: ctrl.signal }).then(setLoaded, (e) => !ctrl.signal.aborted && setLoadError(toErrorMessage(e)))
    return () => ctrl.abort()
  }, [courseId]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loadError) return <ErrorState message={loadError} />
  if (courseId && !loaded) return <Spinner />
  return <CourseForm key={courseId ?? 'new'} id={courseId} initial={loaded ?? EMPTY} />
}

function CourseForm({ id, initial }: { id?: string; initial: CourseInput }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { saveStatus, saveError } = useAppSelector((st) => st.management)
  const [form, setForm] = useState({ ...initial, tags: initial.tags.join(', ') })
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const input: CourseInput = {
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      credits: Number(form.credits),
      difficulty: Number(form.difficulty),
      teachingLanguage: form.teachingLanguage.trim(),
      instructor: form.instructor.trim(),
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
    }
    const res = id ? await dispatch(updateCourse({ id, input })) : await dispatch(createCourse(input))
    if (res.meta.requestStatus === 'fulfilled') {
      dispatch(invalidateCatalog())
      navigate('/manage/courses')
    }
  }

  return (
    <Card>
      <h2>{id ? `Edit ${initial.code}` : 'New course'}</h2>
      <form className={s.form} onSubmit={onSubmit}>
        <div className={s.grid2}>
          <label>Code<input required value={form.code} onChange={set('code')} /></label>
          <label>Name<input required value={form.name} onChange={set('name')} /></label>
        </div>
        <label>Description<textarea required rows={4} value={form.description} onChange={set('description')} /></label>
        <div className={s.grid2}>
          <label>
            Category
            <select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label>Instructor<input required value={form.instructor} onChange={set('instructor')} /></label>
          <label>Credits<input type="number" min={1} max={30} required value={form.credits} onChange={set('credits')} /></label>
          <label>Difficulty (1–5)<input type="number" min={1} max={5} required value={form.difficulty} onChange={set('difficulty')} /></label>
          <label>Language<input required value={form.teachingLanguage} onChange={set('teachingLanguage')} /></label>
        </div>
        <label>Tags (comma separated)<input value={form.tags} onChange={set('tags')} /></label>
        {saveError && <div className={s.error} role="alert">{saveError}</div>}
        <div className="row">
          <Button type="submit" variant="primary" disabled={saveStatus === 'loading'}>{saveStatus === 'loading' ? 'Saving…' : 'Save'}</Button>
          <Button onClick={() => navigate(-1)}>Cancel</Button>
        </div>
      </form>
    </Card>
  )
}
