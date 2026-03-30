'use client'

import { useEffect, useState } from 'react'
import { useAuthStore } from '@/store/auth'

export function InitProvider({ children }: { children: React.ReactNode }) {
  const [initCalled, setInitCalled] = useState(false)
  const status = useAuthStore(state => state.status)

  useEffect(() => {
    console.log('🚀 InitProvider mounted, calling init()...')
    const unsub = useAuthStore.getState().init()
    setInitCalled(true)
    console.log('✅ init() called from InitProvider')
    return unsub
  }, [])

  console.log('InitProvider render - status:', status, 'initCalled:', initCalled)

  return <>{children}</>
}
