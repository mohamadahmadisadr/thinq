'use client'

import { useState, useRef } from 'react'
import { useFeedStore } from '@/store/feed'
import { useAuthStore } from '@/store/auth'
import { validatePost, cn } from '@/lib/utils'
import { SendHorizonal } from 'lucide-react'
import toast from 'react-hot-toast'

const MAX = 500

export default function ComposePost({ onSuccess }: { onSuccess?: () => void }) {
  const { user }    = useAuthStore()
  const { addPost } = useFeedStore()
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)

  const left      = MAX - content.length
  const overLimit = left < 0
  const empty     = !content.trim()

  function resize() {
    if (!ref.current) return
    ref.current.style.height = 'auto'
    ref.current.style.height = Math.min(ref.current.scrollHeight, 300) + 'px'
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!user || empty || overLimit) return
    const err = validatePost(content)
    if (err) { toast.error(err); return }
    setLoading(true)
    try {
      await addPost(user.id, content.trim())
      setContent('')
      if (ref.current) ref.current.style.height = 'auto'
      toast.success('Posted!')
      onSuccess?.()
    } catch {
      toast.error('Failed to post. Try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!user) return null

  return (
    <div className="card p-4 animate-fade-in">
      <div className="flex gap-3">
        <div className="w-9 h-9 rounded-full bg-ink-900 flex items-center justify-center text-ink-50 text-sm font-medium flex-shrink-0 mt-1">
          {user.display_name.slice(0,2).toUpperCase()}
        </div>
        <div className="flex-1">
          <form onSubmit={submit}>
            <textarea ref={ref} value={content}
              onChange={e => { setContent(e.target.value); resize() }}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(e) }}
              placeholder="What are you thinking?" rows={3}
              className="w-full resize-none bg-transparent border-none outline-none text-ink-900 placeholder-ink-400 text-[15px] leading-relaxed"
              style={{ fontFamily: 'var(--font-sans)' }}
            />
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-ink-100">
              <div className="flex items-center gap-2">
                <span className={cn('text-xs tabular-nums',
                  left < 50 ? 'text-amber-500' : 'text-ink-400',
                  overLimit && 'text-red-500 font-medium')}>{left}</span>
                <svg width="20" height="20" className="-rotate-90">
                  <circle cx="10" cy="10" r="8" fill="none" stroke="#edebe4" strokeWidth="2"/>
                  <circle cx="10" cy="10" r="8" fill="none"
                    stroke={overLimit ? '#ef4444' : left < 50 ? '#f59e0b' : '#6470f3'}
                    strokeWidth="2"
                    strokeDasharray={`${2*Math.PI*8}`}
                    strokeDashoffset={`${2*Math.PI*8*(1 - Math.min(content.length/MAX, 1))}`}
                    className="transition-all duration-150"/>
                </svg>
              </div>
              <button type="submit" disabled={loading || empty || overLimit}
                className={cn('flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium',
                  'bg-ink-900 text-ink-50 hover:bg-ink-800',
                  'disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200')}>
                {loading ? 'Posting…' : <><span>Post</span><SendHorizonal size={15}/></>}
              </button>
            </div>
          </form>
        </div>
      </div>
      <p className="text-xs text-ink-400 mt-1 ml-12">⌘ + Enter to post</p>
    </div>
  )
}
