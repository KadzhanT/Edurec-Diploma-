/** Public API of the auth feature (model only; pages are imported by the router). */
export { default as authReducer, login, register, logout, fetchMe, updateProfile, clearAuthError, TOKEN_KEY } from './authSlice'
export type { AuthState } from './authSlice'
export * from './selectors'
