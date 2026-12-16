import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Filter state that lives in the URL query string, so it survives reloads, can be shared as a link
 * and is restored by the browser Back button.
 */
export function useQueryParams<K extends string>(defaults: Record<K, string>) {
  const [params, setParams] = useSearchParams()

  const values = useMemo(() => {
    const out = { ...defaults }
    for (const key of Object.keys(defaults) as K[]) out[key] = params.get(key) ?? defaults[key]
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps -- defaults are constant per call site
  }, [params])

  const update = useCallback(
    (patch: Partial<Record<K, string>>, { replace = true } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch) as [K, string | undefined][]) {
            if (v === undefined || v === '' || v === defaults[k]) next.delete(k)
            else next.set(k, v)
          }
          return next
        },
        { replace },
      )
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setParams],
  )

  return [values, update] as const
}
