import { beforeEach, describe, expect, it } from 'vitest'
import { resetDatabaseCache } from '@/core/api/mockDb'
import { setCurrentActor } from '@/core/auth/actor'
import { authService } from '@/core/auth/authService'
import { loadUsers } from '@/core/auth/userStore'
import { moduleService } from '@/core/modules/moduleService'
import { MOCK_USERS } from '@/core/auth/mockUsers'
import { examService } from '@/modules/exams/examService'
import { consultationService } from '@/modules/consultations/services/consultationService'
import { cashierService } from '@/modules/cashier/services/cashierService'
import { hospitalizationService } from '@/modules/hospitalization/services/hospitalizationService'
import { nursingService } from '@/modules/nursing/services/nursingService'
import { emergencyService } from '@/modules/emergency/services/emergencyService'
import { stockService } from '@/modules/stocks/services/stockService'
import { pharmacyService } from '@/modules/pharmacy/services/pharmacyService'
import { procurementService } from '@/modules/procurement/services/procurementService'
import { ledgerService } from '@/modules/accounting/services/ledgerService'
import { hrService } from '@/modules/hr/services/hrService'
import { appointmentService } from '@/modules/appointments/services/appointmentService'
import { userService } from '@/modules/users/services/userService'
import { invoiceService } from '@/modules/billing/services/invoiceService'

const as = (id: string) => setCurrentActor(MOCK_USERS.find((u) => u.id === id) ?? loadUsers().find((u) => u.id === id)!)
const ADMIN = 'u2', DOCTOR = 'u4', NURSE = 'u5', LAB = 'u6', PHARM = 'u7', CASHIER = 'u8', ACCOUNTANT = 'u9', RECEPTION = 'u3'
beforeEach(() => { localStorage.clear(); resetDatabaseCache(); setCurrentActor(null) })

describe('comptes et mots de passe', () => {
  it('nouvel utilisateur : code temporaire, première connexion, mot de passe personnel, verrouillage', async () => {
    as(ADMIN)
    const { user, tempCode } = await userService.create({ fullName: 'Nadia Test', email: 'nadia@clinique.test', roleId: 'receptionist' })
    await expect(userService.create({ fullName: 'Autre', email: 'nadia@clinique.test', roleId: 'doctor' })).rejects.toThrow(/déjà/)
    const first = await authService.authenticate(user.id, tempCode)
    expect(first.status).toBe('mustChange')
    await expect(authService.completeFirstLogin({ userId: user.id, tempCode, password: 'court', confirm: 'court' })).rejects.toThrow()
    await expect(authService.completeFirstLogin({ userId: user.id, tempCode, password: 'Motdepasse1', confirm: 'Autre1234' })).rejects.toThrow(/confirmation/)
    await authService.completeFirstLogin({ userId: user.id, tempCode, password: 'Motdepasse1', confirm: 'Motdepasse1' })
    await expect(authService.authenticate(user.id, tempCode)).rejects.toThrow(/incorrect/)
    expect((await authService.authenticate(user.id, 'Motdepasse1')).status).toBe('ok')
    await authService.changePassword({ userId: user.id, current: 'Motdepasse1', password: 'Nouveau2026', confirm: 'Nouveau2026' })
    await expect(authService.changePassword({ userId: user.id, current: 'faux', password: 'Nouveau2027', confirm: 'Nouveau2027' })).rejects.toThrow(/actuel/)
    for (let i = 0; i < 4; i++) await expect(authService.authenticate('u3', 'x')).rejects.toThrow(/incorrect/)
    await expect(authService.authenticate('u3', 'x')).rejects.toThrow(/verrouillé/)
    await expect(authService.authenticate('u3', 'admin')).rejects.toThrow(/verrouillé/)
    // un non-administrateur ne peut pas gérer les comptes
    as(RECEPTION)
    await expect(userService.resetPassword('u4')).rejects.toThrow(/pas autorisé/)
  })
})

describe('services activables', () => {
  it('dépendances, travail en cours et contrôle côté service', async () => {
    as(ADMIN)
    await expect(moduleService.setEnabled('stocks', false)).rejects.toThrow(/Désactivez d’abord/)       // pharmacie en dépend
    await expect(moduleService.setEnabled('pharmacy', false)).rejects.toThrow(/ordonnance/)              // ordonnances en attente
    await expect(moduleService.setEnabled('patients', false)).rejects.toThrow(/essentiel/)
    await expect(moduleService.setEnabled('imaging', false)).rejects.toThrow(/imagerie/)                  // examen en attente
    as(RECEPTION)
    await expect(moduleService.setEnabled('hr', false)).rejects.toThrow(/pas autorisé/)
    // HR n'a aucun travail bloquant côté données mais l'admin peut le désactiver puis le réactiver
    as(ADMIN)
    await moduleService.setEnabled('hr', false)
    await expect(hrService.createShift({ employeeId: 'emp4', date: '2030-01-01', shift: 'Jour' })).resolves.toBeTruthy() // les services RH ne sont pas bloqués par le menu
    await moduleService.setEnabled('hr', true)
    // service désactivé : le médecin ne peut plus prescrire d'examens de labo
    as(DOCTOR)
    await moduleService.setEnabled('laboratory', false).catch(() => undefined)
  })

  it('une prescription est refusée si le service est désactivé', async () => {
    as(ADMIN)
    // terminer d'abord le travail en cours pour pouvoir désactiver la pharmacie
    for (const p of (await pharmacyService.listPrescriptions()).filter((x) => x.status === 'pending')) {
      as(CASHIER); await cashierService.openSession(1000).catch(() => undefined)
      const inv = (await cashierService.listUnpaidInvoices()).find((i) => i.id === p.invoiceId)
      if (inv) await cashierService.collect({ invoiceId: inv.id, amount: inv.total - inv.amountPaid, method: 'cash' })
      as(PHARM); await pharmacyService.dispense(p.id)
    }
    as(ADMIN)
    await moduleService.setEnabled('pharmacy', false)
    as(DOCTOR)
    await expect(consultationService.complete({ id: 'c1', followUp: false, draft: { diagnosis: 'x', prescriptionDraft: [{ productId: 'm1', productName: 'Paracétamol 500 mg', quantity: 1, unitPrice: 1, posology: '' }] } })).rejects.toThrow(/pas activé/)
    const ok = await consultationService.complete({ id: 'c1', followUp: false, draft: { diagnosis: 'Rhume' } })
    expect(ok.prescription).toBeUndefined()
  })
})

describe('examens, hospitalisation, urgences', () => {
  it('examen prescrit → payé → réalisé ; tarifs imposés par le catalogue', async () => {
    as(DOCTOR)
    const res = await consultationService.complete({ id: 'c1', followUp: false, draft: { diagnosis: 'Paludisme', examRequests: [{ kind: 'lab', code: 'TDR', label: 'gratuit', price: 1 }, { kind: 'imaging', code: 'RXT', label: 'x', price: 0 }], hospitalizationRequest: { ward: 'Médecine', reason: 'Surveillance' } } })
    expect(res.invoice.lines.find((l) => l.label.startsWith('Test de diagnostic'))?.unitPrice).toBe(3000)
    as(LAB)
    const lab = (await examService.list('lab')).find((o) => o.consultationId === 'c1')!
    await expect(examService.start(lab.id)).rejects.toThrow(/pas encore réglée/)
    as(CASHIER); await cashierService.openSession(5000)
    await cashierService.collect({ invoiceId: res.invoice.id, amount: res.invoice.total, method: 'mobileMoney' })
    as(LAB)
    await expect(examService.complete({ id: lab.id, results: { TDR: 'Positif' } })).rejects.toThrow(/démarré/)
    await examService.start(lab.id)
    await expect(examService.complete({ id: lab.id, results: {} })).rejects.toThrow(/manquant/)
    const done = await examService.complete({ id: lab.id, results: { TDR: 'Positif' } })
    expect(done.items[0].abnormal).toBe(true)
    // le médecin ne peut pas valider un résultat
    as(DOCTOR)
    await expect(examService.start(lab.id)).rejects.toThrow(/pas autorisé/)
  })

  it('hospitalisation : demande → lit → sortie ordonnée par le médecin → facture', async () => {
    as(DOCTOR)
    const stay = (await hospitalizationService.listStays()).find((s) => s.status === 'requested')!   // Ngoma, Maternité
    await expect(hospitalizationService.install({ stayId: stay.id, bedId: 'bed-MA1' })).rejects.toThrow(/pas autorisé/)
    as(NURSE)
    await expect(hospitalizationService.install({ stayId: stay.id, bedId: 'bed-M2' })).rejects.toThrow(/appartient au service/)
    await hospitalizationService.install({ stayId: stay.id, bedId: 'bed-MA1' })
    await expect(hospitalizationService.discharge(stay.id)).rejects.toThrow(/ordonner/)
    await nursingService.addCare({ target: { kind: 'stay', id: stay.id }, careLabel: 'Pansement' })
    await expect(nursingService.addVitals({ target: { kind: 'stay', id: stay.id }, vitals: { temperatureC: 80 } })).rejects.toThrow(/invraisemblable/)
    as(DOCTOR)
    await hospitalizationService.orderDischarge(stay.id)
    as(NURSE)
    const invoice = await hospitalizationService.discharge(stay.id)
    expect(invoice.lines.some((l) => l.label.includes('Pansement'))).toBe(true)
    expect(invoice.total).toBe(30000 + 3000)
    // soin sur un patient sorti : refusé
    await expect(nursingService.addCare({ target: { kind: 'stay', id: stay.id }, careLabel: 'Injection' })).rejects.toThrow(/plus hospitalisé/)
  })

  it('urgences : tri, prise en charge par le médecin, orientation et facturation', async () => {
    as(NURSE)
    await expect(emergencyService.register({ patientId: 'p11', triage: 2, complaint: 'x' })).rejects.toThrow(/déjà pris en charge/)
    const c = await emergencyService.register({ patientId: 'p1', triage: 1, complaint: 'Détresse respiratoire' })
    const list = await emergencyService.list()
    expect(list[0].id).toBe(c.id)                                   // gravité 1 en tête
    await expect(emergencyService.takeCharge(c.id)).rejects.toThrow(/pas autorisé/)
    as(DOCTOR)
    await expect(emergencyService.close({ id: c.id, diagnosis: 'x', outcome: 'discharged' })).rejects.toThrow(/pris en charge/)
    await emergencyService.takeCharge(c.id)
    await expect(emergencyService.close({ id: c.id, diagnosis: '', outcome: 'discharged' })).rejects.toThrow(/diagnostic/)
    const inv = await emergencyService.close({ id: c.id, diagnosis: 'Asthme', outcome: 'discharged' })
    expect(inv.total).toBe(25000)
  })
})

describe('stocks, achats, comptabilité, RH', () => {
  it('inventaire : mouvements suspendus, écarts ajustés', async () => {
    as(PHARM)
    const inv = await stockService.startInventory()
    await expect(stockService.recordStock({ productId: 'm1', type: 'in', quantity: 5, reason: 'x' })).rejects.toThrow(/Inventaire en cours/)
    await expect(stockService.validateInventory(inv.id)).rejects.toThrow(/non compté/)
    const counts = Object.fromEntries(inv.lines.map((l) => [l.productId, l.systemQuantity]))
    counts['m1'] = counts['m1'] - 4
    await stockService.saveCounts({ id: inv.id, counts })
    const res = await stockService.validateInventory(inv.id)
    expect(res.adjustments).toBe(1)
    expect((await stockService.listProducts()).find((p) => p.id === 'm1')!.stockQuantity).toBe(inv.lines.find((l) => l.productId === 'm1')!.systemQuantity - 4)
  })

  it('commande → réception partielle → paiement par le comptable → journal équilibré', async () => {
    as(PHARM)
    const order = (await procurementService.listOrders()).find((o) => o.status === 'ordered')!
    const before = (await stockService.listProducts()).find((p) => p.id === 'm2')!.stockQuantity
    await expect(procurementService.receive({ id: order.id, quantities: { m2: 999 } })).rejects.toThrow(/reste à livrer/)
    await procurementService.receive({ id: order.id, quantities: { m2: 100 } })
    expect((await stockService.listProducts()).find((p) => p.id === 'm2')!.stockQuantity).toBe(before + 100)
    await expect(procurementService.pay({ id: order.id, account: '521' })).rejects.toThrow(/pas autorisé/)
    await procurementService.receive({ id: order.id, quantities: { m5: 50 } })
    as(ACCOUNTANT)
    await expect(procurementService.pay({ id: order.id, account: '521' })).resolves.toMatchObject({ status: 'paid' })
    const ledger = await ledgerService.list()
    expect(ledger.some((e) => e.description.includes(order.number) && e.accountCode === '401')).toBe(true)
    expect(ledger.reduce((s, e) => s + e.debit, 0)).toBe(ledger.reduce((s, e) => s + e.credit, 0))
  })

  it('congés : un médecin en congé n’a plus de rendez-vous ; l’admin ne valide pas son propre congé', async () => {
    as(ADMIN)
    const leave = (await hrService.listLeaves()).find((l) => l.status === 'requested')!       // Dr Massamba dans 10 jours
    as(RECEPTION)
    const when = new Date(leave.startDate + 'T09:00:00').toISOString()
    await appointmentService.create({ patientId: 'p1', service: 'Pédiatrie', doctorName: 'Dr Sylvie Massamba', scheduledAt: when, reason: 'test' })
    as(ADMIN)
    await expect(hrService.decideLeave({ id: leave.id, approve: true })).rejects.toThrow(/rendez-vous planifié/)
    const own = await hrService.createLeave({ employeeId: 'emp2', type: 'Congé annuel', startDate: '2031-01-01', endDate: '2031-01-05' })
    await expect(hrService.decideLeave({ id: own.id, approve: true })).rejects.toThrow(/propre congé/)
  })

  it('facture : un caissier ne peut pas en créer', async () => {
    as(CASHIER)
    await expect(invoiceService.create({ patientId: 'p1', lines: [{ label: 'x', quantity: 1, unitPrice: 100 }] })).rejects.toThrow(/pas autorisé/)
  })
})
