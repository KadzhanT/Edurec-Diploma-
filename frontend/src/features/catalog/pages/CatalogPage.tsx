import { useEffect, useMemo, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { useQueryParams } from '../../../shared/hooks/useQueryParams'
import { CourseCard, CourseGrid, EmptyState, ErrorState, Pager, Spinner } from '../../../shared/ui'
import type { CourseQuery } from '../../../shared/lib/types'
import { fetchCourses, invalidateCatalog } from '../catalogSlice'
import { CourseFilters, type FilterValues } from '../components/CourseFilters'
import s from '../components/catalog.module.css'

const DEFAULTS = { q: '', category: '', difficulty: '', page: '0' }

/**
 * Container: URL query string -> CourseQuery -> fetchCourses thunk.
 * The URL is the source of truth for the filters, so Back/Forward, reload and shared links restore them.
 */
export default function CatalogPage() {
  const dispatch = useAppDispatch()
  const pageSize = useAppSelector((st) => st.settings.pageSize)
  const { items, total, status, error } = useAppSelector((st) => st.catalog)
  const [params, setParams] = useQueryParams(DEFAULTS)

  // The text box updates instantly; the URL (and the request) only after the user stops typing.
  const [search, setSearch] = useState(params.q)
  const debouncedSearch = useDebounce(search, 400)
  useEffect(() => {
    if (debouncedSearch.trim() !== params.q) setParams({ q: debouncedSearch.trim(), page: '0' })
  }, [debouncedSearch]) // eslint-disable-line react-hooks/exhaustive-deps
  // Back/Forward changed q in the URL: adjust the text box during render (no extra effect pass).
  const [urlQ, setUrlQ] = useState(params.q)
  if (params.q !== urlQ) {
    setUrlQ(params.q)
    setSearch(params.q)
  }

  const query = useMemo<CourseQuery>(
    () => ({
      q: params.q || undefined,
      category: params.category || undefined,
      difficulty: params.difficulty ? Number(params.difficulty) : undefined,
      page: Number(params.page) || 0,
      size: pageSize,
    }),
    [params, pageSize],
  )

  useEffect(() => {
    const promise = dispatch(fetchCourses(query))
    return () => promise.abort() // a newer query or leaving the page cancels the request in flight
  }, [dispatch, query])

  const values: FilterValues = { search, category: params.category, difficulty: params.difficulty }
  const onChange = (patch: Partial<FilterValues>) => {
    if (patch.search !== undefined) setSearch(patch.search)
    const { search: _search, ...rest } = patch
    if (Object.keys(rest).length) setParams({ ...rest, page: '0' }, { replace: false })
  }
  const onReset = () => {
    setSearch('')
    setParams({ q: '', category: '', difficulty: '', page: '0' }, { replace: false })
  }

  return (
    <div>
      <h1>Course catalog</h1>
      <p className="sub">Full-text search over names, descriptions and tags.</p>
      <CourseFilters values={values} onChange={onChange} onReset={onReset} />
      <div className={s.summary}>
        {status === 'succeeded' && <span>{total} course{total === 1 ? '' : 's'} found</span>}
        {status === 'loading' && items.length > 0 && <span>Updating…</span>}
      </div>
      {status === 'failed' ? (
        <ErrorState message={error} onRetry={() => { dispatch(invalidateCatalog()); dispatch(fetchCourses(query)) }} />
      ) : status === 'loading' && items.length === 0 ? (
        <Spinner />
      ) : status === 'succeeded' && items.length === 0 ? (
        <EmptyState>No courses match the filters.</EmptyState>
      ) : (
        <>
          <CourseGrid>
            {items.map((c) => <CourseCard key={c.id} course={c} />)}
          </CourseGrid>
          <Pager page={query.page} size={pageSize} total={total} onChange={(p) => setParams({ page: String(p) }, { replace: false })} />
        </>
      )}
    </div>
  )
}
