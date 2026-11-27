import type { Prescription, Product, StockMovement } from '@/core/types'
import { daysFromNow } from '@/lib/format'

const exp = (days: number) => daysFromNow(days).slice(0, 10)

export const MOCK_PRODUCTS: Product[] = [
  { id: 'm1', code: 'MED-001', name: 'Paracétamol 500 mg', category: 'Antalgique', unit: 'boîte', stockQuantity: 240, minimumThreshold: 60, unitPrice: 1200, expiryDate: exp(420) },
  { id: 'm2', code: 'MED-002', name: 'Amoxicilline 500 mg', category: 'Antibiotique', unit: 'boîte', stockQuantity: 18, minimumThreshold: 40, unitPrice: 3500, expiryDate: exp(260) },
  { id: 'm3', code: 'MED-003', name: 'Artéméther-Luméfantrine', category: 'Antipaludique', unit: 'boîte', stockQuantity: 95, minimumThreshold: 50, unitPrice: 2800, expiryDate: exp(45) },
  { id: 'm4', code: 'MED-004', name: 'Métformine 850 mg', category: 'Antidiabétique', unit: 'boîte', stockQuantity: 64, minimumThreshold: 30, unitPrice: 2200, expiryDate: exp(300) },
  { id: 'm5', code: 'MED-005', name: 'Amlodipine 5 mg', category: 'Cardiologie', unit: 'boîte', stockQuantity: 12, minimumThreshold: 25, unitPrice: 2600, expiryDate: exp(180) },
  { id: 'm6', code: 'CON-001', name: 'Compresses stériles', category: 'Consommable', unit: 'paquet', stockQuantity: 320, minimumThreshold: 100, unitPrice: 800, expiryDate: exp(700) },
  { id: 'm7', code: 'CON-002', name: 'Seringues 5 ml', category: 'Consommable', unit: 'boîte', stockQuantity: 45, minimumThreshold: 50, unitPrice: 4500, expiryDate: exp(500) },
  { id: 'm8', code: 'MED-006', name: 'Sérum physiologique 500 ml', category: 'Perfusion', unit: 'poche', stockQuantity: 130, minimumThreshold: 60, unitPrice: 1500, expiryDate: exp(30) },
]

export const MOCK_STOCK_MOVEMENTS: StockMovement[] = [
  { id: 'sm1', productId: 'm1', productName: 'Paracétamol 500 mg', type: 'in', quantity: 100, date: daysFromNow(-1, 9), reason: 'Réception fournisseur', operatorName: 'Christelle Bouanga' },
  { id: 'sm2', productId: 'm2', productName: 'Amoxicilline 500 mg', type: 'out', quantity: 12, date: daysFromNow(-1, 11), reason: 'Dispensation', operatorName: 'Christelle Bouanga' },
  { id: 'sm3', productId: 'm5', productName: 'Amlodipine 5 mg', type: 'out', quantity: 25, date: daysFromNow(-2, 14), reason: 'Dispensation', operatorName: 'Christelle Bouanga' },
  { id: 'sm4', productId: 'm7', productName: 'Seringues 5 ml', type: 'adjustment', quantity: -3, date: daysFromNow(-3, 16), reason: 'Inventaire : casse', operatorName: 'Christelle Bouanga' },
  { id: 'sm5', productId: 'm3', productName: 'Artéméther-Luméfantrine', type: 'in', quantity: 60, date: daysFromNow(-4, 10), reason: 'Réception fournisseur', operatorName: 'Christelle Bouanga' },
]

const rx = (productId: string, quantity: number, posology: string) => {
  const p = MOCK_PRODUCTS.find((x) => x.id === productId)!
  return { productId, productName: p.name, quantity, unitPrice: p.unitPrice, posology }
}

export const MOCK_PRESCRIPTIONS: Prescription[] = [
  { id: 'pr1', number: 'ORD-2026-0001', consultationId: 'c2', patientId: 'p5', patientName: 'KAYA Désiré', doctorName: 'Dr Patrick Loemba', issuedAt: daysFromNow(-1, 10, 30), invoiceId: 'f1', status: 'pending',
    lines: [rx('m1', 2, '1 comprimé 3 fois par jour pendant 5 jours'), rx('m2', 1, '1 gélule matin et soir pendant 7 jours')] },
  { id: 'pr2', number: 'ORD-2026-0002', consultationId: 'c3', patientId: 'p7', patientName: 'TATI Gaspard', doctorName: 'Dr Éric Ganga', issuedAt: daysFromNow(-1, 15, 30), invoiceId: 'f2', status: 'pending',
    lines: [rx('m5', 2, '1 comprimé par jour le matin')] },
  { id: 'pr3', number: 'ORD-2026-0003', consultationId: 'c6', patientId: 'p4', patientName: 'MBEMBA Florence', doctorName: 'Dr Éric Ganga', issuedAt: daysFromNow(-3, 15, 0), invoiceId: 'f4', status: 'dispensed',
    dispensedAt: daysFromNow(-3, 16, 0), dispensedBy: 'Christelle Bouanga', lines: [rx('m4', 3, '1 comprimé matin et soir')] },
]
