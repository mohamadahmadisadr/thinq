export interface User {
  id: string
  uid: string
  username: string
  displayName: string
  bio?: string | null
  createdAt: Date
  personalityProfile?: string | null
  aiAgentEnabled: boolean
  onboardingCompleted: boolean
}

export interface Post {
  id: string
  authorUid: string
  author: { uid: string; username: string; displayName: string }
  content: string
  postType: 'standard' | 'thread_start' | 'thread_reply'
  createdAt: Date
  likeCount: number
  commentCount: number
  isDeleted: boolean
  isLikedByMe?: boolean
  aiGenerated: boolean
}

export interface Comment {
  id: string
  postId: string
  author: { uid: string; username: string; displayName: string }
  content: string
  createdAt: Date
  isDeleted: boolean
  aiGenerated: boolean
}

export interface Notification {
  id: string
  type: 'like' | 'comment' | 'follow' | 'ai_action' | 'mention'
  isRead: boolean
  createdAt: Date
  message?: string | null
  sender?: { uid: string; username: string; displayName: string } | null
  post?: { id: string } | null
}

export interface PersonalityProfile {
  tone: string
  topics: string[]
  humorStyle: string
  postStyle: string
  values: string[]
  avoid: string[]
  boldness: 'low' | 'medium' | 'high'
}

export type AuthState = 'loading' | 'authenticated' | 'unauthenticated'
