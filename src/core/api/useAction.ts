import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/feedback/ToastProvider'

interface ActionOptions<R> {
  success?: string | ((result: R) => string)
  onSuccess?: (result: R) => void
}

/**
 * Exécute une action métier (création, validation…) : message de confirmation ou d'erreur,
 * puis rafraîchissement de toutes les listes (une action touche souvent plusieurs modules).
 */
export function useAction<A, R>(action: (arg: A) => Promise<R>, options: ActionOptions<R> = {}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: action,
    onSuccess: (result) => {
      void queryClient.invalidateQueries()
      const message = typeof options.success === 'function' ? options.success(result) : options.success
      if (message) toast.success(message)
      options.onSuccess?.(result)
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Action impossible'),
  })
}
