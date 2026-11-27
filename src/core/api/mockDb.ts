// « Fausse base de données » : chaque collection est conservée en mémoire et dans le navigateur
// (localStorage) pour que les actions d'un profil soient visibles par les autres.
// Elle disparaîtra à l'intégration de Django/MySQL : seuls les services y accèdent.
import { readLocal, writeLocal } from './client'

const PREFIX = 'hospital.db.v2.'
const resetters: Array<() => void> = []

export function createCollection<T extends { id: string }>(name: string, seed: () => T[]) {
  const key = PREFIX + name
  let cache: T[] | null = null

  const load = (): T[] => {
    if (!cache) {
      cache = readLocal<T[] | null>(key, null) ?? structuredClone(seed())
      writeLocal(key, cache)
    }
    return cache
  }
  const save = () => writeLocal(key, load())
  resetters.push(() => { cache = null })

  return {
    all: (): T[] => structuredClone(load()),
    get: (id: string): T | undefined => {
      const found = load().find((item) => item.id === id)
      return found ? structuredClone(found) : undefined
    },
    insert(item: T): T {
      load().unshift(item)
      save()
      return structuredClone(item)
    },
    update(id: string, patch: Partial<T>): T {
      const items = load()
      const index = items.findIndex((item) => item.id === id)
      if (index < 0) throw new Error('Élément introuvable')
      items[index] = { ...items[index], ...patch }
      save()
      return structuredClone(items[index])
    },
  }
}

/** Vide les caches mémoire (utilisé par les tests après un `localStorage.clear()`). */
export function resetDatabaseCache() {
  resetters.forEach((reset) => reset())
}

export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** Numéro suivant d'une séquence, ex. nextNumber('FAC-2026', [...]) → 'FAC-2026-0109'. */
export function nextNumber(prefix: string, existing: string[]): string {
  const max = existing
    .map((n) => Number(n.split('-').pop()))
    .filter(Number.isFinite)
    .reduce((a, b) => Math.max(a, b), 0)
  return `${prefix}-${String(max + 1).padStart(4, '0')}`
}
