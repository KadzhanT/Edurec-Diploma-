import { Navigate, type RouteObject } from 'react-router-dom'
import { PublicOnly, RequireAuth, RequireRole } from './guards'
import AppLayout from './layouts/AppLayout'
import SectionLayout from './layouts/SectionLayout'
import { ForbiddenPage, NotFoundPage, RouteError } from './pages/StatusPages'
import LoginPage from '../features/auth/pages/LoginPage'
import RegisterPage from '../features/auth/pages/RegisterPage'
import ProfilePage from '../features/auth/pages/ProfilePage'
import CatalogPage from '../features/catalog/pages/CatalogPage'
import CourseDetailsPage from '../features/catalog/pages/CourseDetailsPage'
import RecommendationsPage from '../features/recommendations/pages/RecommendationsPage'
import HistoryPage from '../features/recommendations/pages/HistoryPage'
import SettingsPage from '../features/settings/pages/SettingsPage'
import DashboardPage from '../features/dashboard/pages/DashboardPage'
import CoursesAdminPage from '../features/management/pages/CoursesAdminPage'
import CourseFormPage from '../features/management/pages/CourseFormPage'
import UsersRolesPage from '../features/management/pages/UsersRolesPage'
import ModelPage from '../features/management/pages/ModelPage'
import StudentsNaivePage from '../features/management/students/StudentsNaivePage'

const MANAGE_TABS = [
  { to: 'dashboard', label: 'Dashboard' },
  { to: 'courses', label: 'Courses' },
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
