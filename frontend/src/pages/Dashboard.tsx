import { motion } from 'framer-motion'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { Package, AlertTriangle, Factory, TrendingUp, Activity, Clock } from 'lucide-react'
import { TopBar } from '@/components/layout/Sidebar'
import { Card, CardContent, CardHeader, CardTitle, Badge, Skeleton } from '@/components/ui'
import { useInventory } from '@/hooks/useApi'
import { useAlerts } from '@/hooks/useApi'
import { useBatches } from '@/hooks/useApi'
import { formatDate, formatCurrency, isLowStock } from '@/lib/utils'
import type { InventoryItem, ProductionBatch } from '@/types'

const COLORS = ['#22c55e', '#8b5cf6', '#f59e0b', '#ef4444', '#3b82f6']

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.4 } }),
}

const StatCard = ({
  title, value, sub, icon: Icon, color, index
}: {
  title: string; value: string | number; sub?: string
  icon: React.ElementType; color: string; index: number
}) => (
  <motion.div custom={index} variants={cardVariants} initial="hidden" animate="visible">
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <p className="font-display font-bold text-3xl mt-1">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  </motion.div>
)

const BatchStatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    PENDING: 'warning',
    IN_PROGRESS: 'default',
    COMPLETED: 'active',
    FAILED: 'destructive',
  }
  return <Badge variant={(map[status] as 'warning' | 'default' | 'active' | 'destructive') || 'default'}>{status}</Badge>
}

export const Dashboard = () => {
  const { data: invData, isLoading: invLoading } = useInventory()
  const { data: alertsData } = useAlerts()
  const { data: batchesData, isLoading: batchLoading } = useBatches()

  const inventory: InventoryItem[] = invData?.data ?? invData ?? []
  const batches: ProductionBatch[] = batchesData?.data ?? batchesData ?? []

  const totalItems = inventory.length
  const lowStockItems = inventory.filter((i) => isLowStock(i.quantity, i.minStockAlertLevel))
  const lowStockCount = lowStockItems.length
  const activeBatches = batches.filter((b) => b.status === 'IN_PROGRESS').length
  const completedBatches = batches.filter((b) => b.status === 'COMPLETED').length
  const totalAlerts = alertsData
    ? (alertsData?.data?.lowRawMaterials?.length || 0) +
      (alertsData?.data?.lowFinishedProducts?.length || 0) +
      (alertsData?.data?.lowPackaging?.length || 0)
    : 0

  // Build chart data from real inventory
  const typeData = ['RAW', 'BULK', 'PACKET'].map((type) => ({
    name: type,
    count: inventory.filter((i) => i.type === type).length,
    value: inventory
      .filter((i) => i.type === type)
      .reduce((acc, i) => acc + i.quantity * i.costPerUnit, 0),
  }))

  // Recent batches trend (last 7)
  const recentBatches = [...batches].slice(-7)

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Dashboard" subtitle="Production intelligence overview" />

      <div className="flex-1 p-6 space-y-6 overflow-y-auto">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            index={0}
            title="Total Items"
            value={invLoading ? '—' : totalItems}
            sub="Across all categories"
            icon={Package}
            color="bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-400"
          />
          <StatCard
            index={1}
            title="Low Stock"
            value={invLoading ? '—' : lowStockCount}
            sub={lowStockCount > 0 ? 'Needs attention' : 'All levels OK'}
            icon={AlertTriangle}
            color={lowStockCount > 0 ? 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400' : 'bg-muted text-muted-foreground'}
          />
          <StatCard
            index={2}
            title="Active Batches"
            value={batchLoading ? '—' : activeBatches}
            sub="In production now"
            icon={Factory}
            color="bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400"
          />
          <StatCard
            index={3}
            title="Completed"
            value={batchLoading ? '—' : completedBatches}
            sub="Total batches done"
            icon={TrendingUp}
            color="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
          />
        </div>

        {/* Charts row */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Inventory distribution */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Inventory Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              {invLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={typeData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="count"
                    >
                      {typeData.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend
                      formatter={(value) => <span className="text-xs text-muted-foreground">{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Inventory value by type */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Stock Value by Category</CardTitle>
            </CardHeader>
            <CardContent>
              {invLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={typeData} barSize={40}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                    <YAxis
                      tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <Tooltip
                      formatter={(v: number) => [formatCurrency(v), 'Value']}
                      contentStyle={{
                        background: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {typeData.map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom row */}
        <div className="grid lg:grid-cols-2 gap-4">
          {/* Recent batches */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Batches</CardTitle>
              </div>
              <Activity className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {batchLoading ? (
                <div className="space-y-3">
                  {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : recentBatches.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Factory className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No batches yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentBatches.slice(-5).reverse().map((batch) => (
                    <div
                      key={batch._id}
                      className="flex items-center justify-between py-2 border-b border-border/40 last:border-0"
                    >
                      <div>
                        <p className="text-sm font-medium">{batch.recipeName ?? 'Batch'}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Clock className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {formatDate(batch.createdAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-mono text-muted-foreground">
                          {batch.productionQuantity} units
                        </span>
                        <BatchStatusBadge status={batch.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Low stock alerts */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Low Stock Alerts</CardTitle>
              {totalAlerts > 0 && (
                <Badge variant="destructive">{totalAlerts} items</Badge>
              )}
            </CardHeader>
            <CardContent>
              {lowStockItems.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center mx-auto mb-2">
                    <span className="text-brand-500 text-lg">✓</span>
                  </div>
                  <p className="text-sm font-medium text-brand-600 dark:text-brand-400">All stock levels OK</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {lowStockItems.slice(0, 5).map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between py-2 border-b border-border/40 last:border-0"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                        <div>
                          <p className="text-sm font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{item.code}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-destructive">
                          {item.quantity} {item.unit}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Min: {item.minStockAlertLevel}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
