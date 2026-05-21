import axiosInstance from './axiosInstance'
import type {
  CreateInventoryDto,
  CreateRecipeDto,
  CreateBatchDto,
  CompleteBatchDto,
  PackDto,
} from '@/types'

// ─── AUTH ───────────────────────────────────────────────────────────
export const authApi = {
  login: async (email: string, password: string) => {
    const { data } = await axiosInstance.post('/auth/login', { email, password })
    return data
  },
  me: async () => {
    const { data } = await axiosInstance.get('/auth/me')
    return data
  },
}

// ─── INVENTORY ───────────────────────────────────────────────────────
export const inventoryApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/inventory')
    return data
  },
  create: async (dto: CreateInventoryDto) => {
    const { data } = await axiosInstance.post('/inventory/create', dto)
    return data
  },
  getById: async (id: string) => {
    const { data } = await axiosInstance.get(`/inventory/${id}`)
    return data
  },
  update: async (id: string, dto: Partial<CreateInventoryDto>) => {
    const { data } = await axiosInstance.put(`/inventory/${id}`, dto)
    return data
  },
  delete: async (id: string) => {
    const { data } = await axiosInstance.delete(`/inventory/${id}`)
    return data
  },
}

// ─── RECIPES ─────────────────────────────────────────────────────────
export const recipesApi = {
  getAll: async () => {
    const { data } = await axiosInstance.get('/recipes')
    return data
  },
  create: async (dto: CreateRecipeDto) => {
    const { data } = await axiosInstance.post('/recipes/create', dto)
    return data
  },
  getById: async (id: string) => {
    const { data } = await axiosInstance.get(`/recipes/${id}`)
    return data
  },
  update: async (id: string, dto: Partial<CreateRecipeDto>) => {
    const { data } = await axiosInstance.put(`/recipes/${id}`, dto)
    return data
  },
}

// ─── PRODUCTION / MIXER ─────────────────────────────────────────────
export const mixerApi = {
  getBatches: async () => {
    const { data } = await axiosInstance.get('/mixer/batches')
    return data
  },
  createBatch: async (dto: CreateBatchDto) => {
    const { data } = await axiosInstance.post('/mixer/create-batch', dto)
    return data
  },
  completeBatch: async (id: string, dto: CompleteBatchDto) => {
    const { data } = await axiosInstance.put(`/mixer/complete-batch/${id}`, dto)
    return data
  },
  getBatchById: async (id: string) => {
    const { data } = await axiosInstance.get(`/mixer/batches/${id}`)
    return data
  },
}

// ─── PACKAGING ───────────────────────────────────────────────────────
export const packagingApi = {
  getJobs: async () => {
    const { data } = await axiosInstance.get('/packaging/jobs')
    return data
  },
  pack: async (dto: PackDto) => {
    const { data } = await axiosInstance.post('/packaging/pack', dto)
    return data
  },
}

// ─── ALERTS ──────────────────────────────────────────────────────────
export const alertsApi = {
  getLowStock: async () => {
    const { data } = await axiosInstance.get('/alerts/low-stock')
    return data
  },
}

// ─── DASHBOARD ───────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: async () => {
    const { data } = await axiosInstance.get('/dashboard/stats')
    return data
  },
}
