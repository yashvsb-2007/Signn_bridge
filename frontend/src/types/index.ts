export interface UserProfile {
  id: number
  full_name: string
  email: string
  preferred_language: 'ISL' | 'ISL-EN' | 'EN'
  speech_rate: number
  speech_pitch: number
  auto_speak: boolean
  high_contrast: boolean
  large_text: boolean
  reduce_motion: boolean
  theme: 'light' | 'dark' | 'system'
  created_at: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: UserProfile
}

export interface DictionaryEntry {
  id: number
  slug: string
  word: string
  category: string
  difficulty: string
  hand_count: number
  handshape: string
  location: string
  movement: string
  non_manual_signal: string
  description: string
  usage_example: string
  reference_url: string
  visual_key: string
  aliases: string[]
  is_verified: boolean
  supported_in_live: boolean
}

export interface DictionaryListResponse {
  items: DictionaryEntry[]
  total: number
  categories: { name: string; count: number }[]
}

export interface HistoryItem {
  id: number
  source_type: 'live' | 'text_to_sign' | 'voice_to_text'
  input_text: string
  output_text: string
  recognized_sign: string | null
  confidence: number | null
  mode: string
  language: string
  metadata: Record<string, unknown> | null
  created_at: string
}

export interface HistoryListResponse {
  items: HistoryItem[]
  total: number
}

export interface HandLandmarkPoint {
  x: number
  y: number
  z: number
}

export interface DetectedHand {
  handedness: string
  score: number
  landmarks: HandLandmarkPoint[]
}

export interface LiveTranslationResponse {
  detected: boolean
  hands_count: number
  hands: DetectedHand[]
  recognized_sign: string | null
  display_text: string | null
  confidence: number
  smoothed_sign: string | null
  stability: number
  mode: string
  mode_label: string
  pipeline_ready: boolean
  message: string
  top_candidates: { sign: string; display_text: string; confidence: number }[]
  processing_ms: number
}

export interface PipelineStatus {
  opencv_available: boolean
  mediapipe_available: boolean
  mediapipe_mode: string
  trained_model_loaded: boolean
  model_type: string
  active_mode: string
  active_mode_label: string
  confidence_threshold: number
  supported_live_gestures: string[]
  dataset_sample_count: number
  note: string
}

export interface SignTokenResult {
  token: string
  matched_word: string | null
  supported: boolean
  entry: DictionaryEntry | null
  reason: string | null
}

export interface TextToSignResponse {
  input_text: string
  language: string
  tokens: SignTokenResult[]
  supported_count: number
  unsupported_count: number
  unsupported_words: string[]
  coverage_percent: number
}

export interface DashboardStats {
  total_translations: number
  live_count: number
  text_to_sign_count: number
  voice_to_text_count: number
  supported_dictionary_count: number
  supported_live_count: number
  recent_activity: HistoryItem[]
  frequently_used_signs: { sign: string; count: number }[]
  activity_last_7_days: { date: string; label: string; count: number }[]
}
