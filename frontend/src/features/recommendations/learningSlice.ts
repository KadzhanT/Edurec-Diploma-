import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { learningApi, isAbortError, toErrorMessage } from '../../shared/api'
import type { AsyncStatus, Interaction, InteractionInput, Recommendation } from '../../shared/lib/types'

export interface LearningState {
  recommendations: { items: Recommendation[]; status: AsyncStatus; error: string | null; limit: number | null }
  history: { items: Interaction[]; page: number; total: number; status: AsyncStatus; error: string | null }
  /** Courses the user acted on in this session (to show "Enrolled" without reloading history). */
  recorded: Record<string, InteractionInput['type'][]>
}

const initialState: LearningState = {
  recommendations: { items: [], status: 'idle', error: null, limit: null },
  history: { items: [], page: 0, total: 0, status: 'idle', error: null },
  recorded: {},
}

type Cfg = { rejectValue: string; state: { learning: LearningState } }

export const fetchRecommendations = createAsyncThunk<Recommendation[], number, Cfg>(
  'learning/fetchRecommendations',
  async (limit, { signal, rejectWithValue }) => {
    try {
      return await learningApi.recommendations(limit, { signal })
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
  {
    // Served from the store unless invalidated (status back to 'idle') or a different limit is asked for.
    condition: (limit, { getState }) => {
      const r = getState().learning.recommendations
      return !(r.limit === limit && (r.status === 'loading' || r.status === 'succeeded'))
    },
  },
)

export const HISTORY_PAGE_SIZE = 15

export const fetchHistory = createAsyncThunk<{ items: Interaction[]; total: number; page: number }, number, Cfg>(
  'learning/fetchHistory',
  async (page, { signal, rejectWithValue }) => {
    try {
      const res = await learningApi.history(page, HISTORY_PAGE_SIZE, { signal })
      return { items: res.items, total: res.total, page }
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
)

/** VIEW / ENROLL / RATE / COMPLETE on a course. The backend evicts the cached recommendations of this student. */
export const recordInteraction = createAsyncThunk<Interaction, InteractionInput, Cfg>(
  'learning/recordInteraction',
  async (input, { rejectWithValue }) => {
    try {
      return await learningApi.record(input)
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
)

const learningSlice = createSlice({
  name: 'learning',
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchRecommendations.pending, (s, { meta }) => {
      s.recommendations.limit = meta.arg
      s.recommendations.status = 'loading'
      s.recommendations.error = null
    })
      .addCase(fetchRecommendations.fulfilled, (s, { payload }) => {
        s.recommendations = { items: payload, status: 'succeeded', error: null, limit: s.recommendations.limit }
      })
      .addCase(fetchRecommendations.rejected, (s, { payload, meta }) => {
        if (meta.aborted) return
        s.recommendations.status = 'failed'
        s.recommendations.error = payload ?? 'Failed to load recommendations'
      })
      .addCase(fetchHistory.pending, (s) => {
        s.history.status = 'loading'
        s.history.error = null
      })
      .addCase(fetchHistory.fulfilled, (s, { payload }) => {
        s.history = { ...payload, status: 'succeeded', error: null }
      })
      .addCase(fetchHistory.rejected, (s, { payload, meta }) => {
        if (meta.aborted) return
        s.history.status = 'failed'
        s.history.error = payload ?? 'Failed to load history'
      })
      .addCase(recordInteraction.fulfilled, (s, { meta }) => {
        const { courseId, type } = meta.arg
        s.recorded[courseId] = [...(s.recorded[courseId] ?? []), type]
        if (type !== 'VIEW') {
          // The model input changed: the next visit to these pages reloads them.
          s.recommendations.status = 'idle'
          s.history.status = 'idle'
        }
      })
  },
})

export default learningSlice.reducer
