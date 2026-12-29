import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BookOpen,
  Camera,
  Globe,
  History,
  Mic,
  Sparkles,
  Type,
} from 'lucide-react'
import { AppShell } from '../components/layout/AppShell'
import { Badge, Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { formatRelativeTime } from '../lib/utils'
import type { DashboardStats, PipelineStatus } from '../types'

export function DashboardPage() {
  const { user } = useAuth()
  const { prefs, updatePrefs } = usePreferences()
  const toast = useToast()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [pipeline, setPipeline] = useState<PipelineStatus | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const [pipeRes, statsRes] = await Promise.all([
          api.translate.status(),
          user ? api.dashboard.stats() : Promise.resolve(null),
        ])
        if (!active) return
        setPipeline(pipeRes)
        setStats(statsRes)
      } catch {
        // graceful fallback
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [user])

  const handleLangChange = async (lang: 'ISL' | 'ISL-EN' | 'EN') => {
    updatePrefs({ preferred_language: lang })
    if (user) {
      try {
        await api.auth.updateProfile({ preferred_language: lang })
        toast.success(`Preferred language updated to ${lang}.`)
      } catch {
        // local preference still saved
      }
    }
  }

  const maxBar = Math.max(1, ...(stats?.activity_last_7_days.map((d) => d.count) ?? [1]))
  const displayName = user?.full_name?.split(' ')[0] ?? 'Explorer'

  return (
    <AppShell
      title={`Welcome back, ${displayName}`}
      subtitle="Indian Sign Language translation overview and quick tools."
      actions={
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium">
            <Globe className="h-3.5 w-3.5 text-[#4338CA]" />
            <select
              value={prefs.preferred_language}
              onChange={(e) => handleLangChange(e.target.value as 'ISL' | 'ISL-EN' | 'EN')}
              className="bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none"
              aria-label="Select preferred language"
            >
              <option value="ISL">ISL (Primary)</option>
              <option value="ISL-EN">ISL + English</option>
              <option value="EN">English</option>
            </select>
          </div>
          <Link to="/live">
            <Button variant="primary" size="sm">
              <Camera className="h-4 w-4" />
              Open Live Translator
            </Button>
          </Link>
        </div>
      }
    >
      {/* Hero Banner */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-[#4338CA] via-[#4F46E5] to-[#0D9488] p-6 text-white shadow-card flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium">
            <Sparkles className="h-3 w-3" />
            {pipeline ? pipeline.active_mode_label : 'Checking AI pipeline...'}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">Ready to translate Indian Sign Language?</h2>
          <p className="text-sm text-indigo-100 max-w-xl">
            {pipeline?.note ??
              'Start the real-time webcam translator, convert text to verified ISL diagrams, or transcribe voice.'}
          </p>
        </div>
        <Link to="/live" className="shrink-0">
          <Button variant="outline" size="md" className="border-white/30 bg-white text-[#4338CA] hover:bg-indigo-50">
            Start Translating
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: 'Total Translations',
            value: user ? stats?.total_translations ?? 0 : '—',
            sub: user ? 'Saved across all modules' : 'Sign in to track history',
            icon: Activity,
            accent: 'text-[#4338CA] bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300',
          },
          {
            label: 'Live Sign Sessions',
            value: user ? stats?.live_count ?? 0 : '—',
            sub: `${pipeline?.supported_live_gestures.length ?? 14} supported live gestures`,
            icon: Camera,
            accent: 'text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300',
          },
          {
            label: 'Text & Voice Bridges',
            value: user ? (stats?.text_to_sign_count ?? 0) + (stats?.voice_to_text_count ?? 0) : '—',
            sub: 'Combined text/speech conversions',
            icon: Mic,
            accent: 'text-sky-700 bg-sky-50 dark:bg-sky-950/60 dark:text-sky-300',
          },
          {
            label: 'Verified ISL Lexicon',
            value: stats?.supported_dictionary_count ?? 38,
            sub: 'Dictionary entries with guides',
            icon: BookOpen,
            accent: 'text-violet-700 bg-violet-50 dark:bg-violet-950/60 dark:text-violet-300',
          },
        ].map(({ label, value, sub, icon: Icon, accent }) => (
          <Card key={label} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-1.5 text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
                  {loading ? '...' : value}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Quick Access */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          {
            to: '/live',
            title: 'Live Sign Translator',
            desc: 'Webcam hand landmark detection & real-time speech output.',
            icon: Camera,
            badge: 'Main Feature',
          },
          {
            to: '/text-to-sign',
            title: 'Text to Sign Language',
            desc: 'Enter sentences to preview verified ISL instructional guides.',
            icon: Type,
            badge: 'Dictionary',
          },
          {
            to: '/voice-to-text',
            title: 'Voice to Text Bridge',
            desc: 'Speak into your microphone for live text & sign playback.',
            icon: Mic,
            badge: 'Web Speech',
          },
        ].map(({ to, title, desc, icon: Icon, badge }) => (
          <Link key={to} to={to} className="group">
            <Card className="h-full p-5 transition-all duration-150 hover:shadow-card hover:border-indigo-200 dark:hover:border-indigo-800">
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#14B8A6] text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <Badge variant="indigo">{badge}</Badge>
              </div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-white group-hover:text-[#4338CA] dark:group-hover:text-indigo-400 transition-colors">
                {title}
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{desc}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Lower Grid: Recent Activity + Chart / Frequent Signs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
              <History className="h-4 w-4 text-[#4338CA]" />
              Recent Activity
            </h3>
            <Link to="/history" className="text-xs font-semibold text-[#4338CA] hover:underline">
              View all
            </Link>
          </div>

          {!user ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Sign in to save and review your translation history
              </p>
              <Link to="/login" className="inline-block mt-3">
                <Button variant="secondary" size="sm">
                  Sign In
                </Button>
              </Link>
            </div>
          ) : stats && stats.recent_activity.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.recent_activity.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                      {item.output_text}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                      <Badge variant={item.source_type === 'live' ? 'teal' : item.source_type === 'voice_to_text' ? 'blue' : 'indigo'}>
                        {item.source_type.replace(/_/g, ' ')}
                      </Badge>
                      <span>{formatRelativeTime(item.created_at)}</span>
                    </div>
                  </div>
                  {item.confidence !== null && (
                    <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 shrink-0">
                      {Math.round(item.confidence * 100)}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center text-sm text-slate-500">
              No translations saved yet. Try the Live Translator, Text to Sign, or Voice to Text module to get started.
            </div>
          )}
        </Card>

        <div className="lg:col-span-5 space-y-6">
          {/* 7-Day Activity Chart */}
          <Card className="p-6">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white mb-4">7-Day Activity</h3>
            <div className="flex items-end justify-between gap-2 h-32">
              {(stats?.activity_last_7_days ?? [
                { date: '1', label: 'Mon', count: 0 },
                { date: '2', label: 'Tue', count: 0 },
                { date: '3', label: 'Wed', count: 0 },
                { date: '4', label: 'Thu', count: 0 },
                { date: '5', label: 'Fri', count: 0 },
                { date: '6', label: 'Sat', count: 0 },
                { date: '7', label: 'Sun', count: 0 },
              ]).map((d) => {
                const heightPct = d.count === 0 ? 8 : Math.max(16, Math.round((d.count / maxBar) * 100))
                return (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-semibold text-slate-500">{d.count}</span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        d.count > 0
                          ? 'bg-gradient-to-t from-[#4338CA] to-[#14B8A6]'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{d.label}</span>
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Frequently Used Signs */}
          <Card className="p-6">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white mb-3">Frequently Used Signs</h3>
            {stats && stats.frequently_used_signs.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {stats.frequently_used_signs.map((s) => (
                  <span
                    key={s.sign}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900 px-3 py-1 text-xs font-semibold text-[#4338CA] dark:text-indigo-300"
                  >
                    {s.sign}
                    <span className="rounded-full bg-white dark:bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                      {s.count}
                    </span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your most frequently translated ISL gestures will appear here once you save live sessions.
              </p>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  )
}
