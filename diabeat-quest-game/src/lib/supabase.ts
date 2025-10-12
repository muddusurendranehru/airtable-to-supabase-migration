import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database Types (based on your schema)
export interface GamingPlayer {
  id: string
  player_id: number
  player_name: string
  email: string
  program_status: 'active' | 'paused' | 'completed' | 'inactive'
  current_level: number
  total_xp: number
  gold_tokens: number
  current_streak: number
  health_score: number
  program_completion_rate: number
  created_at: string
  updated_at: string
}

export interface GamingAchievement {
  id: string
  achievement_code: string
  achievement_name: string
  achievement_description: string
  category: string
  unlock_condition: any
  token_reward: number
  xp_reward: number
  translations: any
  created_at: string
}

export interface DailyQuest {
  id: string
  player_id: string
  quest_date: string
  quest_type: string
  target_value: number
  current_progress: number
  completion_status: 'pending' | 'completed' | 'failed'
  quest_data: any
  xp_reward: number
  token_reward: number
  completed_at?: string
  created_at: string
}

// Auth helper functions
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export const signInWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`
    }
  })
  return { data, error }
}

export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  return { error }
}