import { beforeEach, describe, expect, it } from 'vitest'
import { resetDatabaseCache } from '@/core/api/mockDb'
import { setCurrentActor } from '@/core/auth/actor'
import { MOCK_USERS } from '@/core/auth/mockUsers'
import { admissionService } from '@/modules/reception/services/admissionService'
import { appointmentService } from '@/modules/appointments/services/appointmentService'
import { consultationService } from '@/modules/consultations/services/consultationService'
import { invoiceService } from '@/modules/billing/services/invoiceService'
import { cashierService } from '@/modules/cashier/services/cashierService'
import { pharmacyService } from '@/modules/pharmacy/services/pharmacyService'
import { stockService } from '@/modules/stocks/services/stockService'
import { ledgerService } from '@/modules/accounting/services/ledgerService'
import { auditService } from '@/modules/audit/services/auditService'
import { patientService } from '@/modules/patients/services/patientService'

const as = (id: string) => setCurrentActor(MOCK_USERS.find((u) => u.id === id)!)
const RECEPTION = 'u3', DOCTOR = 'u4', PHARMACIST = 'u7', CASHIER = 'u8', ACCOUNTANT = 'u9'

beforeEach(() => { localStorage.clear(); resetDatabaseCache(); setCurrentActor(null) })

describe('parcours patient entre les profils', () => {
  it('accueil → consultation → caisse → pharmacie → comptabilité → audit', async () => {
    // Réception : arrivée sans rendez-vous (patient p12), pas de doublon possible
    as(RECEPTION)
    await admissionService.createWalkIn({ patientId: 'p12', service: 'Médecine générale', doctorName: 'Dr Patrick Loemba', reason: 'Fièvre' })
    await expect(admissionService.createWalkIn({ patientId: 'p12', service: 'Médecine générale', doctorName: 'Dr Patrick Loemba', reason: 'Fièvre' })).rejects.toThrow(/déjà admis/)
    await expect(patientService.create({ lastName: 'Poaty', firstName: 'Chancelle', birthDate: '1993-06-09', gender: 'F', phone: '05', address: 'x' })).rejects.toThrow(/existe déjà/)

    // Médecin : ne voit que ses patients, doit finir la consultation en cours avant d'en ouvrir une autre
    as(DOCTOR)
    const queue = await appointmentService.queue()
    expect(queue.every((a) => a.doctorName === 'Dr Patrick Loemba')).toBe(true)
    const walkIn = queue.find((a) => a.patientId === 'p12')!
    await expect(consultationService.start(walkIn.id)).rejects.toThrow(/Terminez d’abord/)
    await expect(consultationService.complete({ id: 'c1', draft: { diagnosis: '' }, followUp: false })).rejects.toThrow(/diagnostic est obligatoire/)
    const first = await consultationService.complete({
      id: 'c1', followUp: false,
      draft: { diagnosis: 'Paludisme', prescriptionDraft: [{ productId: 'm3', productName: 'Artéméther-Luméfantrine', quantity: 2, unitPrice: 2800, posology: '1 prise matin et soir' }] },
    })
    expect(first.invoice.total).toBe(10000 + 2 * 2800)
    expect(first.prescription?.status).toBe('pending')
    const second = await consultationService.start(walkIn.id)
    expect(second.patientId).toBe('p12')
    expect((await consultationService.list()).every((c) => c.doctorName === 'Dr Patrick Loemba')).toBe(true)

    // Caisse : impossible d'encaisser sans session, ni plus que le reste à payer
    as(CASHIER)
    await expect(cashierService.collect({ invoiceId: first.invoice.id, amount: 1000, method: 'cash' })).rejects.toThrow(/Ouvrez votre caisse/)
    const session = await cashierService.openSession(50000)
    await expect(cashierService.openSession(1)).rejects.toThrow(/déjà ouverte/)
    await expect(cashierService.collect({ invoiceId: first.invoice.id, amount: 999999, method: 'cash' })).rejects.toThrow(/dépasse/)

    // Pharmacie : pas de délivrance avant paiement
    as(PHARMACIST)
    await expect(pharmacyService.dispense(first.prescription!.id)).rejects.toThrow(/pas encore réglée/)

    as(CASHIER)
    await cashierService.collect({ invoiceId: first.invoice.id, amount: first.invoice.total, method: 'cash' })
    expect((await cashierService.currentSession())!.expectedBalance).toBe(session.openingBalance + first.invoice.total)

    as(PHARMACIST)
    const before = (await stockService.listProducts()).find((p) => p.id === 'm3')!.stockQuantity
    await pharmacyService.dispense(first.prescription!.id)
    expect((await stockService.listProducts()).find((p) => p.id === 'm3')!.stockQuantity).toBe(before - 2)
    await expect(pharmacyService.dispense(first.prescription!.id)).rejects.toThrow(/déjà délivrée/)

    // Caissier : clôture avec écart
    as(CASHIER)
    const closed = await cashierService.closeSession({ id: session.id, countedCash: 60000 })
    expect(closed.status).toBe('closed')
    expect((await cashierService.listSessions()).every((s) => s.cashierName === 'Rodrigue Makosso')).toBe(true)

    // Comptable : l'encaissement est dans le journal ; partie double contrôlée ; facture payée non annulable
    as(ACCOUNTANT)
    const ledger = await ledgerService.list()
    expect(ledger.some((e) => e.source === 'payment' && e.accountCode === '706' && e.credit === first.invoice.total)).toBe(true)
    await expect(ledgerService.createEntry({ date: '2026-01-01', description: 'x', debitAccount: '601', creditAccount: '601', amount: 10 })).rejects.toThrow(/différer|différents/)
    await ledgerService.createEntry({ date: '2026-01-01', description: 'Petit matériel', debitAccount: '601', creditAccount: '571', amount: 5000 })
    const entries = await ledgerService.list()
    expect(entries.reduce((s, e) => s + e.debit, 0)).toBe(entries.reduce((s, e) => s + e.credit, 0))
    await expect(invoiceService.cancel({ id: first.invoice.id, reason: 'test' })).rejects.toThrow(/déjà encaissée/)
    const manual = await invoiceService.create({ patientId: 'p1', lines: [{ label: 'Certificat', quantity: 1, unitPrice: 3000 }] })
    expect((await invoiceService.cancel({ id: manual.id, reason: 'Erreur' })).status).toBe('cancelled')

    // Audit : toutes ces actions sont tracées avec leur auteur
    const log = await auditService.list()
    expect(log.some((l) => l.userName === 'Rodrigue Makosso' && l.moduleId === 'cashier')).toBe(true)
    expect(log.some((l) => l.userName === 'Christelle Bouanga' && l.moduleId === 'pharmacy')).toBe(true)
    expect(log.some((l) => l.userName === 'Grâce Nzaba' && l.moduleId === 'reception')).toBe(true)
  })
})
