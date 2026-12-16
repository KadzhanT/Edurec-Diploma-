export const fmtNumber = (v: number | null | undefined, digits = 1) => (v === null || v === undefined ? '—' : v.toFixed(digits))

export const fmtDate = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString() : '—')

export const fmtDateTime = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString() : '—')

export const difficultyLabel = (d: number) => ['', 'Intro', 'Easy', 'Medium', 'Hard', 'Expert'][d] ?? String(d)
