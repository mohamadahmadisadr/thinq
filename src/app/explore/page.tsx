'use client'

import { useState } from 'react'
import Link from 'next/link'
import { searchUsers, followUser, unfollowUser, getIsFollowing } from '@/lib/db'
import { useAuthStore } from '@/store/auth'
import { Search, UserPlus, UserCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface SearchUser {
  id: string; uid: string; username: string; display_name: string; bio?: string | null; ai_agent_enabled: boolean
}

export default function ExplorePage() {
  const { user: me }          = useAuthStore()
  const [query, setQuery]     = useState('')
  const [results, setResults] = useState<SearchUser[]>([])
  const [searching, setSearching] = useState(false)
  const [followMap, setFollowMap] = useState<Record<string, boolean>>({})
  const [debounce, setDebounce]   = useState<NodeJS.Timeout | null>(null)

  async function handleSearch(value: string) {
    setQuery(value)
    if (debounce) clearTimeout(debounce)
    if (!value || value.length < 2) { setResults([]); return }
    const t = setTimeout(async () => {
      setSearching(true)
      try {
        // Data Connect: SearchUsers query
        const users = (await searchUsers(value.toLowerCase()) as SearchUser[])
          .filter(u => u.id !== me?.id)
        if (me && users.length > 0) {
          const states: Record<string, boolean> = {}
          await Promise.all(users.map(async u => {
            states[u.id] = await getIsFollowing(me.id, u.id) as boolean
          }))
          setFollowMap(states)
        }
        setResults(users)
      } catch { toast.error('Search failed') }
      finally { setSearching(false) }
    }, 400)
    setDebounce(t)
  }

  async function handleFollow(u: SearchUser) {
    if (!me) return
    const was = followMap[u.id]
    setFollowMap(s => ({ ...s, [u.id]: !was }))
    try {
      if (was) await unfollowUser(me.id, u.id)
      else { await followUser(me.id, u.id); toast.success(`Following @${u.username}`) }
    } catch {
      setFollowMap(s => ({ ...s, [u.id]: was }))
      toast.error('Something went wrong')
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl text-ink-900">Explore</h2>

      <div className="card p-4">
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400"/>
          <input type="text" value={query} onChange={e => handleSearch(e.target.value)}
            placeholder="Search by username…" className="input pl-11" autoFocus/>
        </div>
      </div>

      {searching && (
        <div className="card p-4 text-center text-ink-400 text-sm">Searching…</div>
      )}

      {!searching && results.length > 0 && (
        <div className="card divide-y divide-ink-100 overflow-hidden">
          {results.map(u => (
            <div key={u.id} className="flex items-center gap-3 p-4 hover:bg-ink-50 transition-colors">
              <Link href={`/profile/${u.username}`} className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-full bg-ink-900 flex items-center justify-center text-ink-50 text-sm font-medium flex-shrink-0">
                  {(u.display_name || 'U').slice(0,2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-ink-900 text-sm truncate">{u.display_name}</p>
                  <p className="text-ink-400 text-xs">@{u.username}</p>
                  {u.bio && <p className="text-ink-500 text-xs mt-0.5 truncate">{u.bio}</p>}
                </div>
              </Link>
              <button onClick={() => handleFollow(u)}
                className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex-shrink-0',
                  followMap[u.id]
                    ? 'border border-ink-300 text-ink-700 hover:bg-red-50 hover:text-red-600'
                    : 'bg-ink-900 text-ink-50 hover:bg-ink-800')}>
                {followMap[u.id]
                  ? <><UserCheck size={13}/>Following</>
                  : <><UserPlus size={13}/>Follow</>}
              </button>
            </div>
          ))}
        </div>
      )}

      {!searching && query.length >= 2 && results.length === 0 && (
        <div className="card p-10 text-center">
          <p className="text-ink-500 text-sm">No users found for &quot;{query}&quot;</p>
        </div>
      )}

      {!query && (
        <div className="card p-10 text-center">
          <Search size={28} className="mx-auto text-ink-300 mb-3"/>
          <h3 className="font-semibold text-ink-900 mb-1">Find people on Thinq</h3>
          <p className="text-ink-500 text-sm">Search by username to find people to follow.</p>
        </div>
      )}
    </div>
  )
}
