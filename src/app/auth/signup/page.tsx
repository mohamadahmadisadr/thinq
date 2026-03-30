'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { checkUsernameAvailable } from '@/lib/db'
import { validateUsername } from '@/lib/utils'
import { Eye, EyeOff, ArrowRight, Check, X } from 'lucide-react'

export default function SignupPage() {
  const router = useRouter()
  const { signUp, error, clearError } = useAuthStore()
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername]       = useState('')
  const [email, setEmail]             = useState('')
  const [password, setPassword]       = useState('')
  const [showPw, setShowPw]           = useState(false)
  const [loading, setLoading]         = useState(false)
  const [uStatus, setUStatus]         = useState<'idle'|'checking'|'available'|'taken'|'invalid'>('idle')
  const [timer, setTimer]             = useState<NodeJS.Timeout|null>(null)

  async function handleUsername(value: string) {
    setUsername(value)
    if (timer) clearTimeout(timer)
    if (!value) { setUStatus('idle'); return }
    const err = validateUsername(value)
    if (err) { setUStatus('invalid'); return }
    setUStatus('checking')
    const t = setTimeout(async () => {
      const available = await checkUsernameAvailable(value.toLowerCase())
      setUStatus(available ? 'available' : 'taken')
    }, 500)
    setTimer(t)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (uStatus !== 'available') return
    clearError()
    setLoading(true)
    try { await signUp(email, password, username.toLowerCase(), displayName); router.replace('/feed') }
    catch { }
    finally { setLoading(false) }
  }

  const statusIcon = {
    idle:      null,
    checking:  <div className="w-4 h-4 border-2 border-ink-300 border-t-ink-600 rounded-full animate-spin"/>,
    available: <Check size={16} className="text-green-600"/>,
    taken:     <X size={16} className="text-red-500"/>,
    invalid:   <X size={16} className="text-red-500"/>,
  }[uStatus]

  const statusHint = {
    idle:      null,
    checking:  null,
    available: <span className="text-green-600 text-xs">@{username} is available</span>,
    taken:     <span className="text-red-500 text-xs">Username taken</span>,
    invalid:   <span className="text-red-500 text-xs">{validateUsername(username)}</span>,
  }[uStatus]

  return (
    <div className="min-h-screen bg-ink-50 flex">
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-ink-950 p-16">
        <div>
          <h1 className="font-display text-5xl text-ink-50">Thinq</h1>
          <p className="mt-2 text-ink-400 text-lg">Think out loud.</p>
        </div>
        <p className="text-ink-300 text-lg leading-relaxed">
          Join a network where your ideas do the talking. No images. No videos. Just thinking.
        </p>
        <p className="text-ink-600 text-xs">© 2025 Thinq</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-md animate-fade-in py-8">
          <div className="lg:hidden mb-8">
            <h1 className="font-display text-4xl text-ink-900">Thinq</h1>
          </div>
          <h2 className="text-2xl font-semibold text-ink-900 mb-1">Create your account</h2>
          <p className="text-ink-500 mb-8">Join the conversation</p>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-1.5">Display name</label>
              <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)}
                placeholder="Your name" className="input" required maxLength={50}/>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-1.5">Username</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400 font-medium">@</span>
                <input type="text" value={username} onChange={e => handleUsername(e.target.value.toLowerCase())}
                  placeholder="yourhandle" className="input pl-8 pr-10" required maxLength={20}/>
                {statusIcon && <span className="absolute right-4 top-1/2 -translate-y-1/2">{statusIcon}</span>}
              </div>
              {statusHint && <p className="mt-1">{statusHint}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-1.5">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com" className="input" required autoComplete="email"/>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-700 mb-1.5">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Min. 6 characters" className="input pr-12" required minLength={6}/>
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 transition-colors">
                  {showPw ? <EyeOff size={18}/> : <Eye size={18}/>}
                </button>
              </div>
            </div>
            <button type="submit"
              disabled={loading || uStatus !== 'available' || !displayName || !email || !password}
              className="btn-primary w-full flex items-center justify-center gap-2 mt-6">
              {loading ? 'Creating account…' : <><span>Create account</span><ArrowRight size={18}/></>}
            </button>
          </form>

          <p className="mt-6 text-center text-ink-500 text-sm">
            Already have an account?{' '}
            <Link href="/auth/login" className="text-ink-900 font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
