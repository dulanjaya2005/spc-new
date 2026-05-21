import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Plus, Users, Shield, Eye, EyeOff, Trash2, Edit2 } from 'lucide-react'
import { TopBar } from '@/components/layout/Sidebar'
import {
  Card, CardContent, CardHeader, CardTitle,
  Button, Input, Select, Badge, Modal,
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
  Skeleton, toast
} from '@/components/ui'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axiosInstance from '@/api/axiosInstance'
import { formatDate } from '@/lib/utils'

// ── Types ────────────────────────────────────────────────────────────
interface StaffMember {
  _id: string
  firstName: string
  lastName: string
  email: string
  role: 'admin' | 'manager' | 'cashier' | 'warehouse'
  isActive: boolean
  createdAt: string
}

// ── Roles config ─────────────────────────────────────────────────────
const ROLES = [
  {
    value: 'admin',
    label: 'Admin',
    color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    description: 'Full access to all modules',
    permissions: ['All modules', 'User management', 'Settings'],
  },
  {
    value: 'manager',
    label: 'Manager',
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    description: 'Manage inventory, production, sales',
    permissions: ['Inventory', 'Production', 'Sales', 'Reports'],
  },
  {
    value: 'cashier',
    label: 'Cashier',
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    description: 'Sales and customer management only',
    permissions: ['Sales', 'View Inventory'],
  },
  {
    value: 'warehouse',
    label: 'Warehouse',
    color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    description: 'Inventory and packaging only',
    permissions: ['Inventory', 'Packaging', 'View Production'],
  },
]

// ── Schema ───────────────────────────────────────────────────────────
const schema = z.object({
  firstName: z.string().min(2, 'First name required'),
  lastName: z.string().min(2, 'Last name required'),
  email: z.string().email('Valid email required'),
  password: z.string().min(6, 'Min 6 characters'),
  role: z.enum(['admin', 'manager', 'cashier', 'warehouse']),
})
type FormData = z.infer<typeof schema>

// ── API hooks ────────────────────────────────────────────────────────
const useStaff = () => useQuery({
  queryKey: ['staff'],
  queryFn: async () => { const { data } = await axiosInstance.get('/staff'); return data },
  staleTime: 60_000,
})

const useCreateStaff = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dto: object) => axiosInstance.post('/staff/create', dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  })
}

const useDeleteStaff = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => axiosInstance.delete(`/staff/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  })
}

const useToggleStaff = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      axiosInstance.put(`/staff/${id}`, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['staff'] }),
  })
}

// ── Component ────────────────────────────────────────────────────────
export const Staff = () => {
  const [open, setOpen] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<StaffMember | null>(null)

  const { data, isLoading } = useStaff()
  const createMut = useCreateStaff()
  const deleteMut = useDeleteStaff()
  const toggleMut = useToggleStaff()

  const staff: StaffMember[] = data?.data ?? data ?? []

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'cashier' },
  })

  const onSubmit = async (data: FormData) => {
    try {
      await createMut.mutateAsync(data)
      toast.success('Staff added', `${data.firstName} ${data.lastName} added`)
      reset()
      setOpen(false)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { msg?: string } } })?.response?.data?.msg
      toast.error('Failed to add staff', msg ?? 'Check the form')
    }
  }

  const getRoleConfig = (role: string) => ROLES.find((r) => r.value === role)

  return (
    <div className="flex flex-col h-full">
      <TopBar title="Staff Management" subtitle="Manage team members and role-based access" />

      <div className="flex-1 p-6 space-y-4 overflow-y-auto">
        {/* Role overview cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ROLES.map((role, i) => (
            <motion.div key={role.value} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              <div className="p-4 glass-card rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${role.color}`}>
                    {role.label}
                  </span>
                  <Shield className="w-4 h-4 text-muted-foreground" />
                </div>
                <p className="mb-2 text-xs text-muted-foreground">{role.description}</p>
                <div className="space-y-0.5">
                  {role.permissions.map((p) => (
                    <p key={p} className="flex items-center gap-1 text-xs">
                      <span className="text-brand-500">✓</span> {p}
                    </p>
                  ))}
                </div>
                <p className="mt-2 text-xs font-semibold text-muted-foreground">
                  {staff.filter((s) => s.role === role.value).length} member{staff.filter((s) => s.role === role.value).length !== 1 ? 's' : ''}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Staff table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Team Members</CardTitle>
              <Button onClick={() => setOpen(true)} size="sm">
                <Plus className="w-4 h-4" /> Add Staff
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="w-full h-12" />)}</div>
            ) : staff.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>No staff members yet</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Permissions</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {staff.map((member) => {
                    const rc = getRoleConfig(member.role)
                    return (
                      <TableRow key={member._id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 shrink-0">
                              <span className="text-xs font-bold text-primary">
                                {member.firstName.charAt(0)}{member.lastName.charAt(0)}
                              </span>
                            </div>
                            <span className="text-sm font-medium">{member.firstName} {member.lastName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{member.email}</TableCell>
                        <TableCell>
                          {rc && (
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${rc.color}`}>
                              {rc.label}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {rc?.permissions.slice(0, 2).map((p) => (
                              <span key={p} className="text-[10px] bg-muted px-1.5 py-0.5 rounded-full">{p}</span>
                            ))}
                            {rc && rc.permissions.length > 2 && (
                              <span className="text-[10px] text-muted-foreground">+{rc.permissions.length - 2}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <button
                            onClick={() => {
                              toggleMut.mutate({ id: member._id, isActive: !member.isActive })
                            }}
                            className="cursor-pointer"
                          >
                            <Badge variant={member.isActive ? 'active' : 'secondary'}>
                              {member.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </button>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(member.createdAt)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" className="w-7 h-7">
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="w-7 h-7 text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteConfirm(member)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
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

      {/* Add staff modal */}
      <Modal open={open} onClose={() => setOpen(false)} title="Add Staff Member" description="Create a new team member account" size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="First Name" placeholder="John" error={errors.firstName?.message} {...register('firstName')} />
            <Input label="Last Name" placeholder="Smith" error={errors.lastName?.message} {...register('lastName')} />
          </div>
          <Input label="Email" type="email" placeholder="john@company.com" error={errors.email?.message} {...register('email')} />

          {/* Password with toggle */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Password</label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                placeholder="Min 6 characters"
                className="flex w-full h-10 px-3 py-2 pr-10 text-sm transition-all border rounded-lg border-input bg-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                {...register('password')}
              />
              <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute -translate-y-1/2 right-3 top-1/2 text-muted-foreground">
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
          </div>

          {/* Role selector */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Role</label>
            <div className="grid grid-cols-2 gap-2">
              {ROLES.map((role) => (
                <label key={role.value} className="cursor-pointer">
                  <input type="radio" value={role.value} className="sr-only peer" {...register('role')} />
                  <div className="p-3 transition-all border-2 peer-checked:border-primary peer-checked:bg-primary/5 border-border rounded-xl hover:border-primary/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${role.color}`}>{role.label}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">{role.description}</p>
                  </div>
                </label>
              ))}
            </div>
            {errors.role && <p className="text-xs text-destructive">{errors.role.message}</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={createMut.isPending}>Add Staff Member</Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Remove Staff Member" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Are you sure you want to remove <span className="font-semibold text-foreground">{deleteConfirm?.firstName} {deleteConfirm?.lastName}</span>? This action cannot be undone.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button
              variant="destructive"
              className="flex-1"
              loading={deleteMut.isPending}
              onClick={async () => {
                if (!deleteConfirm) return
                try {
                  await deleteMut.mutateAsync(deleteConfirm._id)
                  toast.success('Staff removed')
                  setDeleteConfirm(null)
                } catch {
                  toast.error('Failed to remove staff')
                }
              }}
            >
              <Trash2 className="w-4 h-4" /> Remove
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
