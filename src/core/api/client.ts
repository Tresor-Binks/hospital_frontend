// Point d'accès réseau unique. Aujourd'hui les services lisent des données fictives ;
// à l'intégration de Django, ils appelleront `http` (le corps des services change, pas les pages).

export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

/** Client HTTP prévu pour l'API Django REST Framework (non utilisé en mode fictif). */
export async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  })
  if (!response.ok) throw new ApiError(`Erreur ${response.status}`, response.status)
  return (await response.json()) as T
}

/** Simule la latence réseau des services fictifs. */
export function simulateLatency<T>(value: T, ms = 350): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms))
}

/** Persistance locale utilisée UNIQUEMENT par les services fictifs. */
export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
export function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* stockage indisponible : on ignore */
  }
}
