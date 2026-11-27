// Types des entités métier. Ils servent de contrat avec l'API Django à venir :
// les futurs sérialiseurs DRF devront produire ces structures.

export type ID = string

export type ModuleId =
  | 'dashboard' | 'patients' | 'reception' | 'appointments' | 'consultations'
  | 'nursing' | 'billing' | 'cashier' | 'accounting' | 'pharmacy' | 'stocks'
  | 'laboratory' | 'imaging' | 'hospitalization' | 'emergency' | 'procurement'
  | 'hr' | 'administration' | 'users' | 'audit' | 'management'

export type RoleId =
  | 'director' | 'admin' | 'receptionist' | 'doctor' | 'nurse'
  | 'labTechnician' | 'pharmacist' | 'cashier' | 'accountant' | 'auditor'

/** Code de permission, ex. "patients:view" ou "billing:manage". */
export type PermissionCode = `${ModuleId}:${'view' | 'manage'}`

export interface Permission {
  code: PermissionCode
  moduleId: ModuleId
  label: string
}

export interface Role {
  id: RoleId
  label: string
  description: string
  permissions: PermissionCode[]
}

export interface User {
  id: ID
  fullName: string
  email: string
  roleId: RoleId
  active: boolean
  lastLoginAt?: string
}

export interface ModuleState {
  moduleId: ModuleId
  enabled: boolean
}

export interface Patient {
  id: ID
  recordNumber: string
  firstName: string
  lastName: string
  birthDate: string
  gender: 'M' | 'F'
  phone: string
  address: string
  bloodGroup?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-'
  insurer?: string
  status: 'active' | 'archived'
  createdAt: string
}

export type AdmissionStatus = 'waiting' | 'admitted' | 'discharged'
export interface Admission {
  id: ID
  appointmentId?: ID
  patientId: ID
  patientName: string
  service: string
  reason: string
  arrivedAt: string
  status: AdmissionStatus
}

export type AppointmentStatus = 'scheduled' | 'checkedIn' | 'inConsultation' | 'done' | 'cancelled'
export interface Appointment {
  id: ID
  patientId: ID
  patientName: string
  doctorName: string
  service: string
  scheduledAt: string
  status: AppointmentStatus
  reason?: string
  checkedInAt?: string
  walkIn?: boolean
}

export type ConsultationStatus = 'inProgress' | 'completed' | 'followUp'

export interface Vitals {
  weightKg?: number
  temperatureC?: number
  bloodPressure?: string
  heartRate?: number
}
export interface ConsultationAct {
  label: string
  price: number
}
export interface PrescriptionLine {
  productId: ID
  productName: string
  quantity: number
  unitPrice: number
  posology: string
}
export interface Consultation {
  id: ID
  appointmentId?: ID
  patientId: ID
  patientName: string
  doctorName: string
  date: string
  reason: string
  vitals?: Vitals
  notes?: string
  diagnosis?: string
  acts?: ConsultationAct[]
  prescriptionDraft?: PrescriptionLine[]
  status: ConsultationStatus
  invoiceId?: ID
  prescriptionId?: ID
}

export interface Prescription {
  id: ID
  number: string
  consultationId: ID
  patientId: ID
  patientName: string
  doctorName: string
  issuedAt: string
  lines: PrescriptionLine[]
  invoiceId: ID
  status: 'pending' | 'dispensed'
  dispensedAt?: string
  dispensedBy?: string
}

export interface InvoiceLine {
  label: string
  quantity: number
  unitPrice: number
}
export type InvoiceStatus = 'draft' | 'issued' | 'partiallyPaid' | 'paid' | 'cancelled'
export interface Invoice {
  id: ID
  number: string
  patientId: ID
  patientName: string
  issuedAt: string
  lines: InvoiceLine[]
  total: number
  amountPaid: number
  status: InvoiceStatus
  consultationId?: ID
  cancelReason?: string
}

export type PaymentMethod = 'cash' | 'mobileMoney' | 'card' | 'insurance'
export interface Payment {
  id: ID
  invoiceId: ID
  invoiceNumber: string
  patientName: string
  amount: number
  method: PaymentMethod
  paidAt: string
  cashierName: string
  cashSessionId: ID
}

export interface CashSession {
  id: ID
  cashierName: string
  openedAt: string
  closedAt?: string
  openingBalance: number
  expectedBalance: number
  closingBalance?: number
  status: 'open' | 'closed'
}

export interface Product {
  id: ID
  code: string
  name: string
  category: string
  unit: string
  stockQuantity: number
  minimumThreshold: number
  unitPrice: number
  expiryDate: string
}

export interface StockMovement {
  id: ID
  productId: ID
  productName: string
  type: 'in' | 'out' | 'adjustment'
  quantity: number
  date: string
  reason: string
  operatorName: string
}

export interface LedgerEntry {
  id: ID
  date: string
  accountCode: string
  accountLabel: string
  description: string
  debit: number
  credit: number
  source: 'journal' | 'payment' | 'manual'
}

export interface AuditLogEntry {
  id: ID
  timestamp: string
  userName: string
  roleLabel: string
  action: 'login' | 'create' | 'update' | 'delete' | 'view' | 'export'
  moduleId: ModuleId
  target: string
}

export interface AppNotification {
  id: ID
  title: string
  message: string
  createdAt: string
  read: boolean
}
