import type {
  AuthResponse,
  DashboardStats,
  DictionaryEntry,
  DictionaryListResponse,
  HandLandmarkPoint,
  HistoryItem,
  HistoryListResponse,
  LiveTranslationResponse,
  PipelineStatus,
  TextToSignResponse,
  UserProfile,
} from '../types'

const TOKEN_KEY = 'signbridge_auth_token'
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    })
  } catch {
    throw new ApiError('Cannot reach the SignBridge server. Please ensure the backend API is running.', 0)
  }

  if (res.status === 204) {
    return undefined as T
  }

  let data: unknown = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { detail: text }
    }
  }

  if (!res.ok) {
    const detail =
      data && typeof data === 'object' && 'detail' in data
        ? Array.isArray((data as { detail: unknown }).detail)
          ? (data as { detail: { msg?: string }[] }).detail.map((d) => d.msg || 'Invalid input').join('. ')
          : String((data as { detail: unknown }).detail)
        : `Request failed with status ${res.status}`
    throw new ApiError(detail, res.status)
  }

  return data as T
}

export const api = {
  health: () => request<{ status: string; service: string; version: string }>('/api/health'),

  auth: {
    register: (full_name: string, email: string, password: string) =>
      request<AuthResponse>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ full_name, email, password }),
      }),
    login: (email: string, password: string) =>
      request<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    me: () => request<UserProfile>('/api/auth/me'),
    updateProfile: (patch: Partial<UserProfile>) =>
      request<UserProfile>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(patch),
      }),
    forgotPassword: (email: string) =>
      request<{ message: string; dev_reset_token?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    resetPassword: (token: string, new_password: string) =>
      request<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password }),
      }),
  },

  dashboard: {
    stats: () => request<DashboardStats>('/api/dashboard/stats'),
  },

  dictionary: {
    list: (q = '', category = 'All', liveOnly = false) => {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      if (category && category !== 'All') params.set('category', category)
      if (liveOnly) params.set('live_only', 'true')
      const qs = params.toString()
      return request<DictionaryListResponse>(`/api/dictionary${qs ? `?${qs}` : ''}`)
    },
    get: (slug: string) => request<DictionaryEntry>(`/api/dictionary/${encodeURIComponent(slug)}`),
  },

  translate: {
    status: () => request<PipelineStatus>('/api/translate/status'),
    liveFrame: (image_base64: string, session_id = 'web-session') =>
      request<LiveTranslationResponse>('/api/translate/live', {
        method: 'POST',
        body: JSON.stringify({ image_base64, session_id, include_landmarks: true }),
      }),
    resetSession: (session_id = 'web-session') =>
      request<{ message: string }>(`/api/translate/reset-session?session_id=${encodeURIComponent(session_id)}`, {
        method: 'POST',
      }),
    textToSign: (text: string, language = 'ISL') =>
      request<TextToSignResponse>('/api/translate/text-to-sign', {
        method: 'POST',
        body: JSON.stringify({ text, language }),
      }),
    collectSample: (label: string, handedness: string, landmarks: HandLandmarkPoint[]) =>
      request<{ message: string; label: string; label_count: number }>('/api/translate/collect-sample', {
        method: 'POST',
        body: JSON.stringify({ label, handedness, landmarks }),
      }),
    datasetStats: () =>
      request<{ total_samples: number; classes: { label: string; count: number }[] }>('/api/translate/dataset-stats'),
  },

  history: {
    list: (q = '', sourceType = 'all') => {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      if (sourceType && sourceType !== 'all') params.set('source_type', sourceType)
      const qs = params.toString()
      return request<HistoryListResponse>(`/api/history${qs ? `?${qs}` : ''}`)
    },
    create: (payload: {
      source_type: 'live' | 'text_to_sign' | 'voice_to_text'
      input_text: string
      output_text: string
      recognized_sign?: string | null
      confidence?: number | null
      mode?: string
      language?: string
      metadata?: Record<string, unknown> | null
    }) =>
      request<HistoryItem>('/api/history', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    delete: (id: number) =>
      request<void>(`/api/history/${id}`, {
        method: 'DELETE',
      }),
    clearAll: () =>
      request<{ deleted: number; message: string }>('/api/history', {
        method: 'DELETE',
      }),
  },
}
