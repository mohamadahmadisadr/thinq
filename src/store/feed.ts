import { create } from 'zustand'
import { getFeed, createPost, deletePost, likePost, unlikePost, getLikedPostIds } from '@/lib/db'

interface Author {
  id: string; uid: string; username: string; display_name: string
}

export interface FeedPost {
  id: string
  author_id: string
  author: Author
  content: string
  post_type: string
  created_at: string
  like_count: number
  comment_count: number
  is_deleted: boolean
  ai_generated: boolean
  is_liked_by_me: boolean
}

interface FeedStore {
  posts:   FeedPost[]
  loading: boolean
  error:   string | null
  load:    (userId: string) => Promise<void>
  addPost: (authorId: string, content: string) => Promise<void>
  remove:  (postId: string) => Promise<void>
  toggleLike: (postId: string, userId: string, isLiked: boolean) => Promise<void>
  clearError: () => void
}

export const useFeedStore = create<FeedStore>((set, get) => ({
  posts:   [],
  loading: true,
  error:   null,

  load: async (userId) => {
    set({ loading: true, error: null })
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Feed load timeout')), 15000)
    )
    try {
      const rawPosts = await Promise.race([
        (async () => {
          const rawPosts = await getFeed(userId, 30) as FeedPost[]
          const postIds = rawPosts.map(p => p.id)
          const likedIds = postIds.length > 0 ? await getLikedPostIds(userId, postIds) : []
          return rawPosts.map(p => ({ ...p, is_liked_by_me: likedIds.includes(p.id) }))
        })(),
        timeoutPromise
      ]) as FeedPost[]
      set({ posts: rawPosts, loading: false })
    } catch (err) {
      set({ error: 'Failed to load feed', loading: false })
    }
  },

  addPost: async (authorId, content) => {
    try {
      await createPost(authorId, content)
      await get().load(authorId)
    } catch (err) {
      set({ error: 'Failed to post', loading: false })
      throw err
    }
  },

  remove: async (postId) => {
    const originalPosts = get().posts
    set(s => ({ posts: s.posts.filter(p => p.id !== postId) }))
    try {
      await deletePost(postId)
    } catch (err) {
      set({ posts: originalPosts, error: 'Failed to delete post', loading: false })
      throw err
    }
  },

  toggleLike: async (postId, userId, isLiked) => {
    set(s => ({
      posts: s.posts.map(p => p.id === postId
        ? { ...p, is_liked_by_me: !isLiked, like_count: isLiked ? p.like_count - 1 : p.like_count + 1 }
        : p
      )
    }))
    try {
      if (isLiked) await unlikePost(userId, postId)
      else         await likePost(userId, postId)
    } catch {
      set(s => ({
        posts: s.posts.map(p => p.id === postId
          ? { ...p, is_liked_by_me: isLiked, like_count: isLiked ? p.like_count + 1 : p.like_count - 1 }
          : p
        )
      }))
    }
  },

  clearError: () => set({ error: null }),
}))