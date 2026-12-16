import type { RootState } from '../../app/store'
import { can, type Permission } from '../../shared/lib/roles'

export const selectAuth = (s: RootState) => s.auth
export const selectUser = (s: RootState) => s.auth.user
export const selectRoles = (s: RootState) => s.auth.user?.roles
export const selectIsAuthenticated = (s: RootState) => !!s.auth.token
export const selectCan = (permission: Permission) => (s: RootState) => can(s.auth.user?.roles, permission)
