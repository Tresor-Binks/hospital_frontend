import { Suspense } from 'react'
import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/core/auth/AuthContext'
import { ModulesProvider } from '@/core/modules/ModulesContext'
import { Loader } from '@/components/feedback/Loader'
import { ToastProvider } from '@/components/feedback/ToastProvider'
import { ThemeProvider } from './ThemeProvider'
import { queryClient } from './queryClient'
import { router } from './router'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <ModulesProvider>
              <Suspense fallback={<Loader />}>
                <RouterProvider router={router} />
              </Suspense>
            </ModulesProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
