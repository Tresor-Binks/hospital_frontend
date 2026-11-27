import type { Patient } from '@/core/types'
import { daysFromNow } from '@/lib/format'

type Seed = [string, string, string, 'M' | 'F', string, Patient['bloodGroup'], string | undefined]
const seeds: Seed[] = [
  ['Mavoungou', 'Jean-Claude', '1978-03-14', 'M', '06 612 34 50', 'O+', 'Assurance Atlantique'],
  ['Ngoma', 'Clarisse', '1990-07-02', 'F', '05 551 22 18', 'A+', undefined],
  ['Itoua', 'Benjamin', '2015-11-23', 'M', '06 644 90 12', 'B+', 'Assurance Atlantique'],
  ['Mbemba', 'Florence', '1965-01-30', 'F', '05 538 71 04', 'AB-', 'Mutuelle Pétrole'],
  ['Kaya', 'Désiré', '1984-09-08', 'M', '06 690 15 77', 'O-', undefined],
  ['Loubaki', 'Arlette', '2001-05-19', 'F', '05 502 66 31', 'A-', 'Mutuelle Pétrole'],
  ['Tati', 'Gaspard', '1957-12-11', 'M', '06 677 08 42', 'B-', 'Assurance Atlantique'],
  ['Moukala', 'Nadège', '1996-04-27', 'F', '05 523 49 90', 'O+', undefined],
  ['Bakala', 'Fidèle', '1972-08-16', 'M', '06 601 77 25', 'A+', 'Mutuelle Pétrole'],
  ['Nkodia', 'Prisca', '2019-02-05', 'F', '05 566 13 08', 'O+', undefined],
  ['Samba', 'Aristide', '1988-10-21', 'M', '06 655 32 64', 'AB+', 'Assurance Atlantique'],
  ['Poaty', 'Chancelle', '1993-06-09', 'F', '05 519 84 47', 'B+', undefined],
]

export const MOCK_PATIENTS: Patient[] = seeds.map(([lastName, firstName, birthDate, gender, phone, bloodGroup, insurer], i) => ({
  id: `p${i + 1}`,
  recordNumber: `DOS-${String(1001 + i)}`,
  firstName, lastName, birthDate, gender, phone, bloodGroup, insurer,
  address: 'Pointe-Noire',
  status: 'active',
  createdAt: daysFromNow(-(i * 9 + 3)),
}))
