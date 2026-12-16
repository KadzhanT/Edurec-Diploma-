import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { coursesApi, isAbortError, toErrorMessage } from '../../shared/api'
import type { AsyncStatus, Course, CourseQuery, Recommendation } from '../../shared/lib/types'

export const queryKey = (q: CourseQuery) => JSON.stringify([q.q ?? '', q.category ?? '', q.difficulty ?? '', q.page, q.size])

export interface CatalogState {
  items: Course[]
  total: number
  /** Key of the query the list belongs to; a repeated query with the same key is served from the store. */
  queryKey: string | null
  status: AsyncStatus
  error: string | null
  /** requestId of the newest search; responses of older searches are ignored (race protection). */
  currentRequestId: string | null
  details: {
    course: Course | null
    similar: Recommendation[]
    status: AsyncStatus
    error: string | null
  }
}

const initialState: CatalogState = {
  items: [],
  total: 0,
  queryKey: null,
  status: 'idle',
  error: null,
  currentRequestId: null,
  details: { course: null, similar: [], status: 'idle', error: null },
}

type ThunkCfg = { rejectValue: string; state: { catalog: CatalogState } }

export const fetchCourses = createAsyncThunk<{ items: Course[]; total: number }, CourseQuery, ThunkCfg>(
  'catalog/fetchCourses',
  async (query, { signal, rejectWithValue }) => {
    try {
      const page = await coursesApi.search(query, { signal })
      return { items: page.items, total: page.total }
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
  {
    // Skip a redundant request when this exact query is already in the store (e.g. Back from a course page).
    // Requests in flight are not deduplicated here: the component aborts the previous one, the latest wins.
    condition: (query, { getState }) => {
      const s = getState().catalog
      return !(s.queryKey === queryKey(query) && s.status === 'succeeded')
    },
  },
)

/** Course page: the course and its "students also took" list, loaded in parallel. */
export const fetchCourseDetails = createAsyncThunk<{ course: Course; similar: Recommendation[] }, string, ThunkCfg>(
  'catalog/fetchCourseDetails',
  async (id, { signal, rejectWithValue }) => {
    try {
      const [course, similar] = await Promise.all([coursesApi.get(id, { signal }), coursesApi.similar(id, 5, { signal })])
      return { course, similar }
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
)

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    /** Forces the next fetchCourses to hit the API (e.g. after a course was edited). */
    invalidateCatalog: (s) => {
      s.queryKey = null
      s.status = 'idle'
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchCourses.pending, (s, { meta }) => {
      s.status = 'loading'
      s.error = null
      s.queryKey = queryKey(meta.arg)
      s.currentRequestId = meta.requestId
    })
      .addCase(fetchCourses.fulfilled, (s, { payload, meta }) => {
        if (meta.requestId !== s.currentRequestId) return // a newer search has started
        s.status = 'succeeded'
        s.items = payload.items
        s.total = payload.total
      })
      .addCase(fetchCourses.rejected, (s, { payload, meta }) => {
        if (meta.requestId !== s.currentRequestId) return
        if (meta.aborted) {
          s.status = 'idle' // cancelled by the component (unmount or a newer query)
          s.queryKey = null
          return
        }
        s.status = 'failed'
        s.error = payload ?? 'Failed to load courses'
      })
      .addCase(fetchCourseDetails.pending, (s, { meta }) => {
        s.details.status = 'loading'
        s.details.error = null
        if (s.details.course?.id !== meta.arg) {
          s.details.course = null
          s.details.similar = []
        }
      })
      .addCase(fetchCourseDetails.fulfilled, (s, { payload, meta }) => {
        if (payload.course.id !== meta.arg) return
        s.details = { ...payload, status: 'succeeded', error: null }
      })
      .addCase(fetchCourseDetails.rejected, (s, { payload, meta }) => {
        if (meta.aborted) return
        s.details.status = 'failed'
        s.details.error = payload ?? 'Failed to load the course'
      })
  },
})

export const { invalidateCatalog } = catalogSlice.actions
export default catalogSlice.reducer
