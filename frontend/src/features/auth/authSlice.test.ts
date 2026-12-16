import { setupStore } from '../../app/store'
import { mockFetch, user } from '../../test/utils'
import { fetchMe, login, logout } from './authSlice'

describe('auth slice', () => {
  it('stores the token and the user after a successful login', async () => {
    const fetch = mockFetch((_m, url) =>
      url.includes('/login') ? { body: { token: 'jwt', expiresIn: 3600 } } : { body: user(['MANAGER']) },
    )
    const store = setupStore()
    const pending = store.dispatch(login({ email: 'm@demo.kz', password: 'x' }))
    expect(store.getState().auth.submitStatus).toBe('loading')
    await pending

    const { auth } = store.getState()
    expect(auth.submitStatus).toBe('succeeded')
    expect(auth.token).toBe('jwt')
    expect(auth.user?.roles).toEqual(['MANAGER'])
    // the profile request carries the fresh token although it is not in the store yet
    expect((fetch.mock.calls[1][1]!.headers as Record<string, string>).Authorization).toBe('Bearer jwt')
  })

  it('shows the server message when the credentials are wrong', async () => {
    mockFetch(() => ({ status: 401, body: { detail: 'Invalid email or password' } }))
    const store = setupStore()
    await store.dispatch(login({ email: 'x', password: 'y' }))
    expect(store.getState().auth).toMatchObject({ submitStatus: 'failed', error: 'Invalid email or password', token: null })
  })

  it('drops an expired stored token', async () => {
    mockFetch(() => ({ status: 401, body: {} }))
    const store = setupStore({ auth: { token: 'old', user: null, status: 'idle', submitStatus: 'idle', error: null } })
    await store.dispatch(fetchMe())
    expect(store.getState().auth.token).toBeNull()
  })

  it('resets user data on logout but keeps device settings', () => {
    const store = setupStore({ auth: { token: 't', user: user(['STUDENT']), status: 'succeeded', submitStatus: 'idle', error: null } })
    store.dispatch({ type: 'settings/setTheme', payload: 'dark' })
    store.dispatch({ type: 'notifications/notify', payload: { id: '1', text: 'hi', level: 'info', at: 0, read: false } })
    store.dispatch(logout())
    const s = store.getState()
    expect(s.auth.user).toBeNull()
    expect(s.notifications.items).toHaveLength(0)
    expect(s.settings.theme).toBe('dark')
  })
})
