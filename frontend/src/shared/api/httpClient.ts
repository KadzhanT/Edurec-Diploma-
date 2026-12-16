/**
 * Thin fetch wrapper: JSON in/out, bearer token, uniform errors.
 * The token source and the 401 handler are injected by the app (see app/store.ts),
 * so this module does not depend on Redux or on any feature.
 */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

interface HttpConfig {
  getToken: () => string | null
  onUnauthorized: () => void
}

let config: HttpConfig = { getToken: () => null, onUnauthorized: () => {} }

export function configureHttp(next: HttpConfig) {
  config = next
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined | null>
  signal?: AbortSignal
  /** Overrides the injected token (used right after login, before the token is in the store). */
  token?: string
}

export async function http<T>(path: string, { method = 'GET', body, query, signal, token: explicitToken }: RequestOptions = {}): Promise<T> {
  const url = query ? `${path}?${toSearch(query)}` : path
  const headers: Record<string, string> = {}
  const token = explicitToken ?? config.getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal })
  } catch (e) {
    if (isAbortError(e)) throw e
    throw new ApiError(0, 'Server is not reachable')
  }

  if (res.status === 401 && token) config.onUnauthorized() // expired or invalid token
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res))
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

function toSearch(query: NonNullable<RequestOptions['query']>) {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  return params.toString()
}

async function errorMessage(res: Response) {
  try {
    const data = await res.json() // Spring ProblemDetail: { title, detail, status }
    return data.detail || data.title || res.statusText
  } catch {
    if (res.status === 403) return 'You do not have permission for this action'
    return res.statusText || `HTTP ${res.status}`
  }
}

export const isAbortError = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

/** Message for UI from anything a thunk may throw. */
export function toErrorMessage(e: unknown) {
  if (e instanceof Error) return e.message
  return 'Unexpected error'
}
