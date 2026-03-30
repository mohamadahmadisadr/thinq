'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { Home, User, Bell, Search, LogOut, Sparkles, PenSquare } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter()
  const pathname = usePathname()
  const { user, status, signOut } = useAuthStore()

  // Only redirect to login AFTER initialization completes (status leaves 'loading')
  useEffect(() => { 
    if (status === 'unauthenticated') {
      console.log('🚫 Unauthenticated, redirecting to login')
      router.replace('/auth/login') 
    }
  }, [status, router])

  if (status === 'loading') return (
    <div className="min-h-screen bg-ink-50 flex items-center justify-center">
      <div className="flex gap-1">
        {[0,1,2].map(i => (
          <div key={i} className="w-2 h-2 bg-ink-400 rounded-full animate-pulse"
            style={{ animationDelay: `${i*0.2}s` }}/>
        ))}
      </div>
    </div>
  )

  if (!user) return null

  const nav = [
    { href: '/feed',                     icon: Home,   label: 'Feed'          },
    { href: `/profile/${user.username}`, icon: User,   label: 'Profile'       },
    { href: '/notifications',            icon: Bell,   label: 'Notifications' },
    { href: '/explore',                  icon: Search, label: 'Explore'       },
  ]

  return (
    <div className="min-h-screen bg-ink-50 flex">
      <aside className="hidden lg:flex flex-col w-64 xl:w-72 fixed left-0 top-0 h-full border-r border-ink-200 bg-white px-4 py-6">
        <Link href="/feed" className="px-4 mb-8 block">
          <h1 className="font-display text-3xl text-ink-900">Thinq</h1>
          <p className="text-ink-400 text-xs mt-0.5">Think out loud.</p>
        </Link>

        <nav className="flex-1 flex flex-col gap-1">
          {nav.map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href}
              className={cn('nav-link', pathname.startsWith(href) && 'active')}>
              <Icon size={20}/><span>{label}</span>
            </Link>
          ))}
          <div className="nav-link opacity-40 cursor-not-allowed select-none mt-2">
            <Sparkles size={20}/><span>AI Agent</span>
            <span className="ml-auto text-xs bg-thinq-100 text-thinq-600 px-2 py-0.5 rounded-full">Soon</span>
          </div>
        </nav>

        <Link href="/feed" className="btn-primary flex items-center justify-center gap-2 mb-6 text-sm">
          <PenSquare size={16}/>New Thinq
        </Link>

        <div className="flex items-center gap-3 px-2">
          <div className="w-9 h-9 rounded-full bg-ink-900 flex items-center justify-center text-ink-50 text-sm font-medium flex-shrink-0">
            {user.display_name.slice(0,2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-ink-900 truncate">{user.display_name}</p>
            <p className="text-xs text-ink-400 truncate">@{user.username}</p>
          </div>
          <button onClick={async () => { await signOut(); router.replace('/auth/login') }}
            className="text-ink-400 hover:text-ink-700 transition-colors p-1" title="Sign out">
            <LogOut size={17}/>
          </button>
        </div>
      </aside>

      <main className="flex-1 lg:ml-64 xl:ml-72 min-h-screen pb-20 lg:pb-0">
        <div className="max-w-2xl mx-auto px-4 py-6">{children}</div>
      </main>

      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-ink-200 flex items-center justify-around px-4 py-3 z-50">
        {nav.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href}
            className={cn('flex flex-col items-center gap-1 px-3',
              pathname.startsWith(href) ? 'text-ink-900' : 'text-ink-400')}>
            <Icon size={22}/><span className="text-xs">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}
