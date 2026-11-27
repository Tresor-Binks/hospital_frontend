// Base de données simulée partagée par tous les services (équivalent des tables MySQL à venir).
import type {
  Admission, Appointment, AuditLogEntry, CashSession, Consultation, Invoice, LedgerEntry,
  Patient, Payment, Prescription, Product, StockMovement,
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
}
