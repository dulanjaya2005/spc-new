import { useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Plus, Trash2, FlaskConical, Search } from 'lucide-react'
import { TopBar } from '@/components/layout/Sidebar'
import {
  Card, CardContent, CardHeader, CardTitle,
  Button, Input, Select, Badge, Modal,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
  Skeleton, toast
} from '@/components/ui'
import { useRecipes, useCreateRecipe, useInventory } from '@/hooks/useApi'
import { formatDate } from '@/lib/utils'
import type { Recipe, InventoryItem } from '@/types'

const schema = z.object({
  name: z.string().min(2, 'Recipe name required'),
  description: z.string().optional(),
  outputUnit: z.string().min(1, 'Output unit required'),
  status: z.enum(['DRAFT', 'ACTIVE']),
  ingredients: z.array(z.object({
    rawMaterialId: z.string().min(1, 'Select material'),
    quantityRequired: z.coerce.number().min(0.01, 'Must be > 0'),
  })).min(1, 'Add at least one ingredient'),
})
type FormData = z.infer<typeof schema>

const RecipeCard = ({ recipe }: { recipe: Recipe }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.97 }}
    animate={{ opacity: 1, scale: 1 }}
    className="glass-card rounded-xl p-5 hover:shadow-xl transition-all duration-300"
  >
    <div className="flex items-start justify-between mb-3">
      <div>
        <h3 className="font-display font-semibold text-base">{recipe.name}</h3>
        {recipe.description && (
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{recipe.description}</p>
        )}
      </div>
      <Badge variant={recipe.status === 'ACTIVE' ? 'active' : 'draft'}>
        {recipe.status}
      </Badge>
    </div>
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{recipe.ingredients.length} ingredients</span>
        <span>Output: {recipe.outputUnit}</span>
      </div>
      <div className="flex flex-wrap gap-1">
        {recipe.ingredients.slice(0, 3).map((ing, i) => (
          <span key={i} className="text-xs bg-muted px-2 py-0.5 rounded-full">
            {ing.rawMaterialName ?? ing.rawMaterialId} × {ing.quantityRequired}
          </span>
        ))}
        {recipe.ingredients.length > 3 && (
          <span className="text-xs text-muted-foreground">+{recipe.ingredients.length - 3} more</span>
        )}
      </div>
    </div>
    <div className="mt-3 pt-3 border-t border-border/40">
      <span className="text-xs text-muted-foreground">{formatDate(recipe.createdAt)}</span>
    </div>
  </motion.div>
)

export const Recipes = () => {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<'grid' | 'table'>('grid')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useRecipes()
  const { data: invData } = useInventory()
  const createMut = useCreateRecipe()

  const recipes: Recipe[] = data?.data ?? data ?? []
  const rawMaterials: InventoryItem[] = (invData?.data ?? invData ?? []).filter(
    (i: InventoryItem) => i.type === 'RAW'
  )

  const filtered = recipes.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  )

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      status: 'DRAFT',
      ingredients: [{ rawMaterialId: '', quantityRequired: 1 }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'ingredients' })

  const onSubmit = async (data: FormData) => {
    try {
      await createMut.mutateAsync(data)
      toast.success('Recipe created', data.name)
      reset()
      setOpen(false)
    } catch {
      toast.error('Failed to create recipe')
    }
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Recipes" subtitle="Manage finished product formulas" />

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        {/* Controls */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <Input
            placeholder="Search recipes..."
            icon={<Search className="w-4 h-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-border overflow-hidden">
              {(['grid', 'table'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    view === v ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <Button onClick={() => setOpen(true)} size="sm">
              <Plus className="w-4 h-4" />
              New Recipe
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground">
            <FlaskConical className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No recipes found</p>
          </div>
        ) : view === 'grid' ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((r) => <RecipeCard key={r._id} recipe={r} />)}
          </div>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Ingredients</TableHead>
                    <TableHead>Output Unit</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow key={r._id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {r.ingredients.length} items
                      </TableCell>
                      <TableCell className="text-sm">{r.outputUnit}</TableCell>
                      <TableCell>
                        <Badge variant={r.status === 'ACTIVE' ? 'active' : 'draft'}>{r.status}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{formatDate(r.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create recipe modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Recipe"
        description="Define a finished product formula with ingredients"
        size="xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Recipe Name"
              placeholder="e.g. Chocolate Cake Mix"
              error={errors.name?.message}
              {...register('name')}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Output Unit"
                placeholder="kg, L, batch..."
                error={errors.outputUnit?.message}
                {...register('outputUnit')}
              />
              <Select
                label="Status"
                options={[
                  { value: 'DRAFT', label: 'DRAFT' },
                  { value: 'ACTIVE', label: 'ACTIVE' },
                ]}
                {...register('status')}
              />
            </div>
          </div>

          <Input
            label="Description (optional)"
            placeholder="Brief description of this product..."
            {...register('description')}
          />

          {/* Ingredients */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium">Ingredients</label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => append({ rawMaterialId: '', quantityRequired: 1 })}
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </Button>
            </div>
            {errors.ingredients?.root && (
              <p className="text-xs text-destructive mb-2">{errors.ingredients.root.message}</p>
            )}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-2 items-start">
                  <div className="flex-1">
                    <select
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      {...register(`ingredients.${index}.rawMaterialId`)}
                    >
                      <option value="">Select raw material…</option>
                      {rawMaterials.map((m) => (
                        <option key={m._id} value={m._id}>
                          {m.name} ({m.code}) — {m.quantity} {m.unit} available
                        </option>
                      ))}
                    </select>
                    {errors.ingredients?.[index]?.rawMaterialId && (
                      <p className="text-xs text-destructive mt-0.5">
                        {errors.ingredients[index]?.rawMaterialId?.message}
                      </p>
                    )}
                  </div>
                  <div className="w-28">
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="Qty"
                      error={errors.ingredients?.[index]?.quantityRequired?.message}
                      {...register(`ingredients.${index}.quantityRequired`)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    className="mt-0 text-destructive hover:bg-destructive/10 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" loading={createMut.isPending}>
              Save Recipe
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
