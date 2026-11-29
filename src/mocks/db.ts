// Base de données simulée partagée par tous les services (équivalent des tables MySQL à venir).
import type {
  Admission, Appointment, AuditLogEntry, Bed, CareRecord, CashSession, Consultation, DutyShift, EmergencyCase, Employee, ExamOrder, Inventory, Invoice, LeaveRequest,
  LedgerEntry, Patient, Payment, Prescription, Product, PurchaseOrder, Stay, StockMovement, Supplier,
} from '@/core/types'
import { createCollection } from '@/core/api/mockDb'
import { MOCK_PATIENTS } from '@/modules/patients/mocks/patients'
import { MOCK_ADMISSIONS } from '@/modules/reception/mocks/admissions'
import { MOCK_APPOINTMENTS } from '@/modules/appointments/mocks/appointments'
import { MOCK_CONSULTATIONS } from '@/modules/consultations/mocks/consultations'
import { MOCK_INVOICES } from '@/modules/billing/mocks/invoices'
import { MOCK_CASH_SESSIONS, MOCK_PAYMENTS } from '@/modules/cashier/mocks/cashier'
import { MOCK_PRESCRIPTIONS, MOCK_PRODUCTS, MOCK_STOCK_MOVEMENTS } from '@/modules/pharmacy/mocks/products'
import { MOCK_LEDGER } from '@/modules/accounting/mocks/ledger'
import { MOCK_AUDIT_LOG } from '@/modules/audit/mocks/auditLog'
import * as seed from './seedsExtra'

export const db = {
  patients: createCollection<Patient>('patients', () => MOCK_PATIENTS),
  admissions: createCollection<Admission>('admissions', () => MOCK_ADMISSIONS),
  appointments: createCollection<Appointment>('appointments', () => MOCK_APPOINTMENTS),
  consultations: createCollection<Consultation>('consultations', () => MOCK_CONSULTATIONS),
  invoices: createCollection<Invoice>('invoices', () => MOCK_INVOICES),
  payments: createCollection<Payment>('payments', () => MOCK_PAYMENTS),
  cashSessions: createCollection<CashSession>('cashSessions', () => MOCK_CASH_SESSIONS),
  products: createCollection<Product>('products', () => MOCK_PRODUCTS),
  stockMovements: createCollection<StockMovement>('stockMovements', () => MOCK_STOCK_MOVEMENTS),
  prescriptions: createCollection<Prescription>('prescriptions', () => MOCK_PRESCRIPTIONS),
  journal: createCollection<LedgerEntry>('journal', () => MOCK_LEDGER),
  auditLog: createCollection<AuditLogEntry>('auditLog', () => MOCK_AUDIT_LOG),
  beds: createCollection<Bed>('beds', () => seed.SEED_BEDS),
  stays: createCollection<Stay>('stays', () => seed.SEED_STAYS),
  careRecords: createCollection<CareRecord>('careRecords', () => seed.SEED_CARE),
  emergencyCases: createCollection<EmergencyCase>('emergencyCases', () => seed.SEED_EMERGENCIES),
  examOrders: createCollection<ExamOrder>('examOrders', () => seed.SEED_EXAMS),
  inventories: createCollection<Inventory>('inventories', () => seed.SEED_INVENTORIES),
  suppliers: createCollection<Supplier>('suppliers', () => seed.SEED_SUPPLIERS),
  purchaseOrders: createCollection<PurchaseOrder>('purchaseOrders', () => seed.SEED_PURCHASES),
  employees: createCollection<Employee>('employees', () => seed.SEED_EMPLOYEES),
  leaves: createCollection<LeaveRequest>('leaves', () => seed.SEED_LEAVES),
  shifts: createCollection<DutyShift>('shifts', () => seed.SEED_SHIFTS),
}
