/* eslint-disable react/only-export-components -- route config module, not a component module */
import { lazy } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { PublicOnly, RequireAuth, RequireRole } from './guards'
import AppLayout from './layouts/AppLayout'
import SectionLayout from './layouts/SectionLayout'
import { ForbiddenPage, NotFoundPage, RouteError } from './pages/StatusPages'
// Route-level code splitting: every page is its own chunk, loaded on first navigation.
// The guards and layouts stay in the main bundle so the shell renders immediately.
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'))
const RegisterPage = lazy(() => import('../features/auth/pages/RegisterPage'))
const ProfilePage = lazy(() => import('../features/auth/pages/ProfilePage'))
const CatalogPage = lazy(() => import('../features/catalog/pages/CatalogPage'))
const CourseDetailsPage = lazy(() => import('../features/catalog/pages/CourseDetailsPage'))
const RecommendationsPage = lazy(() => import('../features/recommendations/pages/RecommendationsPage'))
const HistoryPage = lazy(() => import('../features/recommendations/pages/HistoryPage'))
const SettingsPage = lazy(() => import('../features/settings/pages/SettingsPage'))
const DashboardPage = lazy(() => import('../features/dashboard/pages/DashboardPage'))
const CoursesAdminPage = lazy(() => import('../features/management/pages/CoursesAdminPage'))
const CourseFormPage = lazy(() => import('../features/management/pages/CourseFormPage'))
const UsersRolesPage = lazy(() => import('../features/management/pages/UsersRolesPage'))
const ModelPage = lazy(() => import('../features/management/pages/ModelPage'))
const StudentsTablePage = lazy(() => import('../features/management/students/StudentsTablePage'))
const StudentsNaivePage = lazy(() => import('../features/management/students/StudentsNaivePage'))

const MANAGE_TABS = [
  { to: 'dashboard', label: 'Dashboard' },
  { to: 'courses', label: 'Courses' },
  { to: 'students', label: 'Students', end: true },
  { to: 'students/naive', label: 'Students (baseline)' },
]

const ADMIN_TABS = [
  { to: 'users', label: 'Users & roles' },
  { to: 'model', label: 'Recommendation model' },
]

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            path: '/',
            element: <AppLayout />,
            children: [
              { index: true, element: <Navigate to="/recommendations" replace /> },
              { path: 'recommendations', element: <RecommendationsPage /> },
              { path: 'history', element: <HistoryPage /> },
              { path: 'profile', element: <ProfilePage /> },
              { path: 'settings', element: <SettingsPage /> },
              { path: 'courses', element: <CatalogPage /> },
              { path: 'courses/:courseId', element: <CourseDetailsPage /> },
              {
                path: 'manage',
                element: <RequireRole roles={['MANAGER', 'ADMIN']} />,
                children: [
                  {
                    element: <SectionLayout title="Management" subtitle="Courses and student analytics" tabs={MANAGE_TABS} />,
                    children: [
                      { index: true, element: <Navigate to="dashboard" replace /> },
                      { path: 'dashboard', element: <DashboardPage /> },
                      { path: 'courses', element: <CoursesAdminPage /> },
                      { path: 'courses/new', element: <CourseFormPage /> },
                      { path: 'courses/:courseId/edit', element: <CourseFormPage /> },
                      { path: 'students', element: <StudentsTablePage /> },
                      { path: 'students/naive', element: <StudentsNaivePage /> },
                    ],
                  },
                ],
              },
              {
                path: 'admin',
                element: <RequireRole roles={['ADMIN']} />,
                children: [
                  {
                    element: <SectionLayout title="Administration" subtitle="Users, roles and the recommendation model" tabs={ADMIN_TABS} />,
                    children: [
                      { index: true, element: <Navigate to="users" replace /> },
                      { path: 'users', element: <UsersRolesPage /> },
                      { path: 'model', element: <ModelPage /> },
                    ],
                  },
                ],
              },
              { path: '403', element: <ForbiddenPage /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
