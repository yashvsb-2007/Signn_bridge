import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Search, Trash2, Volume2 } from 'lucide-react'
import { AppShell } from '../components/layout/AppShell'
import { Badge, Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { formatDateTime, speakText } from '../lib/utils'
import type { HistoryItem } from '../types'

export function HistoryPage() {
  const { user } = useAuth()
  const { prefs } = usePreferences()
  const toast = useToast()

  const [query, setQuery] = useState('')
  const [sourceType, setSourceType] = useState('all')
  const [items, setItems] = useState<HistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<HistoryItem | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const loadHistory = useCallback(async () => {
    if (!user) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const res = await api.history.list(query, sourceType)
      setItems(res.items)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load history.')
    } finally {
      setLoading(false)
    }
  }, [user, query, sourceType, toast])

  useEffect(() => {
    const t = window.setTimeout(loadHistory, 150)
    return () => window.clearTimeout(t)
  }, [loadHistory])

  const handleDelete = async (id: number) => {
    try {
      await api.history.delete(id)
      setItems((prev) => prev.filter((i) => i.id !== id))
      if (selected?.id === id) setSelected(null)
      toast.success('Translation removed.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.')
    }
  }

  const handleClearAll = async () => {
    try {
      await api.history.clearAll()
      setItems([])
      setConfirmClear(false)
      toast.success('All translation history cleared.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not clear history.')
    }
  }

  return (
    <AppShell
      title="Translation History"
      subtitle="Search, inspect, play back, or manage your previous SignBridge translations."
      actions={
        user && items.length > 0 ? (
          <Button variant="danger" size="sm" onClick={() => setConfirmClear(true)}>
            <Trash2 className="h-4 w-4" />
            Clear All
          </Button>
        ) : undefined
      }
    >
      {!user ? (
        <Card className="p-12 text-center space-y-3">
          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">Sign in to view your history</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Translation history is securely saved to your personal SignBridge account.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link to="/login">
              <Button variant="primary" size="md">Sign In</Button>
            </Link>
            <Link to="/register">
              <Button variant="outline" size="md">Create Account</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <Card className="p-4 mb-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search translated text or recognized signs..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-10 pr-4 py-2 text-sm focus:border-[#4338CA] focus:outline-none"
              />
            </div>
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-2 text-sm font-medium focus:border-[#4338CA] focus:outline-none"
              aria-label="Filter by translation type"
            >
              <option value="all">All Types</option>
              <option value="live">Live Translator</option>
              <option value="text_to_sign">Text to Sign</option>
              <option value="voice_to_text">Voice to Text</option>
            </select>
          </Card>

          <Card className="overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-sm text-slate-500">Loading translation history...</div>
            ) : items.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No translations found. Save a translation from Live Translator, Text to Sign, or Voice to Text.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/70 dark:border-slate-700 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5 font-semibold">Output</th>
                      <th className="px-5 py-3.5 font-semibold">Type</th>
                      <th className="px-5 py-3.5 font-semibold">Mode</th>
                      <th className="px-5 py-3.5 font-semibold">Date &amp; Time</th>
                      <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4 max-w-xs">
                          <p className="truncate font-semibold text-[#0F172A] dark:text-white">
                            {item.output_text}
                          </p>
                          {item.recognized_sign && (
                            <p className="text-xs text-slate-400">Sign: {item.recognized_sign}</p>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <Badge
                            variant={
                              item.source_type === 'live'
                                ? 'teal'
                                : item.source_type === 'voice_to_text'
                                  ? 'blue'
                                  : 'indigo'
                            }
                          >
                            {item.source_type.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 text-xs capitalize text-slate-500">
                          {item.mode}
                          {item.confidence !== null && ` · ${Math.round(item.confidence * 100)}%`}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => speakText(item.output_text, { rate: prefs.speech_rate, pitch: prefs.speech_pitch })}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-teal-50 hover:text-teal-600"
                              title="Play speech"
                            >
                              <Volume2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setSelected(item)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-[#4338CA]"
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete entry"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Translation Details"
        subtitle={selected ? formatDateTime(selected.created_at) : undefined}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge variant="indigo">{selected.source_type.replace(/_/g, ' ')}</Badge>
              <Badge variant={selected.mode === 'demo' ? 'amber' : 'teal'}>Mode: {selected.mode}</Badge>
              <Badge variant="slate">{selected.language}</Badge>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400 mb-1">Input</p>
              <p className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-slate-700 dark:text-slate-200">
                {selected.input_text || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400 mb-1">Output</p>
              <p className="rounded-xl bg-indigo-50/60 dark:bg-indigo-950/40 p-3 font-semibold text-[#0F172A] dark:text-white">
                {selected.output_text}
              </p>
            </div>
            {selected.confidence !== null && (
              <p className="text-xs text-slate-500">
                Recorded confidence / coverage: <strong>{Math.round(selected.confidence * 100)}%</strong>
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="danger" size="sm" onClick={() => handleDelete(selected.id)}>
                Delete
              </Button>
              <Button
                variant="teal"
                size="sm"
                onClick={() => speakText(selected.output_text, { rate: prefs.speech_rate, pitch: prefs.speech_pitch })}
              >
                <Volume2 className="h-4 w-4" />
                Speak
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Clear All */}
      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear all history?"
        subtitle="This will permanently delete all saved translation records for your account."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => setConfirmClear(false)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={handleClearAll}>
            Yes, Clear All
          </Button>
        </div>
      </Modal>
    </AppShell>
  )
}
