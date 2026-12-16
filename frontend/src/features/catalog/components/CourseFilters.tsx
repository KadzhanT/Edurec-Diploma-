import { CATEGORIES } from '../../../shared/lib/constants'
import { difficultyLabel } from '../../../shared/lib/format'
import { Button } from '../../../shared/ui'
import s from './catalog.module.css'

export interface FilterValues {
  search: string
  category: string
  difficulty: string
}

interface Props {
  values: FilterValues
  onChange: (patch: Partial<FilterValues>) => void
  onReset: () => void
}

/** Presenter: renders the controls, owns no state. */
export function CourseFilters({ values, onChange, onReset }: Props) {
  return (
    <div className={s.filters}>
      <input
        className={s.search}
        type="search"
        aria-label="Search courses"
        placeholder="Search name, description, tags…"
        value={values.search}
        onChange={(e) => onChange({ search: e.target.value })}
      />
      <select aria-label="Category" value={values.category} onChange={(e) => onChange({ category: e.target.value })}>
        <option value="">All categories</option>
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <select aria-label="Difficulty" value={values.difficulty} onChange={(e) => onChange({ difficulty: e.target.value })}>
        <option value="">Any difficulty</option>
        {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>{d} · {difficultyLabel(d)}</option>)}
      </select>
      <Button variant="ghost" onClick={onReset}>Reset</Button>
    </div>
  )
}
