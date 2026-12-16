import { can, hasAnyRole, PERMISSIONS } from './roles'

describe('role and permission matrix', () => {
  it('gives students only the learning features', () => {
    expect(can(['STUDENT'], 'catalog:view')).toBe(true)
    expect(can(['STUDENT'], 'recommendations:view')).toBe(true)
    expect(can(['STUDENT'], 'courses:manage')).toBe(false)
    expect(can(['STUDENT'], 'students:view')).toBe(false)
    expect(can(['STUDENT'], 'users:manage')).toBe(false)
  })

  it('lets managers manage courses and view students, but not users or the model', () => {
    expect(can(['MANAGER'], 'courses:manage')).toBe(true)
    expect(can(['MANAGER'], 'students:view')).toBe(true)
    expect(can(['MANAGER'], 'users:manage')).toBe(false)
    expect(can(['MANAGER'], 'model:rebuild')).toBe(false)
  })

  it('gives admins every permission', () => {
    for (const p of Object.keys(PERMISSIONS) as (keyof typeof PERMISSIONS)[]) expect(can(['ADMIN'], p)).toBe(true)
  })

  it('denies everything to a guest', () => {
    expect(can(undefined, 'catalog:view')).toBe(false)
    expect(hasAnyRole([], ['STUDENT'])).toBe(false)
  })

  it('combines roles of a user with several roles', () => {
    expect(can(['STUDENT', 'MANAGER'], 'courses:manage')).toBe(true)
  })
})
