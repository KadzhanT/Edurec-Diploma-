import type { Role } from './types'

/**
 * Role and permission specification. The same rules are enforced on the backend (SecurityConfig.kt);
 * the frontend uses them to guard routes and to hide controls the user cannot use.
 */
export type Permission =
  | 'catalog:view'
  | 'recommendations:view'
  | 'profile:edit'
  | 'dashboard:view'
  | 'courses:manage'
  | 'students:view'
  | 'users:manage'
  | 'model:rebuild'

export const PERMISSIONS: Record<Permission, readonly Role[]> = {
  'catalog:view': ['STUDENT', 'MANAGER', 'ADMIN'],
  'recommendations:view': ['STUDENT', 'MANAGER', 'ADMIN'],
  'profile:edit': ['STUDENT', 'MANAGER', 'ADMIN'],
  'dashboard:view': ['MANAGER', 'ADMIN'],
  'courses:manage': ['MANAGER', 'ADMIN'],
  'students:view': ['MANAGER', 'ADMIN'],
  'users:manage': ['ADMIN'],
  'model:rebuild': ['ADMIN'],
}

export function hasAnyRole(userRoles: readonly Role[] | undefined, allowed: readonly Role[]) {
  return !!userRoles?.some((r) => allowed.includes(r))
}

export function can(userRoles: readonly Role[] | undefined, permission: Permission) {
  return hasAnyRole(userRoles, PERMISSIONS[permission])
}
