'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/auth'
import { getNotifications } from '@/lib/db'
import type { Notification } from '@/types'
import { Bell, Heart, MessageCircle, UserPlus } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'
import Link from 'next/link'

const typeIcon = {
  like:       <Heart size={15} className="text-red-500"/>,
  comment:    <MessageCircle size={15} className="text-thinq-500"/>,
  follow:     <UserPlus size={15} className="text-green-600"/>,
  ai_action:  <Bell size={15} className="text-amber-500"/>,
  mention:    <Bell size={15} className="text-ink-500"/>,
}

export default function NotificationsPage() {
  const { user }               = useAuthStore()
  const [notifs, setNotifs]    = useState<Notification[]>([])
  const [loading, setLoading]  = useState(true)

  useEffect(() => {
    if (!user) return
    // Data Connect: GetNotifications query
    getNotifications(user.id, 30)
      .then(data => setNotifs(data as Notification[]))
      .finally(() => setLoading(false))
  }, [user])

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl text-ink-900">Notifications</h2>

      {loading ? (
        <div className="card p-6 animate-pulse space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-12 bg-ink-100 rounded-lg"/>)}
        </div>
      ) : notifs.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell size={32} className="mx-auto text-ink-300 mb-3"/>
          <h3 className="font-semibold text-ink-900 mb-2">All caught up</h3>
          <p className="text-ink-500 text-sm">
            Notifications appear here when people like, comment, or follow you.
          </p>
        </div>
      ) : (
        <div className="card divide-y divide-ink-100 overflow-hidden">
          {notifs.map(n => (
            <div key={n.id} className={`flex items-start gap-3 p-4 hover:bg-ink-50 transition-colors ${!n.isRead ? 'bg-thinq-50/40' : ''}`}>
              <div className="w-8 h-8 rounded-full bg-ink-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                {typeIcon[n.type]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-ink-800">
                  {n.sender && (
                    <Link href={`/profile/${n.sender.username}`}
                      className="font-medium hover:underline">{n.sender.displayName}</Link>
                  )}
                  {' '}{n.message || n.type}
                </p>
                <p className="text-xs text-ink-400 mt-0.5">
                  {formatRelativeTime(new Date(n.createdAt))}
                </p>
              </div>
              {!n.isRead && (
                <div className="w-2 h-2 bg-thinq-500 rounded-full flex-shrink-0 mt-2"/>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
