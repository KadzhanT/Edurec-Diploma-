import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Spinner } from '../../shared/ui'
import s from './layout.module.css'

interface Props {
  title: string
  subtitle: string
  tabs: { to: string; label: string; end?: boolean }[]
}

/** Nested layout with tabs (used by /manage and /admin). */
export default function SectionLayout({ title, subtitle, tabs }: Props) {
  return (
    <div>
      <h1>{title}</h1>
      <p className="sub">{subtitle}</p>
      <nav className={s.tabs} aria-label={`${title} sections`}>
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? s.active : undefined)}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Suspense fallback={<Spinner />}>
        <Outlet />
      </Suspense>
    </div>
  )
}
