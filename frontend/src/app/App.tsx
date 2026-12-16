import { useEffect } from 'react'
import { Provider } from 'react-redux'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { useAppSelector } from './hooks'
import { routes } from './routes'
import { connectStore, setupStore } from './store'

const store = setupStore()
connectStore(store)
const router = createBrowserRouter(routes)

function ThemeSync() {
  const theme = useAppSelector((s) => s.settings.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  return null
}

export default function App() {
  return (
    <Provider store={store}>
      <ThemeSync />
      <RouterProvider router={router} />
    </Provider>
  )
}
