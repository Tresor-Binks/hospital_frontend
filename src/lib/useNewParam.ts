import { useSearchParams } from 'react-router-dom'

/** Ouvre un formulaire de création quand l'adresse contient `?new=1` (utilisé par les actions rapides). */
export function useNewParam(): [boolean, (open: boolean) => void] {
  const [params, setParams] = useSearchParams()
  const open = params.get('new') === '1'
  const setOpen = (value: boolean) => {
    const next = new URLSearchParams(params)
    if (value) next.set('new', '1')
    else next.delete('new')
    setParams(next, { replace: true })
  }
  return [open, setOpen]
}
