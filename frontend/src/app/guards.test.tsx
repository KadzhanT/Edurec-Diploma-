import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { routes } from './routes'
import { setupStore, type RootState } from './store'
import { mockFetch, signedIn } from '../test/utils'
import type { Role } from '../shared/lib/types'

function renderAt(path: string, state: Partial<RootState> = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <Provider store={setupStore(state)}>
      <RouterProvider router={router} />
    </Provider>,
  )
  return router
}

const as = (role: Role) => signedIn([role])

describe('protected routes and role-based access', () => {
  beforeEach(() => {
    mockFetch(() => new Promise(() => {})) // pages may start requests; keep them pending
  })

  it('sends a guest to /login and remembers the requested page', async () => {
    const router = renderAt('/manage/students')
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.state).toEqual({ from: '/manage/students' })
  })

  it.each([
    ['STUDENT', '/manage/dashboard'],
    ['STUDENT', '/manage/students'],
    ['STUDENT', '/admin/users'],
    ['MANAGER', '/admin/users'],
    ['MANAGER', '/admin/model'],
  ] as const)('shows 403 to %s on %s', async (role, path) => {
    const router = renderAt(path, as(role))
    expect(await screen.findByText('403')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/403')
  })

  it.each([
    ['MANAGER', '/manage/students', 'Management'],
    ['ADMIN', '/manage/dashboard', 'Management'],
    ['ADMIN', '/admin/users', 'Administration'],
  ] as const)('lets %s open %s', async (role, path, heading) => {
    const router = renderAt(path, as(role))
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(path)
  })

  it('shows navigation only for the sections the role can open', async () => {
    renderAt('/settings', as('MANAGER'))
    expect(await screen.findByRole('link', { name: 'Manage' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('keeps a signed-in user away from /login', async () => {
    const router = renderAt('/login', as('STUDENT'))
    await screen.findByRole('link', { name: 'Catalog' })
    expect(router.state.location.pathname).toBe('/recommendations')
  })

  it('renders 404 for unknown URLs', async () => {
    renderAt('/does-not-exist')
    expect(await screen.findByText('404')).toBeInTheDocument()
  })
})
