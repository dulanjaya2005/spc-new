import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Search, Package, AlertTriangle, Calendar } from 'lucide-react'
import { TopBar } from '@/components/layout/Sidebar'
import {
  Card, CardContent, CardHeader, CardTitle,
  Button, Input, Select, Badge, Modal,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
  Skeleton, toast
} from '@/components/ui'
import { useInventory, useCreateInventory } from '@/hooks/useApi'
import { formatDate, formatCurrency, isLowStock, isExpired, isExpiringSoon, cn } from '@/lib/utils'
import type { InventoryItem, InventoryType } from '@/types'

// ── Unit options grouped by category ──────────────────────────────────
const UNIT_OPTIONS = [
  { value: '', label: 'Select unit...' },
  // Weight
  { value: 'g',   label: 'g — Grams' },
  { value: 'kg',  label: 'kg — Kilograms' },
  { value: 'mg',  label: 'mg — Milligrams' },
  { value: 'mt',  label: 'mt — Metric Ton' },
  // Volume
  { value: 'ml',  label: 'ml — Millilitres' },
  { value: 'L',   label: 'L — Litres' },
  // Count
  { value: 'pcs', label: 'pcs — Pieces' },
  { value: 'pkt', label: 'pkt — Packets' },
  { value: 'box', label: 'box — Boxes' },
  { value: 'bag', label: 'bag — Bags' },
  { value: 'doz', label: 'doz — Dozens' },
]

const schema = z.object({
  name: z.string().min(2, 'Name is required'),
  type: z.enum(['RAW', 'BULK', 'PACKET']),
  quantity: z.coerce.number().min(0, 'Must be ≥ 0'),
  unit: z.string().min(1, 'Unit is required'),
  minStockAlertLevel: z.coerce.number().min(0),
  costPerUnit: z.coerce.number().min(0),
  expiryDate: z.string().optional(),
})
type FormData = z.infer<typeof schema>

const typeCodePrefix: Record<InventoryType, string> = {
  RAW: 'RAW-',
  BULK: 'BLK-',
  PACKET: 'PKT-',
}

const InventoryTypeBadge = ({ type }: { type: string }) => {
  const upper = (type ?? '').toUpperCase() as InventoryType
  const map: Record<string, 'raw' | 'bulk' | 'packet'> = {
    RAW: 'raw', BULK: 'bulk', PACKET: 'packet',
  }
  const prefix: Record<string, string> = {
    RAW: 'RAW', BULK: 'BLK', PACKET: 'PKT',
  }
  return (
    <Badge variant={map[upper] ?? 'default'}>
      {prefix[upper] ?? type ?? '—'}
    </Badge>
  )
}

export const Inventory = () => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('ALL')

  const { data, isLoading } = useInventory()
  const createMut = useCreateInventory()

  const items: InventoryItem[] = data?.data ?? data ?? []

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.code.toLowerCase().includes(search.toLowerCase())
      const matchType = typeFilter === 'ALL' || item.type === typeFilter
      return matchSearch && matchType
    })
  }, [items, search, typeFilter])

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'RAW', unit: '' },
  })

  const onSubmit = async (data: FormData) => {
    try {
      await createMut.mutateAsync(data)
      toast.success('Item added', `${data.name} added to inventory`)
      reset()
      setOpen(false)
    } catch {
      toast.error('Failed to add item')
    }
  }

  const lowCount = items.filter((i) => isLowStock(i.quantity, i.minStockAlertLevel)).length
  const expiredCount = items.filter((i) => isExpired(i.expiryDate)).length

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Inventory" subtitle="Track raw materials, bulk, and packets" />

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Items', value: items.length, color: 'text-foreground' },
            { label: 'Low Stock', value: lowCount, color: lowCount > 0 ? 'text-destructive' : 'text-brand-500' },
            { label: 'Expired', value: expiredCount, color: expiredCount > 0 ? 'text-orange-500' : 'text-brand-500' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <div className="p-4 text-center glass-card rounded-xl">
                <p className={`font-display font-bold text-2xl ${s.color}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CardTitle>Stock Items</CardTitle>
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  placeholder="Search by name or code..."
                  icon={<Search className="w-4 h-4" />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-56"
                />
                <Select
                  options={[
                    { value: 'ALL', label: 'All Types' },
                    { value: 'RAW', label: 'Raw Material' },
                    { value: 'BULK', label: 'Bulk' },
                    { value: 'PACKET', label: 'Packet' },
                  ]}
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-36"
                />
                <Button onClick={() => setOpen(true)} size="sm">
                  <Plus className="w-4 h-4" /> Add Item
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="w-full h-12" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <Package className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No items found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Unit Cost</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((item) => {
                    const low = isLowStock(item.quantity, item.minStockAlertLevel)
                    const expired = isExpired(item.expiryDate)
                    const expiringSoon = isExpiringSoon(item.expiryDate)
                    return (
                      <TableRow key={item._id} className={cn(low && 'bg-red-50/50 dark:bg-red-950/20')}>
                        <TableCell><span className="font-mono text-xs text-muted-foreground">{item.code}</span></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {low && <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />}
                            <span className="text-sm font-medium">{item.name}</span>
                          </div>
                        </TableCell>
                        <TableCell><InventoryTypeBadge type={item.type} /></TableCell>
                        <TableCell>
                          <span className={cn('font-mono text-sm font-semibold', low && 'text-destructive')}>
                            {item.quantity} {item.unit}
                          </span>
                          {low && <span className="ml-1.5 text-xs text-muted-foreground">(min: {item.minStockAlertLevel})</span>}
                        </TableCell>
                        <TableCell className="font-mono text-sm">{formatCurrency(item.costPerUnit)}</TableCell>
                        <TableCell>
                          {item.expiryDate ? (
                            <div className="flex items-center gap-1.5">
                              <Calendar className={cn('w-3.5 h-3.5', expired ? 'text-destructive' : expiringSoon ? 'text-amber-500' : 'text-muted-foreground')} />
                              <span className={cn('text-sm', expired ? 'text-destructive font-semibold' : expiringSoon ? 'text-amber-600' : 'text-muted-foreground')}>
                                {formatDate(item.expiryDate)}
                              </span>
                            </div>
                          ) : <span className="text-sm text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          {expired ? <Badge variant="destructive">Expired</Badge>
                            : expiringSoon ? <Badge variant="warning">Exp. Soon</Badge>
                            : low ? <Badge variant="low">Low Stock</Badge>
                            : <Badge variant="active">OK</Badge>}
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

      <Modal open={open} onClose={() => setOpen(false)} title="Add Inventory Item" size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Item Name" placeholder="e.g. Wheat Flour" error={errors.name?.message} {...register('name')} />
            <Select
              label="Type"
              options={[
                { value: 'RAW', label: 'RAW — Raw Material' },
                { value: 'BULK', label: 'BLK — Bulk Product' },
                { value: 'PACKET', label: 'PKT — Packet' },
              ]}
              error={errors.type?.message}
              {...register('type')}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Quantity" type="number" placeholder="0" error={errors.quantity?.message} {...register('quantity')} />
            {/* ── Unit DROPDOWN ── */}
            <Select
              label="Unit"
              options={UNIT_OPTIONS}
              error={errors.unit?.message}
              {...register('unit')}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Min Stock Alert Level" type="number" placeholder="10" error={errors.minStockAlertLevel?.message} {...register('minStockAlertLevel')} />
            <Input label="Cost Per Unit (Rs.)" type="number" step="0.01" placeholder="0.00" error={errors.costPerUnit?.message} {...register('costPerUnit')} />
          </div>
          <Input label="Expiry Date (optional)" type="date" error={errors.expiryDate?.message} {...register('expiryDate')} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={createMut.isPending}>Add to Inventory</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
