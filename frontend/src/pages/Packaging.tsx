import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Plus, Box, Calculator } from 'lucide-react'
import { TopBar } from '@/components/layout/Sidebar'
import {
  Card, CardContent, CardHeader, CardTitle,
  Button, Input, Select, Modal,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
  Skeleton, toast
} from '@/components/ui'
import { usePackagingJobs, usePack, useInventory } from '@/hooks/useApi'
import { formatDate, formatCurrency } from '@/lib/utils'
import type { PackagingJob, InventoryItem } from '@/types'

const schema = z.object({
  bulkProductId: z.string().min(1, 'Select bulk product'),
  packetProductId: z.string().min(1, 'Select packet product'),
  packetSizeGrams: z.coerce.number().min(1, 'Must be > 0'),
  packetCount: z.coerce.number().int().min(1, 'Must be at least 1'),
})
type FormData = z.infer<typeof schema>

export const Packaging = () => {
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<{ totalWeight: number; totalCost: number } | null>(null)

  const { data, isLoading } = usePackagingJobs()
  const { data: invData } = useInventory()
  const packMut = usePack()

  const jobs: PackagingJob[] = data?.data ?? data ?? []
  const inventory: InventoryItem[] = invData?.data ?? invData ?? []

  const bulkProducts = inventory.filter((i) => i.type === 'BULK')
  const packetProducts = inventory.filter((i) => i.type === 'PACKET')

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const watchedBulkId = watch('bulkProductId')
  const watchedPacketSize = watch('packetSizeGrams')
  const watchedPacketCount = watch('packetCount')

  // Live cost calculation
  const calcPreview = () => {
    const bulk = bulkProducts.find((b) => b._id === watchedBulkId)
    const size = Number(watchedPacketSize) || 0
    const count = Number(watchedPacketCount) || 0
    if (bulk && size > 0 && count > 0) {
      const totalWeight = (size * count) / 1000 // grams to kg
      const totalCost = totalWeight * bulk.costPerUnit
      setPreview({ totalWeight, totalCost })
    } else {
      setPreview(null)
    }
  }

  const onSubmit = async (data: FormData) => {
    try {
      await packMut.mutateAsync(data)
      toast.success('Packaging complete', `Created ${data.packetCount} packets`)
      reset()
      setPreview(null)
      setOpen(false)
    } catch {
      toast.error('Packaging failed', 'Check bulk stock levels')
    }
  }

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Packaging" subtitle="Convert bulk products into packets" />

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Jobs', value: jobs.length },
            { label: 'Bulk Products', value: bulkProducts.length },
            { label: 'Packet Products', value: packetProducts.length },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-display font-bold text-2xl">{s.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Packaging Jobs</CardTitle>
              <Button onClick={() => setOpen(true)} size="sm">
                <Plus className="w-4 h-4" />
                New Job
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <Box className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No packaging jobs yet</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bulk Product</TableHead>
                    <TableHead>Packet Product</TableHead>
                    <TableHead>Packet Size</TableHead>
                    <TableHead>Packets</TableHead>
                    <TableHead>Total Weight</TableHead>
                    <TableHead>Total Cost</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...jobs].reverse().map((job) => (
                    <TableRow key={job._id}>
                      <TableCell className="font-medium text-sm">
                        {job.bulkProductName ?? job.bulkProductId}
                      </TableCell>
                      <TableCell className="text-sm">
                        {job.packetProductName ?? job.packetProductId}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{job.packetSizeGrams}g</TableCell>
                      <TableCell className="font-mono text-sm">{job.packetCount}</TableCell>
                      <TableCell className="font-mono text-sm">
                        {job.totalWeightUsed != null
                          ? `${job.totalWeightUsed.toFixed(2)} kg`
                          : '—'}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {job.costBreakdown ? formatCurrency(job.costBreakdown.totalCost) : '—'}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(job.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* New packaging modal */}
      <Modal
        open={open}
        onClose={() => { setOpen(false); setPreview(null) }}
        title="New Packaging Job"
        description="Convert bulk product into packets"
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} onChange={calcPreview} className="space-y-4">
          <Select
            label="Bulk Product (source)"
            options={[
              { value: '', label: 'Select bulk product…' },
              ...bulkProducts.map((b) => ({
                value: b._id,
                label: `${b.name} — ${b.quantity} ${b.unit} available`,
              })),
            ]}
            error={errors.bulkProductId?.message}
            {...register('bulkProductId')}
          />

          <Select
            label="Packet Product (destination)"
            options={[
              { value: '', label: 'Select packet product…' },
              ...packetProducts.map((p) => ({
                value: p._id,
                label: `${p.name} (${p.code})`,
              })),
            ]}
            error={errors.packetProductId?.message}
            {...register('packetProductId')}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Packet Size (grams)"
              type="number"
              placeholder="e.g. 500"
              error={errors.packetSizeGrams?.message}
              {...register('packetSizeGrams')}
            />
            <Input
              label="Number of Packets"
              type="number"
              placeholder="e.g. 100"
              error={errors.packetCount?.message}
              {...register('packetCount')}
            />
          </div>

          {/* Live cost preview */}
          {preview && (
            <div className="rounded-lg p-4 bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800">
              <div className="flex items-center gap-2 font-semibold text-sm mb-2">
                <Calculator className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <span className="text-brand-700 dark:text-brand-300">Cost Breakdown</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Total Weight</p>
                  <p className="font-mono font-semibold">{preview.totalWeight.toFixed(3)} kg</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Estimated Cost</p>
                  <p className="font-mono font-semibold text-brand-700 dark:text-brand-300">
                    {formatCurrency(preview.totalCost)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" loading={packMut.isPending}>
              Create Packets
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
