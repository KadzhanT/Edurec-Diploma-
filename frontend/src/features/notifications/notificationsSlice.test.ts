import { setupStore } from '../../app/store'
import { mockFetch } from '../../test/utils'
import { recordInteraction } from '../recommendations'
import { rebuildModel } from '../management'

describe('notifications (cross-feature communication)', () => {
  it('turns an enrollment from another feature into a notification', async () => {
    mockFetch(() => ({ status: 201, body: { id: 'i', courseId: 'c', courseName: 'ML', type: 'ENROLL', value: null, occurredAt: '' } }))
    const store = setupStore()
    await store.dispatch(recordInteraction({ courseId: 'c', type: 'ENROLL' }))
    const [n] = store.getState().notifications.items
    expect(n).toMatchObject({ level: 'success', read: false })
    expect(store.getState().learning.recommendations.status).toBe('idle') // recommendations invalidated
  })

  it('does not notify about passive views', async () => {
    mockFetch(() => ({ status: 201, body: {} }))
    const store = setupStore()
    await store.dispatch(recordInteraction({ courseId: 'c', type: 'VIEW' }))
    expect(store.getState().notifications.items).toHaveLength(0)
  })

  it('reports a failed admin action as an error', async () => {
    mockFetch(() => ({ status: 403, body: { detail: 'Forbidden' } }))
    const store = setupStore()
    await store.dispatch(rebuildModel())
    expect(store.getState().notifications.items[0]).toMatchObject({ level: 'error', text: 'Forbidden' })
  })
})
