import { act, renderHook } from '@testing-library/react'
import { useDebounce } from './useDebounce'

describe('useDebounce', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('emits only the last value after the delay', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), { initialProps: { v: 'a' } })
    rerender({ v: 'ab' })
    act(() => vi.advanceTimersByTime(200))
    rerender({ v: 'abc' })
    act(() => vi.advanceTimersByTime(399))
    expect(result.current).toBe('a') // still waiting: every keystroke restarts the timer
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe('abc')
  })
})
