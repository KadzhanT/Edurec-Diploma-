import { vi } from 'vitest'
import type { RootState } from '../app/store'
import type { Role, User } from '../shared/lib/types'

/** Replaces global fetch: `routes` maps "METHOD /path" prefixes to JSON bodies or functions. */
export function mockFetch(handler: (method: string, url: string, body: unknown) => { status?: number; body?: unknown } | Promise<{ status?: number; body?: unknown }>) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    const res = await handler(method, url, init?.body ? JSON.parse(String(init.body)) : undefined)
    const status = res.status ?? 200
    return new Response(status === 204 ? null : JSON.stringify(res.body ?? {}), { status, headers: { 'Content-Type': 'application/json' } })
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

export const user = (roles: Role[], extra: Partial<User> = {}): User => ({
  id: 'u1', email: 'u@test.kz', fullName: 'Test User', faculty: null, group: null, yearOfStudy: null, roles, createdAt: '2026-01-01T00:00:00Z', ...extra,
})

/** Preloaded auth state of a signed-in user. */
export const signedIn = (roles: Role[]): Partial<RootState> => ({
  auth: { token: 't', user: user(roles), status: 'succeeded', submitStatus: 'idle', error: null },
})
