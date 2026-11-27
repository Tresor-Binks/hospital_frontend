import type { AppNotification } from '@/core/types'
import { daysFromNow } from '@/lib/format'

export const MOCK_NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', title: 'Stock bas', message: 'Amoxicilline 500 mg sous le seuil minimal.', createdAt: daysFromNow(0, 8, 15), read: false },
  { id: 'n2', title: 'Session de caisse', message: 'Une session de caisse est ouverte depuis plus de 10 h.', createdAt: daysFromNow(0, 7, 40), read: false },
  { id: 'n3', title: 'Péremption proche', message: '3 produits expirent dans moins de 60 jours.', createdAt: daysFromNow(-1, 16, 5), read: true },
]
