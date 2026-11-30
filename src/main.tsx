import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import '@/styles/global.css'

// Les restrictions ci-dessous s'appliquent uniquement à l'application Tauri.
// La version web conserve intégralement le comportement normal du navigateur.
const isTauriDesktop = '__TAURI_INTERNALS__' in window

if (isTauriDesktop) {
  document.documentElement.classList.add('tauri-desktop')

  // Désactive le menu contextuel (clic droit) uniquement sur desktop.
  document.addEventListener('contextmenu', (event) => {
    event.preventDefault()
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
