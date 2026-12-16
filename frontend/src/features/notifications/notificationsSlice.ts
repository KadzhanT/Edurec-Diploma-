import { createSlice, isAnyOf, nanoid, type PayloadAction } from '@reduxjs/toolkit'
import { login, updateProfile } from '../auth'
import { recordInteraction } from '../recommendations'
import { createCourse, deleteCourse, rebuildModel, updateCourse, updateRoles } from '../management'

/**
 * Cross-feature communication without coupling: other features only dispatch their own thunks;
 * this slice listens to those actions and turns them into notifications. No feature imports this one.
 */
export type Level = 'info' | 'success' | 'error'

export interface AppNotification {
  id: string
  text: string
  level: Level
  at: number
  read: boolean
}

export interface NotificationsState {
  items: AppNotification[]
  /** The newest notification shown as a toast until dismissed or timed out. */
  toastId: string | null
}

const initialState: NotificationsState = { items: [], toastId: null }
const MAX = 30

const INTERACTION_TEXT: Record<string, string> = {
  ENROLL: 'You enrolled in a course. Recommendations will be refreshed.',
  RATE: 'Thanks for rating the course!',
  COMPLETE: 'Course marked as completed.',
}

const mutationFailed = isAnyOf(
  recordInteraction.rejected, createCourse.rejected, updateCourse.rejected, deleteCourse.rejected,
  updateRoles.rejected, rebuildModel.rejected, updateProfile.rejected,
)

const slice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    notify: {
      reducer: (s, { payload }: PayloadAction<AppNotification>) => {
        s.items.unshift(payload)
        s.items.length = Math.min(s.items.length, MAX)
        s.toastId = payload.id
      },
      prepare: (text: string, level: Level = 'info') => ({ payload: { id: nanoid(), text, level, at: Date.now(), read: false } }),
    },
    markAllRead: (s) => {
      s.items.forEach((n) => (n.read = true))
    },
    dismissToast: (s) => {
      s.toastId = null
    },
    clearNotifications: () => initialState,
  },
  extraReducers: (b) => {
    const push = (s: NotificationsState, text: string, level: Level) => slice.caseReducers.notify(s, slice.actions.notify(text, level))

    b.addCase(login.fulfilled, (s, { payload }) => push(s, `Welcome back, ${payload.user.fullName}!`, 'info'))
      .addCase(recordInteraction.fulfilled, (s, { meta }) => {
        const text = INTERACTION_TEXT[meta.arg.type]
        if (text) push(s, text, 'success')
      })
      .addCase(createCourse.fulfilled, (s, { payload }) => push(s, `Course ${payload.code} created`, 'success'))
      .addCase(updateCourse.fulfilled, (s, { payload }) => push(s, `Course ${payload.code} saved`, 'success'))
      .addCase(deleteCourse.fulfilled, (s, { meta }) => push(s, `Course ${meta.arg.code} deleted`, 'success'))
      .addCase(updateRoles.fulfilled, (s, { payload }) => push(s, `${payload.fullName}: roles set to ${payload.roles.join(', ')}`, 'success'))
      .addCase(rebuildModel.fulfilled, (s, { payload }) =>
        push(s, `Model rebuilt in ${payload.millis} ms: ${payload.courses} courses, ${payload.pairs} pairs`, 'success'),
      )
      .addCase(updateProfile.fulfilled, (s) => push(s, 'Profile saved', 'success'))
      .addMatcher(mutationFailed, (s, action) => push(s, (action.payload as string | undefined) ?? 'Action failed', 'error'))
  },
})

export const { notify, markAllRead, dismissToast, clearNotifications } = slice.actions
export default slice.reducer
