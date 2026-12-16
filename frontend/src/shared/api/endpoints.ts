/** Typed data-access layer: one function per backend endpoint. Thunks call these, components never call fetch. */
import { http } from './httpClient'
import type {
  Course, CourseInput, CourseQuery, Credentials, Interaction, InteractionInput, Page, ProfileInput,
  RebuildResult, Recommendation, RegisterInput, Role, StudentSummary, TokenResponse, User,
} from '../lib/types'

type Opts = { signal?: AbortSignal; token?: string }

export const authApi = {
  login: (body: Credentials) => http<TokenResponse>('/api/auth/login', { method: 'POST', body }),
  register: (body: RegisterInput) => http<TokenResponse>('/api/auth/register', { method: 'POST', body }),
  me: (o: Opts = {}) => http<User>('/api/students/me', o),
  updateMe: (body: ProfileInput) => http<User>('/api/students/me', { method: 'PUT', body }),
}

export const coursesApi = {
  search: (q: CourseQuery, o: Opts = {}) => http<Page<Course>>('/api/courses', { query: { ...q }, ...o }),
  get: (id: string, o: Opts = {}) => http<Course>(`/api/courses/${id}`, o),
  similar: (id: string, limit = 5, o: Opts = {}) => http<Recommendation[]>(`/api/courses/${id}/similar`, { query: { limit }, ...o }),
  create: (body: CourseInput) => http<Course>('/api/courses', { method: 'POST', body }),
  update: (id: string, body: CourseInput) => http<Course>(`/api/courses/${id}`, { method: 'PUT', body }),
  remove: (id: string) => http<void>(`/api/courses/${id}`, { method: 'DELETE' }),
}

export const learningApi = {
  recommendations: (limit = 12, o: Opts = {}) => http<Recommendation[]>('/api/students/me/recommendations', { query: { limit }, ...o }),
  history: (page: number, size: number, o: Opts = {}) =>
    http<Page<Interaction>>('/api/students/me/interactions', { query: { page, size }, ...o }),
  record: (body: InteractionInput) => http<Interaction>('/api/interactions', { method: 'POST', body }),
}

export const manageApi = {
  students: (o: Opts = {}) => http<StudentSummary[]>('/api/manage/students', o),
  updateRoles: (id: string, roles: Role[]) => http<User>(`/api/admin/users/${id}/roles`, { method: 'PUT', body: { roles } }),
  rebuildModel: () => http<RebuildResult>('/api/admin/recommendations/rebuild', { method: 'POST' }),
}
