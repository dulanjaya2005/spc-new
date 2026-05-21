import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(date))
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount)
}

export function isExpired(date?: string) {
  if (!date) return false
  return new Date(date) < new Date()
}

export function isExpiringSoon(date?: string, days = 7) {
  if (!date) return false
  const expiry = new Date(date)
  const soon = new Date()
  soon.setDate(soon.getDate() + days)
  return expiry <= soon && expiry >= new Date()
}

export function isLowStock(quantity: number, minLevel: number) {
  return quantity < minLevel
}
