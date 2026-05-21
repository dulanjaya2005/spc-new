// Auth
export interface User {
  id: string
  name: string
  email: string
  role: string
}

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  login: (user: User, token: string) => void
  logout: () => void
}

// Inventory
export type InventoryType = 'RAW' | 'BULK' | 'PACKET'

export interface InventoryItem {
  _id: string
  code: string
  name: string
  type: InventoryType
  quantity: number
  unit: string
  minStockAlertLevel: number
  expiryDate?: string
  costPerUnit: number
  createdAt: string
  updatedAt: string
}

export interface CreateInventoryDto {
  name: string
  type: InventoryType
  quantity: number
  unit: string
  minStockAlertLevel: number
  expiryDate?: string
  costPerUnit: number
}

// Recipe
export interface RecipeIngredient {
  rawMaterialId: string
  rawMaterialName?: string
  quantityRequired: number
  unit?: string
}

export type RecipeStatus = 'DRAFT' | 'ACTIVE'

export interface Recipe {
  _id: string
  name: string
  description?: string
  ingredients: RecipeIngredient[]
  status: RecipeStatus
  outputUnit: string
  createdAt: string
  updatedAt: string
}

export interface CreateRecipeDto {
  name: string
  description?: string
  ingredients: RecipeIngredient[]
  status: RecipeStatus
  outputUnit: string
}

// Production / Mixer
export type BatchStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED'

export interface ProductionBatch {
  _id: string
  recipeId: string
  recipeName?: string
  productionQuantity: number
  actualOutput?: number
  expiryDate?: string
  status: BatchStatus
  rawMaterialsUsed?: { materialId: string; name: string; quantity: number; unit: string }[]
  totalCost?: number
  createdAt: string
  updatedAt: string
}

export interface CreateBatchDto {
  recipeId: string
  productionQuantity: number
}

export interface CompleteBatchDto {
  actualOutput: number
  expiryDate: string
}

// Packaging
export interface PackagingJob {
  _id: string
  bulkProductId: string
  bulkProductName?: string
  packetProductId: string
  packetProductName?: string
  packetSizeGrams: number
  packetCount: number
  totalWeightUsed?: number
  costBreakdown?: { costPerPacket: number; totalCost: number }
  createdAt: string
}

export interface PackDto {
  bulkProductId: string
  packetProductId: string
  packetSizeGrams: number
  packetCount: number
}

// Alerts
export interface StockAlert {
  _id: string
  name: string
  code: string
  type: InventoryType
  quantity: number
  minStockAlertLevel: number
}

export interface AlertsData {
  lowRawMaterials: StockAlert[]
  lowFinishedProducts: StockAlert[]
  lowPackaging: StockAlert[]
}

// API Response
export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

// Dashboard stats
export interface DashboardStats {
  totalInventoryItems: number
  lowStockCount: number
  activeBatches: number
  completedBatchesToday: number
  totalProductionValue: number
  recentBatches: ProductionBatch[]
  inventoryByType: { type: string; count: number; value: number }[]
  productionTrend: { date: string; batches: number; output: number }[]
}
