import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { formatDistanceToNow, format } from 'date-fns'

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

export const formatRelativeTime = (date: Date | string | null | undefined) => {
  const validDate = date instanceof Date ? date : date ? new Date(date) : null
  if (!validDate || isNaN(validDate.getTime())) return 'unknown date'
  return formatDistanceToNow(validDate, { addSuffix: true })
}

export const formatFullDate = (date: Date | string | null | undefined) => {
  const validDate = date instanceof Date ? date : date ? new Date(date) : null
  if (!validDate || isNaN(validDate.getTime())) return 'unknown date'
  return format(validDate, 'MMM d, yyyy · h:mm a')
}

export const validateUsername = (u: string): string | null => {
  if (u.length < 3)  return 'At least 3 characters'
  if (u.length > 20) return '20 characters maximum'
  if (!/^[a-zA-Z0-9_]+$/.test(u)) return 'Letters, numbers, underscores only'
  return null
}

export const validatePost = (c: string): string | null => {
  if (!c.trim()) return 'Post cannot be empty'
  if (c.length > 500) return '500 character limit'
  return null
}

export const getInitials = (name: string) =>
  name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
