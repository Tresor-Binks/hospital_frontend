import { Badge, type BadgeTone } from './Badge'

export type StatusMap<S extends string> = Record<S, { label: string; tone: BadgeTone }>

/** Affiche un statut métier avec son libellé et sa couleur. */
export function StatusBadge<S extends string>({ status, map }: { status: S; map: StatusMap<S> }) {
  const { label, tone } = map[status]
  return <Badge tone={tone}>{label}</Badge>
}
