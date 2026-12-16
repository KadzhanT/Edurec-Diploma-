import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { coursesApi, manageApi, isAbortError, toErrorMessage } from '../../shared/api'
import type { AsyncStatus, Course, CourseInput, RebuildResult, Role, StudentSummary, User } from '../../shared/lib/types'

export interface ManagementState {
  students: { items: StudentSummary[]; status: AsyncStatus; error: string | null; loadedAt: number | null }
  courses: { items: Course[]; status: AsyncStatus; error: string | null }
  saveStatus: AsyncStatus
  saveError: string | null
  rebuild: { result: RebuildResult | null; status: AsyncStatus; error: string | null }
}

const initialState: ManagementState = {
  students: { items: [], status: 'idle', error: null, loadedAt: null },
  courses: { items: [], status: 'idle', error: null },
  saveStatus: 'idle',
  saveError: null,
  rebuild: { result: null, status: 'idle', error: null },
}

type Cfg = { rejectValue: string; state: { management: ManagementState } }

/** All users with aggregates (thousands of rows). Loaded once and kept; `force` reloads. */
export const fetchStudents = createAsyncThunk<StudentSummary[], { force?: boolean } | void, Cfg>(
  'management/fetchStudents',
  async (_, { signal, rejectWithValue }) => {
    try {
      return await manageApi.students({ signal })
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
  {
    condition: (arg, { getState }) => {
      const { status } = getState().management.students
      return status !== 'loading' && (status !== 'succeeded' || !!arg?.force)
    },
  },
)

/** The whole catalog for the management screens (the API caps a page at 100, the catalog is smaller). */
export const fetchAllCourses = createAsyncThunk<Course[], void, Cfg>('management/fetchAllCourses', async (_, { signal, rejectWithValue }) => {
  try {
    return (await coursesApi.search({ page: 0, size: 100 }, { signal })).items
  } catch (e) {
    if (isAbortError(e)) throw e
    return rejectWithValue(toErrorMessage(e))
  }
})

export const createCourse = createAsyncThunk<Course, CourseInput, Cfg>('management/createCourse', async (input, { rejectWithValue }) => {
  try {
    return await coursesApi.create(input)
  } catch (e) {
    if (isAbortError(e)) throw e
    return rejectWithValue(toErrorMessage(e))
  }
})

export const updateCourse = createAsyncThunk<Course, { id: string; input: CourseInput }, Cfg>(
  'management/updateCourse',
  async ({ id, input }, { rejectWithValue }) => {
    try {
      return await coursesApi.update(id, input)
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
)

export const deleteCourse = createAsyncThunk<string, Course, Cfg>('management/deleteCourse', async (course, { rejectWithValue }) => {
  try {
    await coursesApi.remove(course.id)
    return course.id
  } catch (e) {
    if (isAbortError(e)) throw e
    return rejectWithValue(toErrorMessage(e))
  }
})

export const updateRoles = createAsyncThunk<User, { id: string; roles: Role[] }, Cfg>(
  'management/updateRoles',
  async ({ id, roles }, { rejectWithValue }) => {
    try {
      return await manageApi.updateRoles(id, roles)
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
)

export const rebuildModel = createAsyncThunk<RebuildResult, void, Cfg>('management/rebuildModel', async (_, { rejectWithValue }) => {
  try {
    return await manageApi.rebuildModel()
  } catch (e) {
    if (isAbortError(e)) throw e
    return rejectWithValue(toErrorMessage(e))
  }
})

const managementSlice = createSlice({
  name: 'management',
  initialState,
  reducers: {
    resetSaveStatus: (s) => {
      s.saveStatus = 'idle'
      s.saveError = null
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchStudents.pending, (s) => {
      s.students.status = 'loading'
      s.students.error = null
    })
      .addCase(fetchStudents.fulfilled, (s, { payload }) => {
        s.students = { items: payload, status: 'succeeded', error: null, loadedAt: Date.now() }
      })
      .addCase(fetchStudents.rejected, (s, { payload, meta }) => {
        s.students.status = meta.aborted ? 'idle' : 'failed'
        s.students.error = meta.aborted ? null : (payload ?? 'Failed to load students')
      })
      .addCase(fetchAllCourses.pending, (s) => {
        s.courses.status = 'loading'
        s.courses.error = null
      })
      .addCase(fetchAllCourses.fulfilled, (s, { payload }) => {
        s.courses = { items: payload, status: 'succeeded', error: null }
      })
      .addCase(fetchAllCourses.rejected, (s, { payload, meta }) => {
        s.courses.status = meta.aborted ? 'idle' : 'failed'
        s.courses.error = meta.aborted ? null : (payload ?? 'Failed to load courses')
      })
      .addCase(createCourse.fulfilled, (s, { payload }) => {
        s.saveStatus = 'succeeded'
        s.courses.items.push(payload)
      })
      .addCase(updateCourse.fulfilled, (s, { payload }) => {
        s.saveStatus = 'succeeded'
        s.courses.items = s.courses.items.map((c) => (c.id === payload.id ? payload : c))
      })
      .addCase(deleteCourse.fulfilled, (s, { payload }) => {
        s.courses.items = s.courses.items.filter((c) => c.id !== payload)
      })
      .addCase(updateRoles.fulfilled, (s, { payload }) => {
        const row = s.students.items.find((u) => u.id === payload.id)
        if (row) row.roles = payload.roles
      })
      .addCase(rebuildModel.pending, (s) => {
        s.rebuild.status = 'loading'
        s.rebuild.error = null
      })
      .addCase(rebuildModel.fulfilled, (s, { payload }) => {
        s.rebuild = { result: payload, status: 'succeeded', error: null }
      })
      .addCase(rebuildModel.rejected, (s, { payload }) => {
        s.rebuild.status = 'failed'
        s.rebuild.error = payload ?? 'Rebuild failed'
      })

    for (const t of [createCourse, updateCourse]) {
      b.addCase(t.pending, (s) => {
        s.saveStatus = 'loading'
        s.saveError = null
      })
        .addCase(t.rejected, (s, { payload }) => {
          s.saveStatus = 'failed'
          s.saveError = payload ?? 'Save failed'
        })
    }
  },
})

export const { resetSaveStatus } = managementSlice.actions
export default managementSlice.reducer
