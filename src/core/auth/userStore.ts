import type { User } from '@/core/types'
import { readLocal, writeLocal } from '@/core/api/client'
import { MOCK_USERS } from './mockUsers'

const KEY = 'hospital.users.v2'

// Comptes conservés dans le navigateur pour que l'administrateur puisse en créer ou les désactiver.
export const loadUsers = (): User[] => readLocal<User[]>(KEY, MOCK_USERS)
export const saveUsers = (users: User[]) => writeLocal(KEY, users)
