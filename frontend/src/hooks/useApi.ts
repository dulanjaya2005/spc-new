import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  inventoryApi,
  recipesApi,
  mixerApi,
  packagingApi,
  alertsApi,
  dashboardApi,
} from '@/api/services'
import type {
  CreateInventoryDto,
  CreateRecipeDto,
  CreateBatchDto,
  CompleteBatchDto,
  PackDto,
} from '@/types'

// ─── INVENTORY ───────────────────────────────────────────────────────
export const useInventory = () =>
  useQuery({
    queryKey: ['inventory'],
    queryFn: inventoryApi.getAll,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  })

export const useCreateInventory = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateInventoryDto) => inventoryApi.create(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory'] }),
  })
}

// ─── RECIPES ─────────────────────────────────────────────────────────
export const useRecipes = () =>
  useQuery({
    queryKey: ['recipes'],
    queryFn: recipesApi.getAll,
    refetchOnWindowFocus: true,
    staleTime: 60_000,
  })

export const useCreateRecipe = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateRecipeDto) => recipesApi.create(dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recipes'] }),
  })
}

// ─── PRODUCTION ──────────────────────────────────────────────────────
export const useBatches = () =>
  useQuery({
    queryKey: ['batches'],
    queryFn: mixerApi.getBatches,
    refetchOnWindowFocus: true,
    staleTime: 15_000,
  })

export const useCreateBatch = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: CreateBatchDto) => mixerApi.createBatch(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['batches'] })
      qc.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

export const useCompleteBatch = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: CompleteBatchDto }) =>
      mixerApi.completeBatch(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['batches'] })
      qc.invalidateQueries({ queryKey: ['inventory'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

// ─── PACKAGING ───────────────────────────────────────────────────────
export const usePackagingJobs = () =>
  useQuery({
    queryKey: ['packaging'],
    queryFn: packagingApi.getJobs,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  })

export const usePack = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: PackDto) => packagingApi.pack(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['packaging'] })
      qc.invalidateQueries({ queryKey: ['inventory'] })
    },
  })
}

// ─── ALERTS ──────────────────────────────────────────────────────────
export const useAlerts = () =>
  useQuery({
    queryKey: ['alerts'],
    queryFn: alertsApi.getLowStock,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
    staleTime: 30_000,
  })

// ─── DASHBOARD ───────────────────────────────────────────────────────
export const useDashboard = () =>
  useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.getStats,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  })
