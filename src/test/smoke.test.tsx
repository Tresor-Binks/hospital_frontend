import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '@/app/App'
import { queryClient } from '@/app/queryClient'
import { resetDatabaseCache } from '@/core/api/mockDb'
import { setCurrentActor } from '@/core/auth/actor'
import { router } from '@/app/router'
import { MODULES } from '@/core/modules/registry'
import { MOCK_USERS } from '@/core/auth/mockUsers'
import { getRole } from '@/core/auth/roles'

const go = (path: string) => act(async () => { await router.navigate(path) })
const loginAs = (id: string) => localStorage.setItem('hospital.currentUserId', JSON.stringify(id))
const wait = { timeout: 5000 }

beforeEach(() => { localStorage.clear(); resetDatabaseCache(); queryClient.clear(); setCurrentActor(null) })
afterEach(() => cleanup())

describe('connexion', () => {
  it('demande le profil puis le code d’accès, refuse un mauvais code et accepte le bon', async () => {
    render(<App />)
    await go('/')
    expect(await screen.findByText(/Sélectionnez votre profil/i, undefined, wait)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Dr Marie Okemba/ }))
    const input = await screen.findByLabelText('Code d’accès')
    await userEvent.type(input, 'mauvais{enter}')
    expect(await screen.findByText(/Code incorrect/, undefined, wait)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Code d’accès'), 'admin{enter}')
    expect(await screen.findByRole('heading', { level: 1, name: /Bonjour, Dr Marie Okemba/ }, wait)).toBeInTheDocument()
  })

  it('refuse un compte désactivé', async () => {
    render(<App />)
    await go('/login')
    expect(await screen.findByRole('button', { name: /Armand Kimbembe/ }, wait)).toBeDisabled()
  })
})

describe('navigation par rôle', () => {
  for (const user of MOCK_USERS.filter((u) => u.active)) {
    it(`${getRole(user.roleId).label} : toutes les pages autorisées s'affichent`, async () => {
      loginAs(user.id)
      render(<App />)
      const role = getRole(user.roleId)
      const allowed = MODULES.filter((m) => role.permissions.includes(m.requiredPermission))
      expect(allowed.length).toBeGreaterThan(0)
      for (const module of allowed) {
        for (const item of module.navItems) {
          await go(item.path ? `${module.basePath}/${item.path}` : module.basePath)
          await screen.findByRole('heading', { level: 1 }, wait)
          expect(screen.queryByText('Accès refusé')).not.toBeInTheDocument()
          expect(screen.queryByText('Page introuvable')).not.toBeInTheDocument()
        }
      }
      // le menu ne montre que les modules autorisés
      const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
      for (const module of MODULES) {
        const visible = within(nav).queryByRole('link', { name: module.label }) !== null
        if (!role.permissions.includes(module.requiredPermission)) expect(visible).toBe(false)
      }
    })
  }

  it('affiche « Accès refusé » pour une page non autorisée', async () => {
    loginAs('u3') // réceptionniste
    render(<App />)
    await go('/facturation')
    expect(await screen.findByText('Accès refusé', undefined, wait)).toBeInTheDocument()
  })
})

describe('activation des services', () => {
  it('refuse de retirer un service ayant du travail en cours ; un service inutilisé disparaît du menu et sa route est bloquée', async () => {
    loginAs('u2') // administrateur
    render(<App />)
    await go('/administration')
    const lab = await screen.findByRole('checkbox', { name: 'Activer le module Laboratoire' }, wait)
    await userEvent.click(lab)
    expect(await screen.findByText(/examen\(s\) de laboratoire en cours/, undefined, wait)).toBeInTheDocument()
    expect(lab).toBeChecked()
    const hr = screen.getByRole('checkbox', { name: 'Activer le module Ressources humaines' })
    await userEvent.click(hr)
    await waitFor(() => expect(hr).not.toBeChecked(), wait)
    expect(screen.getByRole('checkbox', { name: 'Activer le module Administration' })).toBeDisabled()

    cleanup()
    loginAs('u1') // directeur
    render(<App />)
    await go('/ressources-humaines')
    expect(await screen.findByText('Module désactivé', undefined, wait)).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
    expect(within(nav).queryByRole('link', { name: /^Ressources humaines/ })).toBeNull()
    expect(within(nav).getByRole('link', { name: /^Imagerie/ })).toBeInTheDocument()
  })
})

describe('patients', () => {
  it('valide le formulaire, crée un patient puis l’archive après confirmation', async () => {
    loginAs('u3') // réceptionniste (patients:manage)
    render(<App />)
    await go('/patients')
    await screen.findByText('MAVOUNGOU Jean-Claude', undefined, wait)

    await userEvent.click(screen.getByRole('button', { name: /Nouveau patient/ }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    expect(await within(dialog).findByText('Le nom est obligatoire')).toBeInTheDocument()

    const inputs = dialog.querySelectorAll('input')
    await userEvent.type(inputs[0], 'Test')
    await userEvent.type(inputs[1], 'Alice')
    await userEvent.type(inputs[2], '1990-05-05')
    await userEvent.type(inputs[3], '06 000 00 00')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText('TEST Alice', undefined, wait)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Archiver Test' }))
    const confirm = await screen.findByRole('dialog')
    await userEvent.click(within(confirm).getByRole('button', { name: 'Archiver' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), wait)
  })

  it('la recherche filtre le tableau', async () => {
    loginAs('u4') // médecin (lecture seule sur patients)
    render(<App />)
    await go('/patients')
    await screen.findByText('MAVOUNGOU Jean-Claude', undefined, wait)
    expect(screen.queryByRole('button', { name: /Nouveau patient/ })).toBeNull()
    await userEvent.type(screen.getByPlaceholderText(/Nom, n° de dossier/), 'Ngoma')
    expect(screen.queryByText('MAVOUNGOU Jean-Claude')).toBeNull()
    expect(screen.getByText('NGOMA Clarisse')).toBeInTheDocument()
  })
})
