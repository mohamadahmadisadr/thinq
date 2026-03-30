'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const { signIn, error, clearError } = useAuthStore()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    clearError()
    setLoading(true)
    try {
      console.log('📤 Submitting login...')
      await signIn(email, password)
      console.log('✅ Sign in successful, redirecting...')
      router.replace('/feed')
    } catch (err) {
      console.error('❌ Login error:', err)
      // Error is already set in the store by signIn()
    }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-ink-50 flex">
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-ink-950 p-16">
        <div>
          <h1 className="font-display text-5xl text-ink-50">Thinq</h1>
          <p className="mt-2 text-ink-400 text-lg">Think out loud.</p>
        </div>
        <blockquote className="text-ink-300 text-xl font-display italic leading-relaxed">
          "The best social network is one that thinks like you."
        </blockquote>
        <div className="flex flex-col gap-3 text-ink-500 text-sm">
          {['Text-only. No noise.', 'Connect through ideas.', 'AI that learns your voice. Coming soon.'].map(t => (
            <div key={t} className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-thinq-400 rounded-full"/>
              {t}
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md animate-fade-in">
          <div className="lg:hidden mb-8">
            <h1 className="font-display text-4xl text-ink-900">Thinq</h1>
          </div>
          <h2 className="text-2xl font-semibold text-ink-900 mb-1">Welcome back</h2>
          <p className="text-ink-500 mb-8">Sign in to your account</p>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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
                  placeholder="••••••••" className="input pr-12" required autoComplete="current-password"/>
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 transition-colors">
                  {showPw ? <EyeOff size={18}/> : <Eye size={18}/>}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading || !email || !password}
              className="btn-primary w-full flex items-center justify-center gap-2 mt-6">
              {loading ? 'Signing in…' : <><span>Sign in</span><ArrowRight size={18}/></>}
            </button>
          </form>

          <p className="mt-6 text-center text-ink-500 text-sm">
            Don&apos;t have an account?{' '}
            <Link href="/auth/signup" className="text-ink-900 font-medium hover:underline">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
