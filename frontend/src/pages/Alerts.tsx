import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Bell, AlertTriangle, Package, FlaskConical, Box, RefreshCw } from 'lucide-react'
import { TopBar } from '@/components/layout/Sidebar'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Skeleton } from '@/components/ui'
import { useAlerts } from '@/hooks/useApi'
import { useAlertsStore } from '@/store'
import type { StockAlert } from '@/types'

const AlertItem = ({ alert, index }: { alert: StockAlert; index: number }) => {
  const pct = Math.round((alert.quantity / alert.minStockAlertLevel) * 100)
  const isZero = alert.quantity === 0

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="flex items-center gap-4 py-3 border-b border-border/40 last:border-0"
    >
      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isZero ? 'bg-destructive' : 'bg-amber-500'} animate-pulse`} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{alert.name}</span>
          <span className="font-mono text-xs text-muted-foreground">{alert.code}</span>
        </div>
        <div className="mt-1.5 w-full bg-muted rounded-full h-1.5">
          <div
            className={`h-1.5 rounded-full transition-all ${isZero ? 'bg-destructive' : 'bg-amber-500'}`}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className={`font-mono font-bold text-sm ${isZero ? 'text-destructive' : 'text-amber-600 dark:text-amber-400'}`}>
          {alert.quantity}
        </p>
        <p className="text-xs text-muted-foreground">min: {alert.minStockAlertLevel}</p>
      </div>
    </motion.div>
  )
}

const AlertSection = ({
  title,
  icon: Icon,
  alerts,
  iconColor,
}: {
  title: string
  icon: React.ElementType
  alerts: StockAlert[]
  iconColor: string
}) => (
  <Card>
    <CardHeader>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg ${iconColor}`}>
            <Icon className="w-4 h-4" />
          </div>
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
        <Badge variant={alerts.length > 0 ? 'destructive' : 'active'}>
          {alerts.length === 0 ? 'OK' : `${alerts.length} alerts`}
        </Badge>
      </div>
    </CardHeader>
    <CardContent>
      {alerts.length === 0 ? (
        <div className="py-6 text-center text-muted-foreground">
          <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center mx-auto mb-2">
            <span className="text-brand-500 text-sm">✓</span>
          </div>
          <p className="text-sm">All levels within threshold</p>
        </div>
      ) : (
        <div>
          {alerts.map((a, i) => <AlertItem key={a._id} alert={a} index={i} />)}
        </div>
      )}
    </CardContent>
  </Card>
)

export const Alerts = () => {
  const { data, isLoading, refetch, isFetching } = useAlerts()
  const { setAlerts, clearUnread } = useAlertsStore()

  const alertsData = data?.data ?? data
  const raw = alertsData?.lowRawMaterials ?? []
  const finished = alertsData?.lowFinishedProducts ?? []
  const packaging = alertsData?.lowPackaging ?? []
  const total = raw.length + finished.length + packaging.length

  useEffect(() => {
    if (alertsData) {
      setAlerts(alertsData)
      clearUnread()
    }
  }, [alertsData, setAlerts, clearUnread])

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Alerts" subtitle="Low stock notifications and warnings" />

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`flex items-center justify-center w-10 h-10 rounded-xl ${
              total > 0 ? 'bg-destructive/10 text-destructive' : 'bg-brand-100 dark:bg-brand-900/30 text-brand-600'
            }`}>
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-semibold">
                {total === 0 ? 'All Clear' : `${total} Active Alert${total !== 1 ? 's' : ''}`}
              </p>
              <p className="text-xs text-muted-foreground">
                {total === 0 ? 'All stock levels are within thresholds' : 'Items require attention'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48" />)}
          </div>
        ) : (
          <div className="grid gap-4">
            <AlertSection
              title="Raw Materials"
              icon={Package}
              alerts={raw}
              iconColor="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
            />
            <AlertSection
              title="Finished Products"
              icon={FlaskConical}
              alerts={finished}
              iconColor="bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400"
            />
            <AlertSection
              title="Packaging Materials"
              icon={Box}
              alerts={packaging}
              iconColor="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400"
            />
          </div>
        )}
      </div>
    </div>
  )
}
