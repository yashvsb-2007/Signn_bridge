import { useEffect, useState } from 'react'
import { ExternalLink, Search, Sparkles, Volume2 } from 'lucide-react'
import { AppShell } from '../components/layout/AppShell'
import { SignIllustration } from '../components/signs/SignIllustration'
import { Badge, Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { usePreferences } from '../context/PreferencesContext'
import { api } from '../lib/api'
import { speakText } from '../lib/utils'
import type { DictionaryEntry } from '../types'

const CATEGORY_ORDER = ['All', 'Greetings', 'Everyday', 'Emergency', 'Phrases', 'Numbers', 'Alphabet']

export function DictionaryPage() {
  const { prefs } = usePreferences()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [liveOnly, setLiveOnly] = useState(false)
  const [entries, setEntries] = useState<DictionaryEntry[]>([])
  const [categories, setCategories] = useState<{ name: string; count: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<DictionaryEntry | null>(null)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const res = await api.dictionary.list(query, category, liveOnly)
        if (!active) return
        setEntries(res.items)
        setCategories(res.categories)
      } catch {
        // leave existing list
      } finally {
        if (active) setLoading(false)
      }
    }, 150)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [query, category, liveOnly])

  const totalCount = categories.reduce((acc, c) => acc + c.count, 0)

  return (
    <AppShell
      title="ISL Sign Dictionary"
      subtitle="Searchable Indian Sign Language reference aligned with ISLRTC documentation."
      actions={
        <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={liveOnly}
            onChange={(e) => setLiveOnly(e.target.checked)}
            className="rounded border-slate-300 text-[#14B8A6] focus:ring-[#14B8A6]"
          />
          Supported in Live Translator only
        </label>
      }
    >
      {/* Search + Category Pills */}
      <Card className="p-4 sm:p-5 mb-6 space-y-4">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search signs, phrases, numbers, or descriptions (e.g. Namaste, Water, Emergency)..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-10 pr-4 py-2.5 text-sm text-[#0F172A] dark:text-white focus:border-[#4338CA] focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORY_ORDER.map((cat) => {
            const count =
              cat === 'All'
                ? totalCount
                : categories.find((c) => c.name === cat)?.count ?? 0
            if (cat !== 'All' && count === 0) return null
            const active = category === cat
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#4338CA] text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-[#4338CA]'
                }`}
              >
                {cat} <span className={active ? 'text-indigo-200' : 'text-slate-400'}>({count})</span>
              </button>
            )
          })}
        </div>
      </Card>

      {/* Disclaimer */}
      <div className="mb-5 rounded-xl border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/30 px-4 py-2.5 text-xs text-indigo-900 dark:text-indigo-200">
        <strong>Note on accuracy:</strong> Diagrams provide simplified handshape guidance aligned with publicly
        documented ISLRTC descriptions. Because Indian Sign Language includes regional variations and essential
        facial grammar, always verify signs with Deaf ISL educators or the official{' '}
        <a href="https://islrtc.nic.in/" target="_blank" rel="noreferrer" className="underline font-semibold">
          ISLRTC dictionary
        </a>
        .
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="p-4 animate-pulse space-y-3">
              <div className="h-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
            </Card>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-base font-bold text-[#0F172A] dark:text-white">No matching signs found</p>
          <p className="text-sm text-slate-500 mt-1">Try a different search term or reset your category filter.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setQuery('')
              setCategory('All')
              setLiveOnly(false)
            }}
          >
            Reset Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {entries.map((entry) => (
            <Card
              key={entry.id}
              onClick={() => setSelected(entry)}
              className="group p-4 cursor-pointer transition-all duration-150 hover:shadow-card hover:border-indigo-200 dark:hover:border-indigo-800 flex flex-col"
            >
              <SignIllustration
                visualKey={entry.visual_key}
                word={entry.word}
                handCount={entry.hand_count}
                animate={false}
              />
              <div className="mt-3.5 flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-[#0F172A] dark:text-white group-hover:text-[#4338CA] dark:group-hover:text-indigo-400 transition-colors">
                  {entry.word}
                </h3>
                <Badge variant="slate">{entry.category}</Badge>
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 flex-1">
                {entry.description}
              </p>
              <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-medium text-slate-400">{entry.difficulty}</span>
                {entry.supported_in_live && (
                  <Badge variant="teal">
                    <Sparkles className="h-2.5 w-2.5" />
                    Live
                  </Badge>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.word}
        subtitle={selected ? `${selected.category} · ${selected.difficulty} · ${selected.hand_count === 2 ? 'Two-handed' : 'One-handed'} ISL sign` : undefined}
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-4">
            <SignIllustration
              visualKey={selected.visual_key}
              word={selected.word}
              handCount={selected.hand_count}
              size="lg"
              animate
            />

            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <Badge variant="indigo">{selected.category}</Badge>
                {selected.supported_in_live && <Badge variant="teal">Live Translator Ready</Badge>}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => speakText(selected.word, { rate: prefs.speech_rate, pitch: prefs.speech_pitch })}
              >
                <Volume2 className="h-4 w-4" />
                Hear Word
              </Button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{selected.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                <p className="font-bold text-[#4338CA] dark:text-indigo-400 uppercase mb-1">Handshape</p>
                <p className="text-slate-700 dark:text-slate-200">{selected.handshape}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                <p className="font-bold text-[#4338CA] dark:text-indigo-400 uppercase mb-1">Location</p>
                <p className="text-slate-700 dark:text-slate-200">{selected.location}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                <p className="font-bold text-[#4338CA] dark:text-indigo-400 uppercase mb-1">Movement</p>
                <p className="text-slate-700 dark:text-slate-200">{selected.movement}</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                <p className="font-bold text-[#4338CA] dark:text-indigo-400 uppercase mb-1">Non-Manual Signal</p>
                <p className="text-slate-700 dark:text-slate-200">{selected.non_manual_signal}</p>
              </div>
            </div>

            <div className="rounded-xl border border-teal-100 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/40 p-3.5 text-sm">
              <p className="text-xs font-bold text-teal-700 dark:text-teal-300 uppercase mb-1">Usage Example</p>
              <p className="text-slate-800 dark:text-slate-100">&ldquo;{selected.usage_example}&rdquo;</p>
            </div>

            <div className="flex justify-end pt-1">
              <a
                href={selected.reference_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4338CA] hover:underline"
              >
                Verify on ISLRTC Official Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  )
}
