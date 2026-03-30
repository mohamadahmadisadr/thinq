import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { createUserProfile, getUserByUid, checkUsernameAvailable } from '@/lib/db'

interface ThinqUser {
  id: string
  uid: string
  username: string
  display_name: string
  bio?: string | null
  ai_agent_enabled: boolean
  onboarding_completed: boolean
  personality_profile?: string | null
}

type AuthState = 'loading' | 'authenticated' | 'unauthenticated'

interface AuthStore {
  user:      ThinqUser | null
  status:    AuthState
  error:     string | null
  signUp:    (email: string, password: string, username: string, displayName: string) => Promise<void>
  signIn:    (email: string, password: string) => Promise<void>
  signOut:   () => Promise<void>
  clearError: () => void
  init:      () => () => void
}

// Global initialization state to prevent multiple concurrent init() calls
let initializationPromise: Promise<void> | null = null
let hasInitialized = false

// Retry logic for fetching user profile with exponential backoff
async function fetchUserWithRetry(uid: string, maxRetries = 2): Promise<ThinqUser | null> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const user = await getUserByUid(uid)
      if (user) {
        console.log(`✅ User profile loaded on attempt ${attempt + 1}:`, user.username)
        return user
      } else if (attempt < maxRetries) {
        console.warn(`⚠️  User not found, retrying (attempt ${attempt + 1}/${maxRetries})...`)
        // Exponential backoff: 500ms, 1000ms
        await new Promise(resolve => setTimeout(resolve, 500 * Math.pow(2, attempt)))
      } else {
        console.warn(`❌ User profile not found after ${maxRetries + 1} attempts`)
        return null
      }
    } catch (err) {
      console.error(`❌ Error fetching user on attempt ${attempt + 1}:`, err)
      if (attempt < maxRetries) {
        // Exponential backoff before retry
        await new Promise(resolve => setTimeout(resolve, 500 * Math.pow(2, attempt)))
      } else {
        // After all retries, give up
        return null
      }
    }
  }
  return null
}

// Core initialization logic - simplified for clarity
async function performInitialization(set: any): Promise<void> {
  if (hasInitialized) {
    console.log('🔄 Already initialized, skipping')
    return
  }

  console.log('🔄 Starting auth initialization...')
  let initialized = false
  let timeout: NodeJS.Timeout | null = null

  try {
    // Check localStorage first for instant feedback
    if (typeof window !== 'undefined') {
      const sessionStr = localStorage.getItem('sb-yeaxlagkmlsrfdrofyld-auth-token')
      if (sessionStr) {
        console.log('✅ Found session in localStorage')
      } else {
        console.log('❌ No session in localStorage')
      }
    }

    // Set timeout to 30 seconds
    timeout = setTimeout(() => {
      if (!initialized) {
        console.warn('⏱️  Auth timeout - setting to unauthenticated')
        set({ status: 'unauthenticated' })
        initialized = true
      }
    }, 30000)

    // Get current session
    console.log('📋 Checking current session...')
    const { data: { session } } = await supabase.auth.getSession()
    
    if (!initialized) {
      if (session?.user) {
        console.log('✅ Session found with user:', session.user.email)
        const user = await fetchUserWithRetry(session.user.id)
        if (user) {
          console.log('✅ User profile found, setting authenticated')
          set({ user, status: 'authenticated' })
        } else {
          console.warn('⚠️  Session exists but profile not found')
          set({ status: 'loading' })
        }
      } else {
        console.log('❌ No session found')
        set({ status: 'unauthenticated' })
      }
      initialized = true
      if (timeout) clearTimeout(timeout)
    }

    // Also listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔐 Auth state change:', event)
      if (session?.user && !initialized) {
        const user = await fetchUserWithRetry(session.user.id)
        if (user) {
          set({ user, status: 'authenticated' })
        }
      } else if (!session && !initialized) {
        set({ status: 'unauthenticated' })
      }
      if (!initialized) initialized = true
    })

    // Cleanup on completion
    hasInitialized = true
    console.log('✅ Initialization complete')
  } catch (error) {
    console.error('❌ Init error:', error)
    if (!initialized) {
      set({ status: 'unauthenticated' })
      initialized = true
    }
  }
}

export const useAuthStore = create<AuthStore>((set) => ({
  user:   null,
  status: 'loading',
  error:  null,

  init: () => {
    console.log('🚀 init() called')
    
    // Only initialize once
    if (!initializationPromise) {
      console.log('🔄 Starting initialization promise')
      initializationPromise = performInitialization(set)
    } else {
      console.log('🔄 Reusing initialization promise')
    }

    // Return a no-op cleanup function
    return () => { /* cleanup handled inside performInitialization */ }
  },

  signUp: async (email, password, username, displayName) => {
    console.log('📝 Starting sign up for:', email)
    set({ error: null })
    try {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      if (!data.user) throw new Error('No user returned from signup')

      console.log('✅ Auth signup successful, creating user profile...')
      // Create profile in users table
      await createUserProfile(data.user.id, username, displayName)
      console.log('✅ User profile created, fetching user data...')
      
      const user = await fetchUserWithRetry(data.user.id)
      set({ user, status: user ? 'authenticated' : 'loading' })
      console.log('✅ Signup complete, user:', user?.username)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign up failed'
      console.error('❌ Sign up error:', msg)
      set({ error: formatError(msg) })
      throw err
    }
  },

  signIn: async (email, password) => {
    console.log('🔐 Starting sign in for:', email)
    set({ error: null })
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      console.log('✅ Auth sign in successful, fetching user profile...')
      const user = await getUserByUid(data.user.id)
      console.log('✅ User profile loaded:', user?.username)
      set({ user, status: 'authenticated' })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign in failed'
      console.error('❌ Sign in error:', msg)
      set({ error: formatError(msg) })
      throw err
    }
  },

  signOut: async () => {
    console.log('🚪 Signing out...')
    await supabase.auth.signOut()
    set({ user: null, status: 'unauthenticated' })
    // Reset initialization state to allow re-initialization on next login
    hasInitialized = false
    initializationPromise = null
    console.log('✅ Signed out successfully')
  },

  clearError: () => set({ error: null }),
}))

function formatError(msg: string): string {
  if (msg.includes('already registered'))     return 'This email is already registered'
  if (msg.includes('Invalid login'))           return 'Invalid email or password'
  if (msg.includes('weak-password'))           return 'Password must be at least 6 characters'
  if (msg.includes('invalid email'))           return 'Invalid email address'
  if (msg.includes('Email not confirmed'))     return 'Please confirm your email first'
  return msg || 'Something went wrong. Please try again.'
}
