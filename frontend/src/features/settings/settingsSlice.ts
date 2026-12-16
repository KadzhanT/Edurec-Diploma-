import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export const SETTINGS_KEY = 'edurec.settings'

export type Theme = 'light' | 'dark'

export interface SettingsState {
  theme: Theme
  /** Courses per page in the catalog. */
  pageSize: number
  /** Number of personal recommendations to request. */
  recommendationsLimit: number
}

const defaults: SettingsState = { theme: 'light', pageSize: 12, recommendationsLimit: 12 }

export const initialSettingsState = (): SettingsState => {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults
  } catch {
    return defaults
  }
}

const settingsSlice = createSlice({
  name: 'settings',
  initialState: initialSettingsState,
  reducers: {
    setTheme: (s, a: PayloadAction<Theme>) => {
      s.theme = a.payload
    },
    setPageSize: (s, a: PayloadAction<number>) => {
      s.pageSize = a.payload
    },
    setRecommendationsLimit: (s, a: PayloadAction<number>) => {
      s.recommendationsLimit = a.payload
    },
    resetSettings: () => defaults,
  },
})

export const { setTheme, setPageSize, setRecommendationsLimit, resetSettings } = settingsSlice.actions
export default settingsSlice.reducer
