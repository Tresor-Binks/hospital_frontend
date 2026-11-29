import { useEffect, useState, type RefObject } from 'react'

/** Suit une media query CSS (ex. '(max-width: 959px)'). Sans matchMedia (tests), retourne false. */
export function useMediaQuery(query: string): boolean {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false)
  const [matches, setMatches] = useState(get)
  useEffect(() => {
    if (!window.matchMedia) return
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])
  return matches
}

/** Appelle `onAway` quand on clique en dehors de l'élément ou qu'on appuie sur Échap. */
export function useClickAway(ref: RefObject<HTMLElement | null>, onAway: () => void, active = true) {
  useEffect(() => {
    if (!active) return
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onAway() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onAway() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [ref, onAway, active])
}
