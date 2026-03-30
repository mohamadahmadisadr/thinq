'use client'

import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth'
import { useFeedStore } from '@/store/feed'
import ComposePost from '@/components/post/ComposePost'
import PostCard from '@/components/post/PostCard'
import { Sparkles } from 'lucide-react'

export default function FeedPage() {
  const { user }                            = useAuthStore()
  const { posts, loading, error, load, clearError } = useFeedStore()

  useEffect(() => { if (user) load(user.id) }, [user, load])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-display text-2xl text-ink-900">Feed</h2>
        <div className="flex items-center gap-1.5 text-xs text-ink-400 bg-white border border-ink-200 rounded-full px-3 py-1.5">
          <Sparkles size={12} className="text-thinq-400"/>
          AI feed · Phase 3
        </div>
      </div>

      <ComposePost />

      {error && (
        <div className="card p-4 bg-red-50 border border-red-200">
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={() => {
            clearError()
            user && load(user.id)
          }} 
            className="text-sm text-red-700 hover:text-red-800 underline mt-2">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 mt-2">
          {[1,2,3].map(i => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-ink-200"/>
                <div className="flex-1 space-y-2">
                  <div className="flex gap-2">
                    <div className="h-3.5 bg-ink-200 rounded w-24"/>
                    <div className="h-3.5 bg-ink-100 rounded w-16"/>
                  </div>
                  <div className="h-3.5 bg-ink-100 rounded w-full"/>
                  <div className="h-3.5 bg-ink-100 rounded w-3/4"/>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="font-display text-4xl mb-3">🤔</div>
          <h3 className="font-semibold text-ink-900 mb-2">Nothing here yet</h3>
          <p className="text-ink-500 text-sm max-w-xs mx-auto">
            Follow people or write your first post to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map(post => <PostCard key={post.id} post={post}/>)}
        </div>
      )}
    </div>
  )
}
