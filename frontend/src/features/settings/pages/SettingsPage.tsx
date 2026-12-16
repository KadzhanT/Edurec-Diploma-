import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { Button, Card } from '../../../shared/ui'
import { resetSettings, setPageSize, setRecommendationsLimit, setTheme, type Theme } from '../settingsSlice'

export default function SettingsPage() {
  const dispatch = useAppDispatch()
  const settings = useAppSelector((s) => s.settings)

  return (
    <div style={{ maxWidth: 520 }}>
      <h1>Settings</h1>
      <p className="sub">Stored in this browser (localStorage) and kept after logout.</p>
      <Card style={{ display: 'grid', gap: '0.9rem' }}>
        <label>
          Theme
          <select value={settings.theme} onChange={(e) => dispatch(setTheme(e.target.value as Theme))}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <label>
          Courses per catalog page
          <select value={settings.pageSize} onChange={(e) => dispatch(setPageSize(Number(e.target.value)))}>
            {[6, 12, 24, 48].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label>
          Number of recommendations
          <select value={settings.recommendationsLimit} onChange={(e) => dispatch(setRecommendationsLimit(Number(e.target.value)))}>
            {[6, 12, 24].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <div><Button onClick={() => dispatch(resetSettings())}>Reset to defaults</Button></div>
      </Card>
    </div>
  )
}
