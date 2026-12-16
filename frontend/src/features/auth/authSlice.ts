import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { authApi, isAbortError, toErrorMessage } from '../../shared/api'
import type { AsyncStatus, Credentials, ProfileInput, RegisterInput, User } from '../../shared/lib/types'

export const TOKEN_KEY = 'edurec.token'

export interface AuthState {
  token: string | null
  user: User | null
  /** Loading of the current user (/students/me). */
  status: AsyncStatus
  /** Login or registration form. */
  submitStatus: AsyncStatus
  error: string | null
}

export const initialAuthState = (): AuthState => ({
  token: typeof localStorage === 'undefined' ? null : localStorage.getItem(TOKEN_KEY),
  user: null,
  status: 'idle',
  submitStatus: 'idle',
  error: null,
})

/** Logs in and immediately loads the profile, so roles are known before the first protected route renders. */
export const login = createAsyncThunk<{ token: string; user: User }, Credentials, { rejectValue: string }>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const { token } = await authApi.login(credentials)
      const user = await authApi.me({ token })
      return { token, user }
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
)

export const register = createAsyncThunk<{ token: string; user: User }, RegisterInput, { rejectValue: string }>(
  'auth/register',
  async (input, { rejectWithValue }) => {
    try {
      const { token } = await authApi.register(input)
      const user = await authApi.me({ token })
      return { token, user }
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
)

export const fetchMe = createAsyncThunk<User, void, { rejectValue: string }>(
  'auth/fetchMe',
  async (_, { rejectWithValue, signal }) => {
    try {
      return await authApi.me({ signal })
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
  { condition: (_, { getState }) => (getState() as { auth: AuthState }).auth.status !== 'loading' },
)

export const updateProfile = createAsyncThunk<User, ProfileInput, { rejectValue: string }>(
  'auth/updateProfile',
  async (input, { rejectWithValue }) => {
    try {
      return await authApi.updateMe(input)
    } catch (e) {
      if (isAbortError(e)) throw e
      return rejectWithValue(toErrorMessage(e))
    }
  },
)

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    logout: (state) => {
      state.token = null
      state.user = null
      state.status = 'idle'
      state.submitStatus = 'idle'
      state.error = null
    },
    clearAuthError: (state) => {
      state.error = null
    },
  },
  extraReducers: (b) => {
    for (const thunk of [login, register]) {
      b.addCase(thunk.pending, (state) => {
        state.submitStatus = 'loading'
        state.error = null
      })
        .addCase(thunk.fulfilled, (state, { payload }) => {
          state.submitStatus = 'succeeded'
          state.status = 'succeeded'
          state.token = payload.token
          state.user = payload.user
        })
        .addCase(thunk.rejected, (state, { payload }) => {
          state.submitStatus = 'failed'
          state.error = payload ?? 'Request failed'
        })
    }
    b.addCase(fetchMe.pending, (state) => {
      state.status = 'loading'
    })
      .addCase(fetchMe.fulfilled, (state, { payload }) => {
        state.status = 'succeeded'
        state.user = payload
      })
      .addCase(fetchMe.rejected, (state, { payload }) => {
        state.status = 'failed'
        state.error = payload ?? 'Session expired'
        state.token = null // the stored token is no longer valid
        state.user = null
      })
      .addCase(updateProfile.fulfilled, (state, { payload }) => {
        state.user = payload
      })
  },
})

export const { logout, clearAuthError } = authSlice.actions
export default authSlice.reducer
