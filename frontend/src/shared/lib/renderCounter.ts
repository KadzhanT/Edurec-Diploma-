/** Dev-only counter of component renders, shown in the UI to compare the naive and optimized tables. */
export function createRenderCounter() {
  let count = 0
  return {
    inc: () => {
      count++
    },
    get: () => count,
    reset: () => {
      count = 0
    },
  }
}

export type RenderCounter = ReturnType<typeof createRenderCounter>
