import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

interface CrudService {
  getAll: (params?: any) => Promise<{ data: any }>
  create: (data: any) => Promise<{ data: any }>
  update: (id: string, data: any) => Promise<{ data: any }>
  delete?: (id: string) => Promise<{ data: any }>
}

const errMsg = (e: any, fallback: string) => e?.response?.data?.detail || fallback

/**
 * Generic React Query CRUD wrapper for a resource backed by one of our API services.
 * Returns the list query plus create/update/remove mutations that auto-refresh the list.
 */
export function useResource<T = any>(key: string, service: CrudService) {
  const qc = useQueryClient()
  const invalidate = () => qc.invalidateQueries({ queryKey: [key] })

  const query = useQuery<T[]>({
    queryKey: [key],
    queryFn: async () => (await service.getAll()).data,
  })

  const create = useMutation({
    mutationFn: (data: any) => service.create(data),
    onSuccess: () => { invalidate(); toast.success('Created') },
    onError: (e: any) => toast.error(errMsg(e, 'Create failed')),
  })

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => service.update(id, data),
    onSuccess: () => { invalidate(); toast.success('Updated') },
    onError: (e: any) => toast.error(errMsg(e, 'Update failed')),
  })

  const remove = useMutation({
    mutationFn: (id: string) => service.delete!(id),
    onSuccess: () => { invalidate(); toast.success('Deleted') },
    onError: (e: any) => toast.error(errMsg(e, 'Delete failed')),
  })

  return { query, create, update, remove }
}
