import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/styles/global.css'

const isTauri = '__TAURI_INTERNALS__' in window || '__TAURI__' in window

if (isTauri) {
  document.documentElement.classList.add('tauri-app')

  // Bloquer le menu contextuel du clic droit (sauf dans les champs de saisie)
  document.addEventListener('contextmenu', (e) => {
    const target = e.target as HTMLElement | null
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable)
    ) {
      return
    }
    e.preventDefault()
  })

  // Bloquer les raccourcis clavier navigateur (F5, Ctrl+R, Ctrl+P, Ctrl+S, Ctrl+U, zoom)
  document.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey
    const blockedKeys = ['r', 'p', 's', 'u', '+', '-', '=', '0']

    if (
      e.key === 'F5' ||
      e.key === 'F3' ||
      e.key === 'F7' ||
      (ctrl && blockedKeys.includes(e.key.toLowerCase()))
    ) {
      e.preventDefault()
    }
  })

  // Bloquer le zoom par pincement ou Ctrl + molette
  document.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
      }
    },
    { passive: false }
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)