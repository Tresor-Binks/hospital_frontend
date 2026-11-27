import type { AppNotification } from '@/core/types'
import { simulateLatency } from '@/core/api/client'
import { MOCK_NOTIFICATIONS } from './mocks'

// Service simulé. Plus tard : GET /api/notifications/
export const notificationService = {
  list: (): Promise<AppNotification[]> => simulateLatency(MOCK_NOTIFICATIONS, 200),
}
