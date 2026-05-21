import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Plus, Factory, CheckCircle, Clock, AlertCircle, Calculator } from 'lucide-react'
import { TopBar } from '@/components/layout/Sidebar'
import {
  Card, CardContent, CardHeader, CardTitle,
  Button, Input, Select, Badge, Modal,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
  Skeleton, toast
} from '@/components/ui'
import { useBatches, useCreateBatch, useCompleteBatch, useRecipes, useInventory } from '@/hooks/useApi'
import { formatDate, formatCurrency, cn } from '@/lib/utils'
import type { ProductionBatch, Recipe, InventoryItem } from '@/types'

const createSchema = z.object({
  recipeId: z.string().min(1, 'Select a recipe'),
  productionQuantity: z.coerce.number().min(1, 'Must be at least 1'),
})

const completeSchema = z.object({
  actualOutput: z.coerce.number().min(0.01, 'Enter actual output'),
  expiryDate: z.string().min(1, 'Expiry date required'),
})

type CreateForm = z.infer<typeof createSchema>
type CompleteForm = z.infer<typeof completeSchema>

const statusConfig: Record<string, { icon: React.ElementType; color: string; badgeVariant: string }> = {
  PENDING: { icon: Clock, color: 'text-amber-500', badgeVariant: 'warning' },
  IN_PROGRESS: { icon: Factory, color: 'text-blue-500', badgeVariant: 'default' },
  COMPLETED: { icon: CheckCircle, color: 'text-brand-500', badgeVariant: 'active' },
  FAILED: { icon: AlertCircle, color: 'text-destructive', badgeVariant: 'destructive' },
}

export const Production = () => {
  const [createOpen, setCreateOpen] = useState(false)
  const [completeOpen, setCompleteOpen] = useState<string | null>(null)
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null)
  const [qty, setQty] = useState(0)

  const { data, isLoading } = useBatches()
  const { data: recipesData } = useRecipes()
  const { data: invData } = useInventory()
  const createMut = useCreateBatch()
  const completeMut = useCompleteBatch()

  const batches: ProductionBatch[] = data?.data ?? data ?? []
  const recipes: Recipe[] = recipesData?.data ?? recipesData ?? []
  const inventory: InventoryItem[] = invData?.data ?? invData ?? []

  // Check if there's sufficient stock for the selected recipe
  const checkSufficientStock = (recipe: Recipe | null, quantity: number) => {
    if (!recipe || quantity <= 0) return { ok: true, issues: [] }
    const issues: string[] = []
    for (const ing of recipe.ingredients) {
      const material = inventory.find((i) => i._id === ing.rawMaterialId)
      const required = ing.quantityRequired * quantity
      if (!material) {
        issues.push(`Material ${ing.rawMaterialId} not found`)
      } else if (material.quantity < required) {
        issues.push(
          `${material.name}: need ${required} ${material.unit}, have ${material.quantity}`
        )
      }
    }
    return { ok: issues.length === 0, issues }
  }

  const stockCheck = checkSufficientStock(selectedRecipe, qty)

  const {
    register: regCreate,
    handleSubmit: handleCreate,
    reset: resetCreate,
    watch: watchCreate,
    formState: { errors: createErrors },
  } = useForm<CreateForm>({ resolver: zodResolver(createSchema) })

  const {
    register: regComplete,
    handleSubmit: handleComplete,
    reset: resetComplete,
    formState: { errors: completeErrors },
  } = useForm<CompleteForm>({ resolver: zodResolver(completeSchema) })

  const watchedRecipeId = watchCreate('recipeId')
  const watchedQty = watchCreate('productionQuantity')

  // Update selected recipe for stock check
  const watchRecipeChange = () => {
    const r = recipes.find((r) => r._id === watchedRecipeId) ?? null
    setSelectedRecipe(r)
    setQty(Number(watchedQty) || 0)
  }

  const onCreateSubmit = async (data: CreateForm) => {
    if (!stockCheck.ok) {
      toast.error('Insufficient stock', stockCheck.issues[0])
      return
    }
    try {
      await createMut.mutateAsync(data)
      toast.success('Batch created', 'Production batch started')
      resetCreate()
      setCreateOpen(false)
    } catch {
      toast.error('Failed to create batch')
    }
  }

  const onCompleteSubmit = async (data: CompleteForm) => {
    if (!completeOpen) return
    try {
      await completeMut.mutateAsync({ id: completeOpen, dto: data })
      toast.success('Batch completed', `Output: ${data.actualOutput} units`)
      resetComplete()
      setCompleteOpen(null)
    } catch {
      toast.error('Failed to complete batch')
    }
  }

  const pending = batches.filter((b) => b.status === 'PENDING').length
  const inProgress = batches.filter((b) => b.status === 'IN_PROGRESS').length
  const completed = batches.filter((b) => b.status === 'COMPLETED').length

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Production" subtitle="Manage mixer batches and output" />

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Pending', value: pending, color: 'text-amber-500' },
            { label: 'In Progress', value: inProgress, color: 'text-blue-500' },
            { label: 'Completed', value: completed, color: 'text-brand-500' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className={`font-display font-bold text-2xl ${s.color}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Batches table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Production Batches</CardTitle>
              <Button onClick={() => setCreateOpen(true)} size="sm">
                <Plus className="w-4 h-4" />
                New Batch
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : batches.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <Factory className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No batches yet</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recipe</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Actual Output</TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...batches].reverse().map((batch) => {
                    const sc = statusConfig[batch.status] ?? statusConfig.PENDING
                    const StatusIcon = sc.icon
                    return (
                      <TableRow key={batch._id}>
                        <TableCell className="font-medium text-sm">
                          {batch.recipeName ?? 'Batch'}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {batch.productionQuantity}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {batch.actualOutput != null ? batch.actualOutput : '—'}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {batch.totalCost != null ? formatCurrency(batch.totalCost) : '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <StatusIcon className={cn('w-3.5 h-3.5', sc.color)} />
                            <Badge variant={(sc.badgeVariant as 'warning' | 'default' | 'active' | 'destructive')}>
                              {batch.status}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(batch.createdAt)}
                        </TableCell>
                        <TableCell>
                          {(batch.status === 'PENDING' || batch.status === 'IN_PROGRESS') && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setCompleteOpen(batch._id)}
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              Complete
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create batch modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Production Batch"
        description="Start a new mixer batch based on a recipe"
        size="lg"
      >
        <form onSubmit={handleCreate(onCreateSubmit)} onChange={watchRecipeChange} className="space-y-4">
          <Select
            label="Recipe"
            options={[
              { value: '', label: 'Select a recipe…' },
              ...recipes.filter((r) => r.status === 'ACTIVE').map((r) => ({
                value: r._id,
                label: r.name,
              })),
            ]}
            error={createErrors.recipeId?.message}
            {...regCreate('recipeId')}
          />

          <Input
            label="Production Quantity"
            type="number"
            placeholder="e.g. 100"
            error={createErrors.productionQuantity?.message}
            {...regCreate('productionQuantity')}
          />

          {/* Stock check */}
          {selectedRecipe && qty > 0 && (
            <div className={cn(
              'rounded-lg p-3 text-sm',
              stockCheck.ok
                ? 'bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800'
                : 'bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800'
            )}>
              <div className="flex items-center gap-2 font-semibold mb-1">
                <Calculator className="w-4 h-4" />
                Stock Check — {selectedRecipe.name}
              </div>
              {stockCheck.ok ? (
                <p className="text-brand-700 dark:text-brand-400 text-xs">
                  ✓ Sufficient stock available for {qty} units
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {stockCheck.issues.map((issue, i) => (
                    <li key={i} className="text-xs text-destructive">• {issue}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              loading={createMut.isPending}
              disabled={!stockCheck.ok && !!selectedRecipe && qty > 0}
            >
              Start Batch
            </Button>
          </div>
        </form>
      </Modal>

      {/* Complete batch modal */}
      <Modal
        open={!!completeOpen}
        onClose={() => setCompleteOpen(null)}
        title="Complete Batch"
        description="Enter the actual output and expiry date"
        size="sm"
      >
        <form onSubmit={handleComplete(onCompleteSubmit)} className="space-y-4">
          <Input
            label="Actual Output (units)"
            type="number"
            step="0.01"
            placeholder="e.g. 98.5"
            error={completeErrors.actualOutput?.message}
            {...regComplete('actualOutput')}
          />
          <Input
            label="Expiry Date"
            type="date"
            error={completeErrors.expiryDate?.message}
            {...regComplete('expiryDate')}
          />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setCompleteOpen(null)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" loading={completeMut.isPending}>
              Complete Batch
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
