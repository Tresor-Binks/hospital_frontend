export const PASSWORD_RULES = [
  { id: 'length', label: 'Au moins 8 caractères', test: (p: string) => p.length >= 8 },
  { id: 'letter', label: 'Au moins une lettre', test: (p: string) => /[A-Za-zÀ-ÿ]/.test(p) },
  { id: 'digit', label: 'Au moins un chiffre', test: (p: string) => /\d/.test(p) },
] as const

/** Retourne un message d'erreur, ou null si le nouveau mot de passe est valide. */
export function validateNewPassword(next: string, confirm: string, previous?: string): string | null {
  const failed = PASSWORD_RULES.find((r) => !r.test(next))
  if (failed) return `Le mot de passe doit contenir : ${failed.label.toLowerCase()}.`
  if (previous !== undefined && next === previous) return 'Le nouveau mot de passe doit être différent de l’ancien.'
  if (next !== confirm) return 'La confirmation ne correspond pas au mot de passe.'
  return null
}

/** Code temporaire (sans caractères ambigus) remis à l'utilisateur par l'administrateur. */
export function generateTempCode(length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
}
