'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { getPost, getComments, addComment, likePost, unlikePost, getLikedPostIds } from '@/lib/db'
import type { Post, Comment } from '@/types'
import { formatRelativeTime, formatFullDate, cn } from '@/lib/utils'
import { ArrowLeft, Heart, SendHorizonal } from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'

export default function PostPage() {
  const { id }              = useParams() as { id: string }
  const router              = useRouter()
  const { user: me }        = useAuthStore()
  const [post, setPost]     = useState<Post | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [liked, setLiked]   = useState(false)
  const [likeCount, setLC]  = useState(0)
  const [newComment, setNC] = useState('')
  const [loading, setLoading]   = useState(true)
  const [submitting, setSub]    = useState(false)

  useEffect(() => { if (id) load() }, [id, me])

  async function load() {
    setLoading(true)
    try {
      // Data Connect: GetPost + GetComments queries
      const [p, cms] = await Promise.all([
        getPost(id) as Promise<Post | null>,
        getComments(id) as Promise<Comment[]>,
      ])
      if (!p) { setLoading(false); return }
      setPost(p)
      setLC((p as any).like_count ?? 0)
      setComments(cms || [])

      if (me) {
        const postIds = [id]
        const likedIds = await getLikedPostIds(me.id, postIds)
        setLiked(likedIds.includes(id))
      }
    } finally { setLoading(false) }
  }

  async function handleLike() {
    if (!me || !post) return
    const was = liked
    setLiked(!was)
    setLC(c => was ? c - 1 : c + 1)
    try {
      if (was) await unlikePost(me.id, id)
      else     await likePost(me.id, id)
    } catch {
      setLiked(was)
      setLC(c => was ? c + 1 : c - 1)
    }
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault()
    if (!me || !newComment.trim()) return
    setSub(true)
    try {
      await addComment(id, me.id, newComment.trim())
      setNC('')
      toast.success('Comment added')
      // Reload comments
      const cms = await getComments(id) as Comment[]
      setComments(cms || [])
    } catch { toast.error('Failed to add comment') }
    finally { setSub(false) }
  }

  if (loading) return (
    <div className="space-y-4">
      <div className="card p-6 animate-pulse">
        <div className="flex gap-3">
          <div className="w-10 h-10 rounded-full bg-ink-200"/>
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-ink-200 rounded w-32"/>
            <div className="h-3 bg-ink-100 rounded w-full"/>
            <div className="h-3 bg-ink-100 rounded w-3/4"/>
          </div>
        </div>
      </div>
    </div>
  )

  if (!post) return (
    <div className="card p-12 text-center">
      <h3 className="font-semibold text-ink-900 mb-2">Post not found</h3>
      <p className="text-ink-500 text-sm mb-4">This post may have been deleted.</p>
      <button onClick={() => router.back()} className="btn-secondary text-sm">Go back</button>
    </div>
  )

  const a = post.author

  return (
    <div className="space-y-4">
      <button onClick={() => router.back()}
        className="flex items-center gap-2 text-ink-500 hover:text-ink-900 transition-colors text-sm">
        <ArrowLeft size={17}/>Back
      </button>

      <div className="card p-6">
        <div className="flex gap-3">
          <Link href={`/profile/${a?.username}`} className="flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-ink-900 flex items-center justify-center text-ink-50 font-medium">
              {(a?.displayName || 'U').slice(0,2).toUpperCase()}
            </div>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Link href={`/profile/${a?.username}`}
                className="font-semibold text-ink-900 hover:underline">
                {a?.displayName || 'Unknown'}
              </Link>
              <span className="text-ink-400 text-sm">@{a?.username}</span>
            </div>
            <p className="text-ink-400 text-xs mt-0.5">
              {formatFullDate((post as any).created_at)}
            </p>
          </div>
        </div>

        <p className="post-content mt-4 text-base">{post.content}</p>

        <div className="flex items-center gap-6 mt-6 pt-4 border-t border-ink-100">
          <button onClick={handleLike}
            className={cn('flex items-center gap-2 text-sm transition-all duration-200',
              liked ? 'text-red-500' : 'text-ink-400 hover:text-red-400')}>
            <Heart size={18} className={cn('transition-transform', liked && 'fill-current scale-110')}/>
            <span>{likeCount} {likeCount === 1 ? 'like' : 'likes'}</span>
          </button>
          <span className="text-ink-400 text-sm">
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </span>
        </div>
      </div>

      {/* Compose comment */}
      {me && (
        <div className="card p-4">
          <form onSubmit={handleComment} className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-ink-900 flex items-center justify-center text-ink-50 text-xs font-medium flex-shrink-0 mt-1">
              {me.display_name.slice(0,2).toUpperCase()}
            </div>
            <div className="flex-1 flex gap-2">
              <input type="text" value={newComment} onChange={e => setNC(e.target.value)}
                placeholder="Add a comment…" className="input py-2 text-sm flex-1" maxLength={300}/>
              <button type="submit" disabled={submitting || !newComment.trim()}
                className="btn-primary px-4 py-2 text-sm flex items-center gap-1.5">
                <SendHorizonal size={15}/>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Comments list */}
      {comments.length > 0 && (
        <div className="card divide-y divide-ink-100 overflow-hidden">
          {comments.map(c => {
            const ca = c.author
            return (
              <div key={c.id} className="p-4 flex gap-3">
                <Link href={`/profile/${ca?.username}`}>
                  <div className="w-8 h-8 rounded-full bg-ink-800 flex items-center justify-center text-ink-50 text-xs font-medium flex-shrink-0">
                    {(ca?.displayName || 'U').slice(0,2).toUpperCase()}
                  </div>
                </Link>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Link href={`/profile/${ca?.username}`}
                      className="font-medium text-ink-900 text-sm hover:underline">
                      {ca?.displayName}
                    </Link>
                    <span className="text-ink-400 text-xs">@{ca?.username}</span>
                    <span className="text-ink-300 text-xs">·</span>
                    <span className="text-ink-400 text-xs">
                      {formatRelativeTime(new Date((c as any).created_at))}
                    </span>
                  </div>
                  <p className="text-ink-700 text-sm mt-1 leading-relaxed">{c.content}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
