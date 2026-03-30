import { supabase } from './supabase'

// ── USERS ──

export async function createUserProfile(uid: string, username: string, displayName: string) {
  const { data, error } = await supabase
    .from('users')
    .insert({ uid, username, display_name: displayName })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getUserByUid(uid: string) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('uid', uid)
      .maybeSingle()
    
    if (error) {
      console.error('❌ Database error fetching user:', error)
      return null
    }
    console.log('✅ User profile fetched:', data?.username)
    return data
  } catch (err) {
    console.error('❌ getUserByUid error:', err)
    return null
  }
}

export async function getUserByUsername(username: string) {
  const { data } = await supabase
    .from('users')
    .select('*')
    .eq('username', username)
    .maybeSingle()
  return data
}

export async function searchUsers(query: string) {
  const { data } = await supabase
    .from('users')
    .select('id, uid, username, display_name, bio, ai_agent_enabled')
    .ilike('username', `${query}%`)
    .limit(10)
  return data ?? []
}

export async function updateProfile(id: string, displayName?: string, bio?: string) {
  const { error } = await supabase
    .from('users')
    .update({ display_name: displayName, bio })
    .eq('id', id)
  if (error) throw error
}

export async function checkUsernameAvailable(username: string): Promise<boolean> {
  const { data } = await supabase
    .from('users')
    .select('id')
    .eq('username', username)
    .maybeSingle()
  return !data
}

// ── POSTS ──

export async function createPost(authorId: string, content: string, postType = 'standard') {
  const { data, error } = await supabase
    .from('posts')
    .insert({ author_id: authorId, content, post_type: postType })
    .select('id')
    .single()
  if (error) throw error
  return data
}

export async function deletePost(id: string) {
  const { error } = await supabase
    .from('posts')
    .update({ is_deleted: true })
    .eq('id', id)
  if (error) throw error
}

export async function getPost(id: string) {
  const { data } = await supabase
    .from('posts')
    .select('id, author_id, content, post_type, created_at, like_count, comment_count, is_deleted, ai_generated, author:users!posts_author_id_fkey(id, uid, username, display_name)')
    .eq('id', id)
    .eq('is_deleted', false)
    .maybeSingle()
  if (!data) return null
  return { ...data, author: Array.isArray(data.author) ? data.author[0] : data.author }
}

export async function getFeed(userId: string, limit = 30) {
  const { data: follows } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', userId)

  const followingIds = follows?.map(f => f.following_id) ?? []
  const allIds = Array.from(new Set([...followingIds, userId]))

  const { data } = await supabase
    .from('posts')
    .select('id, author_id, content, post_type, created_at, like_count, comment_count, is_deleted, ai_generated, author:users!posts_author_id_fkey(id, uid, username, display_name)')
    .in('author_id', allIds)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
    .limit(limit)

  return (data ?? []).map((p: any) => ({
    ...p,
    author: Array.isArray(p.author) ? p.author[0] : p.author
  }))
}

export async function getUserPosts(authorId: string, limit = 20) {
  const { data } = await supabase
    .from('posts')
    .select('id, author_id, content, post_type, created_at, like_count, comment_count, is_deleted, ai_generated, author:users!posts_author_id_fkey(id, uid, username, display_name)')
    .eq('author_id', authorId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
    .limit(limit)

  return (data ?? []).map((p: any) => ({
    ...p,
    author: Array.isArray(p.author) ? p.author[0] : p.author
  }))
}

// ── LIKES ──

export async function likePost(userId: string, postId: string) {
  // Check if like already exists
  const { data: existing } = await supabase
    .from('likes')
    .select('id')
    .eq('user_id', userId)
    .eq('post_id', postId)
    .maybeSingle()
  
  if (existing) return // Already liked, don't increment again

  const { error } = await supabase
    .from('likes')
    .insert({ user_id: userId, post_id: postId })
  if (error) throw error
  await supabase.rpc('increment_like_count', { post_id: postId })
}

export async function unlikePost(userId: string, postId: string) {
  const { error } = await supabase
    .from('likes')
    .delete()
    .eq('user_id', userId)
    .eq('post_id', postId)
  if (error) throw error
  await supabase.rpc('decrement_like_count', { post_id: postId })
}

export async function getLikedPostIds(userId: string, postIds: string[]): Promise<string[]> {
  if (postIds.length === 0) return []
  const { data } = await supabase
    .from('likes')
    .select('post_id')
    .eq('user_id', userId)
    .in('post_id', postIds)
  return data?.map(l => l.post_id) ?? []
}

// ── FOLLOWS ──

export async function followUser(followerId: string, followingId: string) {
  const { error } = await supabase
    .from('follows')
    .upsert({ follower_id: followerId, following_id: followingId }, { onConflict: 'follower_id,following_id' })
  if (error) throw error
}

export async function unfollowUser(followerId: string, followingId: string) {
  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', followerId)
    .eq('following_id', followingId)
  if (error) throw error
}

export async function getIsFollowing(followerId: string, followingId: string): Promise<boolean> {
  const { data } = await supabase
    .from('follows')
    .select('follower_id')
    .eq('follower_id', followerId)
    .eq('following_id', followingId)
    .maybeSingle()
  return !!data
}

export async function getFollowersCount(userId: string): Promise<number> {
  const { count } = await supabase
    .from('follows')
    .select('*', { count: 'exact', head: true })
    .eq('following_id', userId)
  return count ?? 0
}

export async function getFollowingCount(userId: string): Promise<number> {
  const { count } = await supabase
    .from('follows')
    .select('*', { count: 'exact', head: true })
    .eq('follower_id', userId)
  return count ?? 0
}

// ── COMMENTS ──

export async function addComment(postId: string, authorId: string, content: string) {
  const { data, error } = await supabase
    .from('comments')
    .insert({ post_id: postId, author_id: authorId, content })
    .select('id')
    .single()
  if (error) throw error
  await supabase.rpc('increment_comment_count', { post_id: postId })
  return data
}

export async function getComments(postId: string) {
  const { data } = await supabase
    .from('comments')
    .select('id, post_id, author_id, content, created_at, is_deleted, ai_generated, author:users!comments_author_id_fkey(id, uid, username, display_name)')
    .eq('post_id', postId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: true })
  return (data ?? []).map((c: any) => ({
    ...c,
    author: Array.isArray(c.author) ? c.author[0] : c.author
  }))
}

// ── NOTIFICATIONS ──

export async function getNotifications(recipientId: string, limit = 30) {
  const { data } = await supabase
    .from('notifications')
    .select('id, type, is_read, created_at, message, sender:users!notifications_sender_id_fkey(id, uid, username, display_name), post:posts(id)')
    .eq('recipient_id', recipientId)
    .order('created_at', { ascending: false })
    .limit(limit)
  return (data ?? []).map((n: any) => ({
    ...n,
    sender: Array.isArray(n.sender) ? n.sender[0] : n.sender,
    post:   Array.isArray(n.post)   ? n.post[0]   : n.post,
  }))
}

export async function markNotificationRead(id: string) {
  await supabase.from('notifications').update({ is_read: true }).eq('id', id)
}

// ── AI READY (Phase 3) ──

export async function savePersonalityProfile(id: string, personalityProfile: string, onboardingData?: string) {
  await supabase
    .from('users')
    .update({
      personality_profile: personalityProfile,
      onboarding_data: onboardingData,
      onboarding_completed: true,
    })
    .eq('id', id)
}

export async function setAiAgentEnabled(id: string, enabled: boolean) {
  await supabase.from('users').update({ ai_agent_enabled: enabled }).eq('id', id)
}
