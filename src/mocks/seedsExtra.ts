import type { Bed, CareRecord, DutyShift, EmergencyCase, Employee, ExamOrder, Inventory, LeaveRequest, PurchaseOrder, Stay, Supplier } from '@/core/types'
import { daysFromNow } from '@/lib/format'
import { WARDS } from '@/modules/exams/catalog'
import { patientRef } from './shared'

const day = (offset: number) => daysFromNow(offset).slice(0, 10)

export const SEED_BEDS: Bed[] = [
  ...['M1', 'M2', 'M3', 'M4'].map((label) => ({ id: `bed-${label}`, ward: 'Médecine', label, dailyRate: WARDS[0].dailyRate })),
  ...['MA1', 'MA2'].map((label) => ({ id: `bed-${label}`, ward: 'Maternité', label, dailyRate: WARDS[1].dailyRate })),
  ...['P1', 'P2', 'P3'].map((label) => ({ id: `bed-${label}`, ward: 'Pédiatrie', label, dailyRate: WARDS[2].dailyRate })),
  ...['SI1', 'SI2'].map((label) => ({ id: `bed-${label}`, ward: 'Soins intensifs', label, dailyRate: WARDS[3].dailyRate })),
]

export const SEED_STAYS: Stay[] = [
  { id: 'st1', number: 'SEJ-2026-0001', ...patientRef(6), doctorName: 'Dr Éric Ganga', ward: 'Médecine', reason: 'Hypertension artérielle sévère', source: 'consultation', requestedAt: daysFromNow(-1, 15, 40), status: 'active', bedId: 'bed-M1', admittedAt: daysFromNow(-1, 16, 30) },
  { id: 'st2', number: 'SEJ-2026-0002', ...patientRef(8), doctorName: 'Dr Patrick Loemba', ward: 'Médecine', reason: 'Douleurs abdominales aiguës', source: 'emergency', requestedAt: daysFromNow(-2, 11, 0), status: 'active', bedId: 'bed-M3', admittedAt: daysFromNow(-2, 12, 0), dischargeOrderedBy: 'Dr Patrick Loemba', dischargeOrderedAt: daysFromNow(0, 7, 45) },
  { id: 'st3', number: 'SEJ-2026-0003', ...patientRef(1), doctorName: 'Dr Sylvie Massamba', ward: 'Maternité', reason: 'Surveillance post-opératoire', source: 'consultation', requestedAt: daysFromNow(0, 8, 20), status: 'requested' },
]

export const SEED_CARE: CareRecord[] = [
  { id: 'cr1', ...patientRef(6), stayId: 'st1', kind: 'vitals', recordedAt: daysFromNow(-1, 18, 0), recordedBy: 'Sandrine Moukoko', vitals: { temperatureC: 37.1, bloodPressure: '16/10', heartRate: 88 } },
  { id: 'cr2', ...patientRef(6), stayId: 'st1', kind: 'care', recordedAt: daysFromNow(-1, 19, 0), recordedBy: 'Sandrine Moukoko', careLabel: 'Perfusion', price: 5000, billed: false },
  { id: 'cr3', ...patientRef(8), stayId: 'st2', kind: 'vitals', recordedAt: daysFromNow(0, 7, 0), recordedBy: 'Sandrine Moukoko', vitals: { temperatureC: 36.8, bloodPressure: '12/7', heartRate: 74 } },
]

export const SEED_EMERGENCIES: EmergencyCase[] = [
  { id: 'er1', number: 'URG-2026-0001', ...patientRef(10), arrivedAt: daysFromNow(0, 7, 30), triage: 2, complaint: 'Douleur thoracique', vitals: { bloodPressure: '15/9', heartRate: 110 }, status: 'waiting', registeredBy: 'Sandrine Moukoko' },
  { id: 'er2', number: 'URG-2026-0002', ...patientRef(5), arrivedAt: daysFromNow(0, 8, 15), triage: 3, complaint: 'Plaie à la main', status: 'inCare', registeredBy: 'Sandrine Moukoko', assignedDoctor: 'Dr Patrick Loemba' },
  { id: 'er3', number: 'URG-2026-0003', ...patientRef(8), arrivedAt: daysFromNow(-2, 10, 30), triage: 3, complaint: 'Douleurs abdominales', status: 'closed', registeredBy: 'Sandrine Moukoko', assignedDoctor: 'Dr Patrick Loemba', diagnosis: 'Appendicite suspectée', outcome: 'hospitalized', closedAt: daysFromNow(-2, 11, 30), invoiceId: 'f8', stayId: 'st2' },
]

export const SEED_EXAMS: ExamOrder[] = [
  { id: 'ex1', number: 'LAB-2026-0001', kind: 'lab', consultationId: 'c6', ...patientRef(3), doctorName: 'Dr Éric Ganga', requestedAt: daysFromNow(-3, 14, 45), invoiceId: 'f4', status: 'completed', startedAt: daysFromNow(-3, 15, 30), completedAt: daysFromNow(-3, 16, 30), performedBy: 'Hervé Tchicaya',
    items: [{ code: 'GLY', label: 'Glycémie à jeun', price: 3500, unit: 'g/L', reference: '0,7 – 1,1', result: '1.42', abnormal: true }] },
  { id: 'ex2', number: 'IMG-2026-0001', kind: 'imaging', consultationId: 'c3', ...patientRef(6), doctorName: 'Dr Éric Ganga', requestedAt: daysFromNow(-1, 15, 15), invoiceId: 'f2', status: 'requested',
    items: [{ code: 'RXT', label: 'Radiographie du thorax', price: 15000 }] },
  { id: 'ex3', number: 'LAB-2026-0002', kind: 'lab', consultationId: 'c5', ...patientRef(9), doctorName: 'Dr Sylvie Massamba', requestedAt: daysFromNow(-3, 11, 10), invoiceId: 'f5', status: 'requested',
    items: [{ code: 'HB', label: 'Hémoglobine', price: 4000, unit: 'g/dL', reference: '12 – 17' }, { code: 'TDR', label: 'Test de diagnostic rapide du paludisme', price: 3000, reference: 'Négatif' }] },
  { id: 'ex4', number: 'IMG-2026-0002', kind: 'imaging', consultationId: 'c2', ...patientRef(4), doctorName: 'Dr Patrick Loemba', requestedAt: daysFromNow(-1, 10, 20), invoiceId: 'f1', status: 'completed', startedAt: daysFromNow(-1, 11, 0), completedAt: daysFromNow(-1, 11, 40), performedBy: 'Hervé Tchicaya',
    items: [{ code: 'RXT', label: 'Radiographie du thorax', price: 15000 }], report: 'Champs pulmonaires clairs. Silhouette cardiaque normale. Pas d’anomalie décelée.' },
]

export const SEED_INVENTORIES: Inventory[] = [
  { id: 'iv1', number: 'INV-2026-0001', startedAt: daysFromNow(-10, 8), startedBy: 'Christelle Bouanga', status: 'validated', validatedAt: daysFromNow(-10, 12), validatedBy: 'Christelle Bouanga',
    lines: [{ productId: 'm1', productName: 'Paracétamol 500 mg', systemQuantity: 140, countedQuantity: 140 }, { productId: 'm7', productName: 'Seringues 5 ml', systemQuantity: 48, countedQuantity: 45 }] },
]

export const SEED_SUPPLIERS: Supplier[] = [
  { id: 'sup1', name: 'Pharmaplus Congo', contact: 'M. Nsimba', phone: '05 500 11 22', email: 'commandes@pharmaplus.test', address: 'Pointe-Noire, zone industrielle', active: true },
  { id: 'sup2', name: 'MedSupply Afrique', contact: 'Mme Loko', phone: '06 600 33 44', email: 'ventes@medsupply.test', address: 'Brazzaville', active: true },
  { id: 'sup3', name: 'Laboratoires Atlantique', contact: 'M. Dzon', phone: '05 511 77 88', email: 'contact@labatlantique.test', address: 'Pointe-Noire, centre-ville', active: false },
]

export const SEED_PURCHASES: PurchaseOrder[] = [
  { id: 'bc1', number: 'BC-2026-0001', supplierId: 'sup1', supplierName: 'Pharmaplus Congo', createdAt: daysFromNow(-2, 9), createdBy: 'Christelle Bouanga', status: 'ordered', receptions: [],
    lines: [{ productId: 'm2', productName: 'Amoxicilline 500 mg', quantity: 100, unitCost: 2400, receivedQuantity: 0 }, { productId: 'm5', productName: 'Amlodipine 5 mg', quantity: 50, unitCost: 1800, receivedQuantity: 0 }] },
  { id: 'bc0', number: 'BC-2025-0001', supplierId: 'sup2', supplierName: 'MedSupply Afrique', createdAt: daysFromNow(-8, 9), createdBy: 'Christelle Bouanga', status: 'paid',
    receptions: [{ date: daysFromNow(-6, 10), amount: 80000, by: 'Christelle Bouanga' }], paidAt: daysFromNow(-4, 11), paymentAccount: '521',
    lines: [{ productId: 'm1', productName: 'Paracétamol 500 mg', quantity: 100, unitCost: 800, receivedQuantity: 100 }] },
]

export const SEED_EMPLOYEES: Employee[] = [
  { id: 'emp1', fullName: 'Dr Marie Okemba', jobTitle: 'Directrice', department: 'Direction', phone: '05 500 00 01', hireDate: '2015-03-01', status: 'active', userId: 'u1' },
  { id: 'emp2', fullName: 'Joël Mabiala', jobTitle: 'Administrateur', department: 'Administration', phone: '05 500 00 02', hireDate: '2018-06-15', status: 'active', userId: 'u2' },
  { id: 'emp3', fullName: 'Grâce Nzaba', jobTitle: 'Réceptionniste', department: 'Accueil', phone: '05 500 00 03', hireDate: '2020-01-10', status: 'active', userId: 'u3' },
  { id: 'emp4', fullName: 'Dr Patrick Loemba', jobTitle: 'Médecin', department: 'Médecine générale', phone: '05 500 00 04', hireDate: '2016-09-01', status: 'active', userId: 'u4' },
  { id: 'emp5', fullName: 'Dr Sylvie Massamba', jobTitle: 'Médecin', department: 'Pédiatrie', phone: '05 500 00 05', hireDate: '2017-02-20', status: 'active' },
  { id: 'emp6', fullName: 'Dr Éric Ganga', jobTitle: 'Médecin', department: 'Cardiologie', phone: '05 500 00 06', hireDate: '2019-11-04', status: 'active' },
  { id: 'emp7', fullName: 'Sandrine Moukoko', jobTitle: 'Infirmière', department: 'Soins', phone: '05 500 00 07', hireDate: '2019-05-13', status: 'active', userId: 'u5' },
  { id: 'emp8', fullName: 'Hervé Tchicaya', jobTitle: 'Laborantin', department: 'Laboratoire', phone: '05 500 00 08', hireDate: '2021-08-02', status: 'active', userId: 'u6' },
  { id: 'emp9', fullName: 'Christelle Bouanga', jobTitle: 'Pharmacienne', department: 'Pharmacie', phone: '05 500 00 09', hireDate: '2018-10-01', status: 'active', userId: 'u7' },
  { id: 'emp10', fullName: 'Rodrigue Makosso', jobTitle: 'Caissier', department: 'Caisse', phone: '05 500 00 10', hireDate: '2022-04-04', status: 'active', userId: 'u8' },
  { id: 'emp11', fullName: 'Estelle Ndinga', jobTitle: 'Comptable', department: 'Comptabilité', phone: '05 500 00 11', hireDate: '2017-07-17', status: 'active', userId: 'u9' },
]

export const SEED_LEAVES: LeaveRequest[] = [
  { id: 'lv1', employeeId: 'emp5', employeeName: 'Dr Sylvie Massamba', type: 'Congé annuel', startDate: day(10), endDate: day(17), status: 'requested', requestedAt: daysFromNow(-3) },
  { id: 'lv2', employeeId: 'emp7', employeeName: 'Sandrine Moukoko', type: 'Maladie', startDate: day(-20), endDate: day(-17), status: 'approved', requestedAt: daysFromNow(-22), decidedBy: 'Joël Mabiala' },
]

export const SEED_SHIFTS: DutyShift[] = [
  { id: 'sh1', employeeId: 'emp4', employeeName: 'Dr Patrick Loemba', date: day(0), shift: 'Jour', department: 'Médecine générale' },
  { id: 'sh2', employeeId: 'emp6', employeeName: 'Dr Éric Ganga', date: day(0), shift: 'Nuit', department: 'Cardiologie' },
  { id: 'sh3', employeeId: 'emp7', employeeName: 'Sandrine Moukoko', date: day(1), shift: 'Jour', department: 'Soins' },
]
