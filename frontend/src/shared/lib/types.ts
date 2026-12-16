/** DTOs returned by the Spring Boot API (see src/main/kotlin/kz/diploma/edurec). */

export type Role = 'STUDENT' | 'MANAGER' | 'ADMIN'
export const ALL_ROLES: readonly Role[] = ['STUDENT', 'MANAGER', 'ADMIN']

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

export interface Page<T> {
  items: T[]
  page: number
  size: number
  total: number
}

export interface User {
  id: string
  email: string
  fullName: string
  faculty: string | null
  group: string | null
  yearOfStudy: number | null
  roles: Role[]
  createdAt: string
}

export interface ProfileInput {
  fullName: string
  faculty?: string | null
  group?: string | null
  yearOfStudy?: number | null
}

export interface RegisterInput extends ProfileInput {
  email: string
  password: string
}

export interface Credentials {
  email: string
  password: string
}

export interface TokenResponse {
  token: string
  expiresIn: number
}

export interface Course {
  id: string
  code: string
  name: string
  description: string
  category: string
  credits: number
  difficulty: number
  teachingLanguage: string
  instructor: string
  tags: string[]
  enrollCount: number
  ratingCount: number
  avgRating: number | null
}

export type CourseInput = Omit<Course, 'id' | 'enrollCount' | 'ratingCount' | 'avgRating'>

export interface CourseQuery {
  q?: string
  category?: string
  difficulty?: number
  page: number
  size: number
}

export interface Recommendation {
  course: Course
  score: number
  reason: string
}

export type InteractionType = 'VIEW' | 'ENROLL' | 'RATE' | 'GRADE' | 'COMPLETE'

export interface InteractionInput {
  courseId: string
  type: InteractionType
  value?: number
}

export interface Interaction {
  id: string
  courseId: string
  courseName: string | null
  type: InteractionType
  value: number | null
  occurredAt: string
}

export interface StudentSummary {
  id: string
  email: string
  fullName: string
  faculty: string | null
  group: string | null
  yearOfStudy: number | null
  roles: Role[]
  interactionCount: number
  enrollCount: number
  completeCount: number
  avgGrade: number | null
  avgRating: number | null
  lastActivity: string | null
}

export interface RebuildResult {
  students: number
  courses: number
  pairs: number
  millis: number
}
