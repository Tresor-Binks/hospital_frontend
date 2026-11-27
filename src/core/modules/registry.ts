import type { ModuleManifest } from './types'
import { dashboardModule } from '@/modules/dashboard'
import { patientsModule } from '@/modules/patients'
import { receptionModule } from '@/modules/reception'
import { appointmentsModule } from '@/modules/appointments'
import { consultationsModule } from '@/modules/consultations'
import { nursingModule } from '@/modules/nursing'
import { laboratoryModule } from '@/modules/laboratory'
import { imagingModule } from '@/modules/imaging'
import { hospitalizationModule } from '@/modules/hospitalization'
import { emergencyModule } from '@/modules/emergency'
import { pharmacyModule } from '@/modules/pharmacy'
import { billingModule } from '@/modules/billing'
import { cashierModule } from '@/modules/cashier'
import { accountingModule } from '@/modules/accounting'
import { stocksModule } from '@/modules/stocks'
import { procurementModule } from '@/modules/procurement'
import { hrModule } from '@/modules/hr'
import { managementModule } from '@/modules/management'
import { administrationModule } from '@/modules/administration'
import { usersModule } from '@/modules/users'
import { auditModule } from '@/modules/audit'

/** Registre central : pour ajouter un module, déclarer son manifeste ici. */
export const MODULES: ModuleManifest[] = [
  dashboardModule, patientsModule, receptionModule, appointmentsModule, consultationsModule,
  nursingModule, laboratoryModule, imagingModule, hospitalizationModule, emergencyModule, pharmacyModule,
  billingModule, cashierModule, accountingModule,
  stocksModule, procurementModule,
  hrModule, managementModule,
  administrationModule, usersModule, auditModule,
]
