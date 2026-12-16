import { setupStore } from '../../app/store'
import { mockFetch } from '../../test/utils'
import type { Course } from '../../shared/lib/types'
import { fetchCourses } from './catalogSlice'

const course = (id: string) => ({ id, code: id, name: id }) as Course
const page = (...ids: string[]) => ({ items: ids.map(course), page: 0, size: 12, total: ids.length })

/** fetch whose responses are released by hand, to reproduce out-of-order responses. */
function deferredFetch() {
  const pending = new Map<string, (body: unknown) => void>()
  const fetch = mockFetch((_m, url) => new Promise((resolve) => pending.set(new URL(url, 'http://x').searchParams.get('q') ?? '', (body) => resolve({ body }))))
  return { fetch, release: (q: string, body: unknown) => pending.get(q)!(body) }
}

describe('catalog slice', () => {
  it('goes through loading and succeeded', async () => {
    mockFetch(() => ({ body: page('a', 'b') }))
    const store = setupStore()
    const p = store.dispatch(fetchCourses({ page: 0, size: 12 }))
    expect(store.getState().catalog.status).toBe('loading')
    await p
    expect(store.getState().catalog).toMatchObject({ status: 'succeeded', total: 2 })
  })

  it('ignores the response of an older search that arrives last (race condition)', async () => {
    const { release } = deferredFetch()
    const store = setupStore()
    const first = store.dispatch(fetchCourses({ q: 'dat', page: 0, size: 12 }))
    const second = store.dispatch(fetchCourses({ q: 'data', page: 0, size: 12 }))

    release('data', page('new'))
    await second
    release('dat', page('stale'))
    await first

    expect(store.getState().catalog.items.map((c) => c.id)).toEqual(['new'])
  })

  it('does not refetch a query that is already in the store', async () => {
    const fetch = mockFetch(() => ({ body: page('a') }))
    const store = setupStore()
    await store.dispatch(fetchCourses({ q: 'sql', page: 0, size: 12 }))
    await store.dispatch(fetchCourses({ q: 'sql', page: 0, size: 12 }))
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('keeps the previous state when a request is aborted', async () => {
    deferredFetch()
    const store = setupStore()
    const p = store.dispatch(fetchCourses({ q: 'x', page: 0, size: 12 }))
    p.abort()
    await p
    expect(store.getState().catalog).toMatchObject({ status: 'idle', error: null })
  })

  it('stores the error message when the API fails', async () => {
    mockFetch(() => ({ status: 500, body: { detail: 'Database is down' } }))
    const store = setupStore()
    await store.dispatch(fetchCourses({ page: 0, size: 12 }))
    expect(store.getState().catalog).toMatchObject({ status: 'failed', error: 'Database is down' })
  })
})
