import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Accessibility,
  Cpu,
  LogOut,
  Palette,
  Save,
  User,
  Volume2,
} from 'lucide-react'
import { AppShell } from '../components/layout/AppShell'
import { Badge, Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { speakText } from '../lib/utils'
import type { PipelineStatus } from '../types'

export function SettingsPage() {
  const { user, logout, updateUserLocal } = useAuth()
  const { prefs, updatePrefs } = usePreferences()
  const toast = useToast()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(user?.full_name ?? '')
  const [saving, setSaving] = useState(false)
  const [pipeline, setPipeline] = useState<PipelineStatus | null>(null)

  useEffect(() => {
    setFullName(user?.full_name ?? '')
  }, [user])

  useEffect(() => {
    api.translate.status().then(setPipeline).catch(() => {})
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (user) {
        const updated = await api.auth.updateProfile({
          full_name: fullName.trim() || user.full_name,
          ...prefs,
        })
        updateUserLocal(updated)
      }
      toast.success('Settings saved successfully.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppShell
      title="Profile & Settings"
      subtitle="Manage your profile, preferred language, speech synthesis, accessibility, and theme."
    >
      <form onSubmit={handleSave} className="max-w-4xl space-y-6">
        {/* Profile */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <User className="h-5 w-5 text-[#4338CA]" />
            <h2 className="text-base font-bold text-[#0F172A] dark:text-white">Profile Information</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={!user}
                placeholder={user ? 'Your name' : 'Sign in to edit profile'}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-2.5 text-sm disabled:opacity-60 focus:border-[#4338CA] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email ?? 'Not signed in'}
                disabled
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Preferred Language
              </label>
              <select
                value={prefs.preferred_language}
                onChange={(e) => updatePrefs({ preferred_language: e.target.value as 'ISL' | 'ISL-EN' | 'EN' })}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-2.5 text-sm focus:border-[#4338CA] focus:outline-none"
              >
                <option value="ISL">Indian Sign Language (ISL)</option>
                <option value="ISL-EN">ISL + English Subtitles</option>
                <option value="EN">English</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Speech Settings */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-[#14B8A6]" />
              <h2 className="text-base font-bold text-[#0F172A] dark:text-white">Speech Settings</h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                speakText('Namaste, welcome to SignBridge.', {
                  rate: prefs.speech_rate,
                  pitch: prefs.speech_pitch,
                })
              }
            >
              Test Voice
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">Speech Rate</span>
                <span className="font-mono text-xs text-[#4338CA]">{prefs.speech_rate.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.1}
                value={prefs.speech_rate}
                onChange={(e) => updatePrefs({ speech_rate: Number(e.target.value) })}
                className="w-full accent-[#4338CA]"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">Speech Pitch</span>
                <span className="font-mono text-xs text-[#4338CA]">{prefs.speech_pitch.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={prefs.speech_pitch}
                onChange={(e) => updatePrefs({ speech_pitch: Number(e.target.value) })}
                className="w-full accent-[#14B8A6]"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/70 px-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-white">Auto-speak live signs</p>
              <p className="text-xs text-slate-500">Automatically read aloud newly stabilized signs in Live Translator.</p>
            </div>
            <input
              type="checkbox"
              checked={prefs.auto_speak}
              onChange={(e) => updatePrefs({ auto_speak: e.target.checked })}
              className="h-4 w-4 rounded accent-[#4338CA]"
            />
          </label>
        </Card>

        {/* Accessibility & Theme */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Accessibility className="h-5 w-5 text-[#4338CA]" />
              <h2 className="text-base font-bold text-[#0F172A] dark:text-white">Accessibility</h2>
            </div>

            {[
              {
                key: 'large_text' as const,
                title: 'Larger text size',
                desc: 'Increases base typography scale for readability.',
              },
              {
                key: 'high_contrast' as const,
                title: 'High contrast mode',
                desc: 'Boosts visual contrast across panels and controls.',
              },
              {
                key: 'reduce_motion' as const,
                title: 'Reduce motion',
                desc: 'Minimizes transitions and animated illustrations.',
              },
            ].map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/70 px-4 py-3 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white">{opt.title}</p>
                  <p className="text-xs text-slate-500">{opt.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[opt.key]}
                  onChange={(e) => updatePrefs({ [opt.key]: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#4338CA]"
                />
              </label>
            ))}
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Palette className="h-5 w-5 text-[#14B8A6]" />
              <h2 className="text-base font-bold text-[#0F172A] dark:text-white">Theme Preference</h2>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {(['light', 'dark', 'system'] as const).map((theme) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => updatePrefs({ theme })}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold capitalize transition-all ${
                    prefs.theme === theme
                      ? 'border-[#4338CA] bg-indigo-50 text-[#4338CA] dark:bg-indigo-950/70 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {theme}
                </button>
              ))}
            </div>

            {pipeline && (
              <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-white">
                  <Cpu className="h-4 w-4 text-[#4338CA]" />
                  AI Pipeline Diagnostics
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={pipeline.opencv_available ? 'emerald' : 'amber'}>
                    OpenCV: {pipeline.opencv_available ? 'Ready' : 'Missing'}
                  </Badge>
                  <Badge variant={pipeline.mediapipe_available ? 'emerald' : 'amber'}>
                    MediaPipe: {pipeline.mediapipe_available ? 'Ready' : 'Missing'}
                  </Badge>
                  <Badge variant={pipeline.trained_model_loaded ? 'teal' : 'indigo'}>
                    Model: {pipeline.trained_model_loaded ? pipeline.model_type : 'Geometric'}
                  </Badge>
                </div>
                <p className="text-slate-500">Collected custom landmark samples: {pipeline.dataset_sample_count}</p>
              </div>
            )}
          </Card>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              logout()
              navigate('/login')
            }}
          >
            <LogOut className="h-4 w-4" />
            {user ? 'Logout' : 'Go to Sign In'}
          </Button>
          <Button type="submit" variant="primary" size="md" loading={saving}>
            <Save className="h-4 w-4" />
            Save Preferences
          </Button>
        </div>
      </form>
    </AppShell>
  )
}
