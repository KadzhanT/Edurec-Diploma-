import { combineReducers, configureStore, type UnknownAction } from '@reduxjs/toolkit'
import { configureHttp } from '../shared/api'
import { authReducer, logout, TOKEN_KEY } from '../features/auth'
import { catalogReducer } from '../features/catalog'
import { learningReducer } from '../features/recommendations'
import { managementReducer } from '../features/management'
import { notificationsReducer } from '../features/notifications'
import { settingsReducer, SETTINGS_KEY } from '../features/settings'

const appReducer = combineReducers({
  auth: authReducer,
  catalog: catalogReducer,
  learning: learningReducer,
  management: managementReducer,
  notifications: notificationsReducer,
  settings: settingsReducer,
})

export type RootState = ReturnType<typeof appReducer>

/** On logout every user-specific slice goes back to its initial state; only device settings are kept. */
const rootReducer = (state: RootState | undefined, action: UnknownAction): RootState => {
  if (state && logout.match(action)) return appReducer({ settings: state.settings } as RootState, action)
  return appReducer(state, action)
}

export function setupStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState: preloadedState as RootState | undefined })
}

export type AppStore = ReturnType<typeof setupStore>
export type AppDispatch = AppStore['dispatch']

/** Wires the store to the outside world: HTTP auth (dependency injection) and localStorage persistence. */
export function connectStore(store: AppStore) {
  configureHttp({
    getToken: () => store.getState().auth.token,
    onUnauthorized: () => store.dispatch(logout()),
  })

  let prev = store.getState()
  return store.subscribe(() => {
    const next = store.getState()
    if (next.auth.token !== prev.auth.token) {
      if (next.auth.token) localStorage.setItem(TOKEN_KEY, next.auth.token)
      else localStorage.removeItem(TOKEN_KEY)
    }
    if (next.settings !== prev.settings) localStorage.setItem(SETTINGS_KEY, JSON.stringify(next.settings))
    prev = next
  })
}
