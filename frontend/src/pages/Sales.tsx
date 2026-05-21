import { useState, useMemo, useRef } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Plus, Trash2, ShoppingCart, Search, Receipt, CreditCard, Banknote, CheckCircle, RotateCcw, Printer } from 'lucide-react'
import { TopBar } from '@/components/layout/Sidebar'
import {
  Card, CardContent, CardHeader, CardTitle,
  Button, Input, Select, Badge, Modal,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
  Skeleton, toast
} from '@/components/ui'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axiosInstance from '@/api/axiosInstance'
import { formatDate, formatCurrency, cn } from '@/lib/utils'
import { ThermalReceipt } from '@/components/ThermalReceipt'
import type { InventoryItem } from '@/types'

// ── Types ─────────────────────────────────────────────────────────────
interface SaleItem {
  _id?: string
  code: string
  name: string
  sellingPrice: number
  saleQty: number
}

interface Sale {
  _id: string
  invoiceNo: number
  cart: SaleItem[]
  customer: { id: string | null; name: string; mobile: string }
  imei?: string
  discount: number
  total: number
  finalTotal: number
  paymentMethod: string
  status: 'completed' | 'pending' | 'returned'
  user?: { firstName: string }
  createdAt: string
}

// ── Schema ─────────────────────────────────────────────────────────────
const saleSchema = z.object({
  customerName: z.string().optional(),
  customerMobile: z.string().optional(),
  imei: z.string().optional(),
  discount: z.coerce.number().min(0).max(100).default(0),
  paymentMethod: z.enum(['cash', 'credit', 'card']),
  cart: z.array(z.object({
    code: z.string().min(1),
    name: z.string().min(1),
    sellingPrice: z.coerce.number().min(0),
    saleQty: z.coerce.number().min(1),
  })).min(1, 'Add at least one item'),
})
type SaleForm = z.infer<typeof saleSchema>

const statusConfig: Record<string, { label: string; variant: string }> = {
  completed: { label: 'Completed',     variant: 'active' },
  pending:   { label: 'Credit Pending', variant: 'warning' },
  returned:  { label: 'Returned',       variant: 'secondary' },
}

// ── API hooks ──────────────────────────────────────────────────────────
const useSales = () => useQuery({
  queryKey: ['sales'],
  queryFn: async () => { const { data } = await axiosInstance.get('/sales'); return data },
  staleTime: 15_000,
})

const useCreateSale = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: object) => axiosInstance.post('/sales/create', dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sales'] }),
  })
}

const useMarkAsPaid = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, paymentMethod }: { id: string; paymentMethod: string }) =>
      axiosInstance.post(`/sales/mark-as-paid/${id}`, { paymentMethod }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sales'] }),
  })
}

const useReturnSale = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { id: string; qty: number }[] }) =>
      axiosInstance.post(`/sales/return/${id}`, { data }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sales'] }),
  })
}

const usePacketInventory = () => useQuery({
  queryKey: ['inventory-packets'],
  queryFn: async () => { const { data } = await axiosInstance.get('/inventory'); return data },
  staleTime: 30_000,
})

// ── Component ──────────────────────────────────────────────────────────
export const Sales = () => {
  const [createOpen, setCreateOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState<Sale | null>(null)
  const [paidOpen, setPaidOpen] = useState<Sale | null>(null)
  const [printSale, setPrintSale] = useState<Sale | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [productSearch, setProductSearch] = useState('')
  const [returnQtys, setReturnQtys] = useState<Record<string, number>>({})

  const receiptRef = useRef<HTMLDivElement>(null)

  const { data: salesData, isLoading } = useSales()
  const { data: invData } = usePacketInventory()
  const createMut = useCreateSale()
  const markPaidMut = useMarkAsPaid()
  const returnMut = useReturnSale()

  const sales: Sale[] = salesData?.data ?? salesData ?? []
  const allInventory: InventoryItem[] = invData?.data ?? invData ?? []
  const packets = allInventory.filter((i) => i.type === 'PACKET' && i.quantity > 0)

  const filtered = useMemo(() => {
    return sales.filter((s) => {
      const matchSearch =
        String(s.invoiceNo).includes(search) ||
        s.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.customer?.mobile?.includes(search)
      const matchStatus = statusFilter === 'ALL' || s.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [sales, search, statusFilter])

  // Stats
  const totalSales = sales.reduce((a, s) => a + (s.status !== 'returned' ? s.finalTotal : 0), 0)
  const pendingCount = sales.filter((s) => s.status === 'pending').length
  const todaySales = sales.filter((s) => new Date(s.createdAt).toDateString() === new Date().toDateString()).length

  // Form
  const { register, handleSubmit, control, watch, reset, setValue, formState: { errors } } = useForm<SaleForm>({
    resolver: zodResolver(saleSchema),
    defaultValues: { paymentMethod: 'cash', discount: 0, cart: [] },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'cart' })

  const watchCart = watch('cart')
  const watchDiscount = watch('discount')
  const subtotal = watchCart.reduce((a, i) => a + (Number(i.sellingPrice) * Number(i.saleQty) || 0), 0)
  const discountAmt = subtotal * (Number(watchDiscount) / 100)
  const finalTotal = subtotal - discountAmt

  const addProduct = (item: InventoryItem) => {
    const existing = watchCart.findIndex((c) => c.code === item.code)
    if (existing >= 0) {
      setValue(`cart.${existing}.saleQty`, watchCart[existing].saleQty + 1)
    } else {
      append({ code: item.code, name: item.name, sellingPrice: item.costPerUnit, saleQty: 1 })
    }
    setProductSearch('')
  }

  const onSubmit = async (data: SaleForm) => {
    try {
      const payload = {
        cart: data.cart,
        customer: data.customerName && data.customerMobile
          ? { name: data.customerName, mobile: data.customerMobile }
          : null,
        imei: data.imei,
        discount: data.discount,
        total: subtotal,
        finalTotal,
        paymentMethod: data.paymentMethod,
      }
      const res = await createMut.mutateAsync(payload)
      const savedSale = (res as { data?: { data?: Sale } })?.data?.data

      toast.success('Sale completed!', `Invoice #${savedSale?.invoiceNo ?? ''}`)
      reset()
      setCreateOpen(false)

      // ── Auto open print preview after sale ──
      if (savedSale) {
        setPrintSale(savedSale)
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { msg?: string } } })?.response?.data?.msg
      toast.error('Sale failed', msg ?? 'Check stock levels')
    }
  }

  // ── Thermal print ────────────────────────────────────────────────
  const handlePrint = (sale: Sale) => {
    setPrintSale(sale)
    setTimeout(() => {
      window.print()
    }, 200)
  }

  const handleMarkPaid = async (paymentMethod: string) => {
    if (!paidOpen) return
    try {
      await markPaidMut.mutateAsync({ id: paidOpen._id, paymentMethod })
      toast.success('Marked as paid!')
      setPaidOpen(null)
    } catch {
      toast.error('Failed to mark as paid')
    }
  }

  const handleReturn = async () => {
    if (!returnOpen) return
    const data = Object.entries(returnQtys)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ id, qty }))
    if (data.length === 0) return toast.error('Enter return quantities')
    try {
      await returnMut.mutateAsync({ id: returnOpen._id, data })
      toast.success('Return processed!')
      setReturnOpen(null)
      setReturnQtys({})
    } catch {
      toast.error('Return failed')
    }
  }

  const productSuggestions = packets.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.code.toLowerCase().includes(productSearch.toLowerCase())
  ).slice(0, 6)

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Sales" subtitle="Point of sale & invoice management" />

      {/* Hidden thermal receipt for printing */}
      {printSale && (
        <div style={{ position: 'fixed', left: '-9999px', top: 0 }}>
          <ThermalReceipt ref={receiptRef} sale={printSale} />
        </div>
      )}

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Revenue', value: formatCurrency(totalSales), color: 'text-brand-500' },
            { label: "Today's Sales", value: todaySales, color: 'text-blue-500' },
            { label: 'Credit Pending', value: pendingCount, color: pendingCount > 0 ? 'text-amber-500' : 'text-foreground' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <div className="p-4 text-center glass-card rounded-xl">
                <p className={`font-display font-bold text-2xl ${s.color}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <CardTitle>Sales Invoices</CardTitle>
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  placeholder="Search invoice, customer..."
                  icon={<Search className="w-4 h-4" />}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-56"
                />
                <Select
                  options={[
                    { value: 'ALL', label: 'All Status' },
                    { value: 'completed', label: 'Completed' },
                    { value: 'pending', label: 'Credit Pending' },
                    { value: 'returned', label: 'Returned' },
                  ]}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-40"
                />
                <Button onClick={() => setCreateOpen(true)} size="sm">
                  <Plus className="w-4 h-4" /> New Sale
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="w-full h-12" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <ShoppingCart className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No sales found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...filtered].reverse().map((sale) => {
                    const sc = statusConfig[sale.status]
                    return (
                      <TableRow key={sale._id}>
                        <TableCell>
                          <span className="font-mono text-sm font-bold">
                            #{String(sale.invoiceNo).padStart(4, '0')}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="text-sm font-medium">{sale.customer?.name ?? 'Walk-in'}</p>
                            {sale.customer?.mobile !== 'N/A' && (
                              <p className="text-xs text-muted-foreground">{sale.customer?.mobile}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {sale.cart.length} item{sale.cart.length !== 1 ? 's' : ''}
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm font-semibold">
                            {formatCurrency(sale.finalTotal).replace('$', 'Rs. ')}
                          </span>
                          {sale.discount > 0 && (
                            <span className="ml-1 text-xs line-through text-muted-foreground">
                              {formatCurrency(sale.total).replace('$', 'Rs. ')}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm capitalize">
                            {sale.paymentMethod === 'cash'   && <Banknote   className="w-3.5 h-3.5 text-brand-500" />}
                            {sale.paymentMethod === 'credit' && <CreditCard className="w-3.5 h-3.5 text-amber-500" />}
                            {sale.paymentMethod === 'card'   && <CreditCard className="w-3.5 h-3.5 text-blue-500" />}
                            {sale.paymentMethod}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={(sc?.variant as 'active' | 'warning' | 'secondary') ?? 'default'}>
                            {sc?.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(sale.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {/* 🖨️ Print button */}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePrint(sale)}
                              title="Print Receipt"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </Button>

                            {sale.status === 'pending' && (
                              <Button size="sm" variant="outline" onClick={() => setPaidOpen(sale)}
                                className="text-brand-600 border-brand-300">
                                <CheckCircle className="w-3.5 h-3.5" /> Paid
                              </Button>
                            )}
                            {sale.status === 'completed' && (
                              <Button size="sm" variant="outline" onClick={() => { setReturnOpen(sale); setReturnQtys({}) }}>
                                <RotateCcw className="w-3.5 h-3.5" /> Return
                              </Button>
                            )}
                          </div>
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

      {/* ── New Sale Modal ── */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="New Sale" description="Create a new sales invoice" size="xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Customer Name (optional)" placeholder="Walk-in" {...register('customerName')} />
            <Input label="Mobile (optional)" placeholder="07XXXXXXXX" {...register('customerMobile')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="IMEI (optional)" placeholder="Device IMEI..." {...register('imei')} />
            <Select
              label="Payment Method"
              options={[
                { value: 'cash',   label: '💵 Cash' },
                { value: 'card',   label: '💳 Card' },
                { value: 'credit', label: '🔖 Credit' },
              ]}
              {...register('paymentMethod')}
            />
          </div>

          {/* Product search */}
          <div>
            <label className="text-sm font-medium mb-1.5 block">Add Products (PKT- items only)</label>
            <div className="relative">
              <Input
                placeholder="Search product by name or code..."
                icon={<Search className="w-4 h-4" />}
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
              />
              {productSearch && productSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 z-20 mt-1 overflow-hidden shadow-xl top-full glass-card rounded-xl">
                  {productSuggestions.map((p) => (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => addProduct(p)}
                      className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-muted/60 transition-colors text-left"
                    >
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{p.code}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm">Rs. {p.costPerUnit}</p>
                        <p className="text-xs text-muted-foreground">{p.quantity} {p.unit} left</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cart */}
          {errors.cart?.root && (
            <p className="text-xs text-destructive">{errors.cart.root.message}</p>
          )}
          {fields.length > 0 && (
            <div className="overflow-hidden border border-border rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-3 py-2 text-xs font-semibold text-left text-muted-foreground">Product</th>
                    <th className="px-3 py-2 text-xs font-semibold text-left text-muted-foreground">Price (Rs.)</th>
                    <th className="px-3 py-2 text-xs font-semibold text-left text-muted-foreground">Qty</th>
                    <th className="px-3 py-2 text-xs font-semibold text-right text-muted-foreground">Total</th>
                    <th className="px-2 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {fields.map((f, i) => (
                    <tr key={f.id} className="border-t border-border/50">
                      <td className="px-3 py-2">
                        <p className="font-medium">{watchCart[i]?.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{watchCart[i]?.code}</p>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number" step="0.01"
                          className="w-24 h-8 px-2 text-sm border rounded-lg border-input bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                          {...register(`cart.${i}.sellingPrice`)}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number" min="1"
                          className="w-16 h-8 px-2 text-sm border rounded-lg border-input bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                          {...register(`cart.${i}.saleQty`)}
                        />
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold text-right">
                        Rs. {(Number(watchCart[i]?.sellingPrice) * Number(watchCart[i]?.saleQty) || 0).toFixed(2)}
                      </td>
                      <td className="px-2 py-2">
                        <button type="button" onClick={() => remove(i)} className="p-1 rounded text-destructive hover:bg-destructive/10">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Totals */}
          {fields.length > 0 && (
            <div className="p-4 space-y-2 bg-muted/40 rounded-xl">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-mono">Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-muted-foreground">Discount</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number" min="0" max="100"
                    className="w-16 px-2 text-sm text-right border rounded-lg h-7 border-input bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                    {...register('discount')}
                  />
                  <span className="text-muted-foreground">%</span>
                  <span className="font-mono text-destructive">- Rs. {discountAmt.toFixed(2)}</span>
                </div>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold border-t border-border">
                <span>Final Total</span>
                <span className="font-mono text-brand-600 dark:text-brand-400">Rs. {finalTotal.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={createMut.isPending} disabled={fields.length === 0}>
              <Receipt className="w-4 h-4" /> Complete Sale
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Mark as Paid Modal ── */}
      <Modal open={!!paidOpen} onClose={() => setPaidOpen(null)} title="Mark as Paid" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Invoice <span className="font-bold text-foreground">#{paidOpen?.invoiceNo}</span> — Rs. {paidOpen?.finalTotal?.toFixed(2)}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {['cash', 'card'].map((m) => (
              <Button key={m} variant="outline" className="capitalize" onClick={() => handleMarkPaid(m)} loading={markPaidMut.isPending}>
                {m === 'cash' ? <Banknote className="w-4 h-4" /> : <CreditCard className="w-4 h-4" />}
                Pay by {m}
              </Button>
            ))}
          </div>
        </div>
      </Modal>

      {/* ── Return Modal ── */}
      <Modal open={!!returnOpen} onClose={() => setReturnOpen(null)} title="Process Return" description="Enter quantities to return" size="md">
        <div className="space-y-3">
          {returnOpen?.cart.map((item) => (
            <div key={item._id} className="flex items-center justify-between gap-4 py-2 border-b border-border/50 last:border-0">
              <div>
                <p className="text-sm font-medium">{item.name}</p>
                <p className="text-xs text-muted-foreground">Sold: {item.saleQty} × Rs. {item.sellingPrice}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Return qty:</span>
                <input
                  type="number" min="0" max={item.saleQty} defaultValue={0}
                  onChange={(e) => setReturnQtys((prev) => ({ ...prev, [item._id!]: Number(e.target.value) }))}
                  className="w-16 h-8 px-2 text-sm text-center border rounded-lg border-input bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => setReturnOpen(null)}>Cancel</Button>
            <Button className="flex-1" onClick={handleReturn} loading={returnMut.isPending}>
              <RotateCcw className="w-4 h-4" /> Process Return
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Print Preview Modal ── */}
      <Modal open={!!printSale} onClose={() => setPrintSale(null)} title="Print Receipt" size="sm">
        <div className="space-y-4">
          <div className="flex justify-center bg-white rounded-xl p-4 border border-border shadow-inner overflow-auto max-h-[60vh]">
            {printSale && (
              <ThermalReceipt
                ref={receiptRef}
                sale={printSale}
                shopName="ManuFlow Shop"
                shopAddress="No. 1, Main Street"
                shopPhone="011-XXXXXXX"
              />
            )}
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setPrintSale(null)}>Close</Button>
            <Button className="flex-1" onClick={() => window.print()}>
              <Printer className="w-4 h-4" /> Print Now
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}