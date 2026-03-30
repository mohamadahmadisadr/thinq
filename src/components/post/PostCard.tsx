'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { useFeedStore, type FeedPost } from '@/store/feed'
import { cn } from '@/lib/utils'
import { Heart, MessageCircle, Trash2, MoreHorizontal, Sparkles } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'
import toast from 'react-hot-toast'
import { likePost, unlikePost } from '@/lib/db'

export default function PostCard({ post }: { post: FeedPost }) {
  const { user }               = useAuthStore()
  const { toggleLike, remove } = useFeedStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [likeAnim, setLikeAnim] = useState(false)
  const [localLiked, setLocalLiked] = useState(post.is_liked_by_me)
  const [localLikeCount, setLocalLikeCount] = useState(post.like_count)

  const isOwner = user?.id === post.author_id
  const a = post.author

  async function handleLike() {
    if (!user) return
    setLikeAnim(true)
    setTimeout(() => setLikeAnim(false), 300)
    const wasLiked = localLiked
    setLocalLiked(!wasLiked)
    setLocalLikeCount(c => wasLiked ? c - 1 : c + 1)
    try {
      if (wasLiked) await unlikePost(user.id, post.id)
      else await likePost(user.id, post.id)
    } catch {
      setLocalLiked(wasLiked)
      setLocalLikeCount(c => wasLiked ? c + 1 : c - 1)
      toast.error('Failed to update like')
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this post?')) return
    try { await remove(post.id); toast.success('Deleted') }
    catch { toast.error('Failed to delete') }
  }

  return (
    <article className="card p-5 hover:border-ink-300 transition-all duration-200 animate-slide-up">
      <div className="flex gap-3">
        <Link href={`/profile/${a?.username}`} className="flex-shrink-0">
          <div className="w-9 h-9 rounded-full bg-ink-900 flex items-center justify-center text-ink-50 text-sm font-medium hover:opacity-80 transition-opacity">
            {(a?.display_name || 'U').slice(0,2).toUpperCase()}
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <Link href={`/profile/${a?.username}`} className="font-medium text-ink-900 hover:underline text-sm truncate">
                {a?.display_name || 'Unknown'}
              </Link>
              <span className="text-ink-400 text-sm">@{a?.username}</span>
              <span className="text-ink-300 text-sm">·</span>
              <span className="text-ink-400 text-sm">{formatRelativeTime(new Date(post.created_at))}</span>
              {post.ai_generated && <span className="ai-badge"><Sparkles size={10}/>AI</span>}
            </div>

            {isOwner && (
              <div className="relative flex-shrink-0">
                <button onClick={() => setMenuOpen(!menuOpen)}
                  className="text-ink-400 hover:text-ink-700 p-1 rounded-lg hover:bg-ink-100 transition-colors">
                  <MoreHorizontal size={17}/>
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)}/>
                    <div className="absolute right-0 top-8 z-20 bg-white border border-ink-200 rounded-xl shadow-lg overflow-hidden min-w-[140px]">
                      <button onClick={() => { setMenuOpen(false); handleDelete() }}
                        className="flex items-center gap-2 w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors">
                        <Trash2 size={15}/>Delete post
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <Link href={`/post/${post.id}`}>
            <p className="post-content mt-2 hover:text-ink-700 transition-colors cursor-pointer">{post.content}</p>
          </Link>

          <div className="flex items-center gap-5 mt-4">
            <button onClick={handleLike}
              className={cn('flex items-center gap-1.5 text-sm transition-all duration-200',
              localLiked ? 'text-red-500' : 'text-ink-400 hover:text-red-400')}>
            <Heart size={17} className={cn('transition-transform duration-150',
              likeAnim && 'scale-125', localLiked && 'fill-current')}/>
            <span className="tabular-nums">{localLikeCount || 0}</span>
            </button>
            <Link href={`/post/${post.id}`}
              className="flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-700 transition-colors">
              <MessageCircle size={17}/>
              <span className="tabular-nums">{post.comment_count || 0}</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}
