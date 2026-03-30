'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'

export default function RootPage() {
  const router = useRouter()
  const { status } = useAuthStore()

  useEffect(() => {
    if (status === 'authenticated') {
      console.log('✅ Authenticated, redirecting to /feed')
      router.replace('/feed')
    }
    if (status === 'unauthenticated') {
      console.log('❌ Unauthenticated, redirecting to /auth/login')
      router.replace('/auth/login')
    }
  }, [status, router])

  return (
    <div className="min-h-screen bg-ink-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="font-display text-4xl text-ink-900">Thinq</h1>
        <div className="flex gap-1">
          {[0,1,2].map(i => (
            <div key={i} className="w-2 h-2 bg-ink-400 rounded-full animate-pulse"
              style={{ animationDelay: `${i*0.2}s` }}/>
          ))}
        </div>
      </div>
    </div>
  )
}
