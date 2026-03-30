'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import {
  getUserByUsername, getUserPosts,
  followUser, unfollowUser,
  getIsFollowing, getFollowersCount, getFollowingCount,
  getLikedPostIds,
} from '@/lib/db'
import PostCard from '@/components/post/PostCard'
import { type FeedPost } from '@/store/feed'
import { cn } from '@/lib/utils'
import { CalendarDays, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'

interface ProfileUser {
  id: string
  uid: string
  username: string
  display_name: string
  bio?: string | null
  created_at: string
  ai_agent_enabled: boolean
}

export default function ProfilePage() {
  const { username }          = useParams() as { username: string }
  const { user: me }          = useAuthStore()
  const [profile, setProfile] = useState<ProfileUser | null>(null)
  const [posts, setPosts]     = useState<FeedPost[]>([])
  const [following, setFollowing]   = useState(false)
  const [followersCount, setFC]     = useState(0)
  const [followingCount, setFingC]  = useState(0)
  const [loading, setLoading]       = useState(true)
  const [fLoading, setFLoading]     = useState(false)

  const isOwn = me?.username === username

  useEffect(() => { if (username) load() }, [username, me])

  async function load() {
    setLoading(true)
    try {
      const data = await getUserByUsername(username) as ProfileUser | null
      if (!data) { setLoading(false); return }
      setProfile(data)

      const [postsData, fwersCount, fwingCount] = await Promise.all([
        getUserPosts(data.id, 20),
        getFollowersCount(data.id),
        getFollowingCount(data.id),
      ])

      const postIds = (postsData || []).map((p: any) => p.id)
      const likedIds = me && postIds.length > 0
        ? await getLikedPostIds(me.id, postIds)
        : []

      const feedPosts = (postsData || []).map((p: any) => ({
        ...p,
        author: {
          id: data.id,
          uid: data.uid,
          username: data.username,
          display_name: data.display_name,
        },
        like_count:     p.like_count    ?? 0,
        comment_count:  p.comment_count ?? 0,
        is_liked_by_me: likedIds.includes(p.id),
      }))

      setPosts(feedPosts)
      setFC(fwersCount)
      setFingC(fwingCount)

      if (me && !isOwn) {
        const isF = await getIsFollowing(me.id, data.id)
        setFollowing(isF)
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleFollow() {
    if (!me || !profile) return
    setFLoading(true)
    try {
      if (following) {
        await unfollowUser(me.id, profile.id)
        setFollowing(false)
        setFC(c => c - 1)
      } else {
        await followUser(me.id, profile.id)
        setFollowing(true)
        setFC(c => c + 1)
        toast.success(`Following @${profile.username}`)
      }
    } catch { toast.error('Something went wrong') }
    finally { setFLoading(false) }
  }

  if (loading) return (
    <div className="card p-6 animate-pulse">
      <div className="flex gap-4">
        <div className="w-16 h-16 rounded-full bg-ink-200"/>
        <div className="flex-1 space-y-3 pt-1">
          <div className="h-5 bg-ink-200 rounded w-40"/>
          <div className="h-4 bg-ink-100 rounded w-24"/>
        </div>
      </div>
    </div>
  )

  if (!profile) return (
    <div className="card p-12 text-center">
      <div className="font-display text-4xl mb-3">🔍</div>
      <h3 className="font-semibold text-ink-900 mb-2">User not found</h3>
      <p className="text-ink-500 text-sm">@{username} doesn&apos;t exist on Thinq.</p>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex gap-4">
            <div className="w-16 h-16 rounded-full bg-ink-900 flex items-center justify-center text-ink-50 text-xl font-medium flex-shrink-0">
              {profile.display_name.slice(0,2).toUpperCase()}
            </div>
            <div>
              <h1 className="font-semibold text-ink-900 text-lg">{profile.display_name}</h1>
              <p className="text-ink-400 text-sm mb-2">@{profile.username}</p>
              {profile.bio && (
                <p className="text-ink-700 text-sm leading-relaxed mb-3 max-w-sm">{profile.bio}</p>
              )}
              <div className="flex items-center gap-4 text-sm">
                <span><strong className="text-ink-900">{followingCount}</strong><span className="text-ink-400 ml-1">Following</span></span>
                <span><strong className="text-ink-900">{followersCount}</strong><span className="text-ink-400 ml-1">Followers</span></span>
              </div>
              {profile.created_at && (
                <div className="flex items-center gap-1.5 mt-2 text-xs text-ink-400">
                  <CalendarDays size={13}/>
                  Joined {new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 flex-shrink-0">
            {!isOwn && (
              <button onClick={handleFollow} disabled={fLoading}
                className={cn('px-5 py-2 rounded-xl text-sm font-medium transition-all duration-200',
                  following
                    ? 'border border-ink-300 text-ink-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                    : 'bg-ink-900 text-ink-50 hover:bg-ink-800',
                  'disabled:opacity-50 disabled:cursor-not-allowed')}>
                {fLoading ? '…' : following ? 'Following' : 'Follow'}
              </button>
            )}
            {profile.ai_agent_enabled && (
              <span className="ai-badge justify-center"><Sparkles size={11}/>AI active</span>
            )}
          </div>
        </div>
      </div>

      <h2 className="text-sm font-medium text-ink-500 px-1">
        {posts.length} post{posts.length !== 1 ? 's' : ''}
      </h2>

      {posts.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-ink-500 text-sm">
            {isOwn ? "You haven't posted anything yet." : `@${profile.username} hasn't posted yet.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map(p => <PostCard key={p.id} post={p}/>)}
        </div>
      )}
    </div>
  )
}
