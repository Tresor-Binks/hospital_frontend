import type { PaymentMethod } from '@/core/types'

export const PAYMENT_METHODS: Record<PaymentMethod, string> = { cash: 'Espèces', mobileMoney: 'Mobile money', card: 'Carte bancaire', insurance: 'Assurance' }
