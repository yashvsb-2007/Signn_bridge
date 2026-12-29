import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'

export interface Preferences {
  preferred_language: 'ISL' | 'ISL-EN' | 'EN'
  speech_rate: number
  speech_pitch: number
  auto_speak: boolean
  high_contrast: boolean
  large_text: boolean
  reduce_motion: boolean
  theme: 'light' | 'dark' | 'system'
}

const PREFS_KEY = 'signbridge_preferences'

const DEFAULT_PREFS: Preferences = {
  preferred_language: 'ISL',
  speech_rate: 1.0,
  speech_pitch: 1.0,
  auto_speak: false,
  high_contrast: false,
  large_text: false,
  reduce_motion: false,
  theme: 'light',
}

interface PreferencesContextValue {
  prefs: Preferences
  updatePrefs: (patch: Partial<Preferences>) => void
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

function loadLocalPrefs(): Preferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_PREFS
  }
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [prefs, setPrefs] = useState<Preferences>(() => loadLocalPrefs())

  useEffect(() => {
    if (user) {
      const merged: Preferences = {
        preferred_language: user.preferred_language,
        speech_rate: user.speech_rate,
        speech_pitch: user.speech_pitch,
        auto_speak: user.auto_speak,
        high_contrast: user.high_contrast,
        large_text: user.large_text,
        reduce_motion: user.reduce_motion,
        theme: user.theme,
      }
      setPrefs(merged)
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(merged))
      } catch {
        // ignore
      }
    }
  }, [user])

  useEffect(() => {
    const root = document.documentElement
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const isDark = prefs.theme === 'dark' || (prefs.theme === 'system' && prefersDark)

    root.classList.toggle('dark', isDark)
    root.classList.toggle('large-text', prefs.large_text)
    root.classList.toggle('high-contrast', prefs.high_contrast)
    root.classList.toggle('reduce-motion', prefs.reduce_motion)
  }, [prefs])

  const updatePrefs = useCallback((patch: Partial<Preferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }, [])

  return <PreferencesContext.Provider value={{ prefs, updatePrefs }}>{children}</PreferencesContext.Provider>
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider')
  return ctx
}
