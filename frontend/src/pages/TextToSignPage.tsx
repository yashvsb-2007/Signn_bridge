import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { AppShell } from '../components/layout/AppShell'
import { SignIllustration } from '../components/signs/SignIllustration'
import { Badge, Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { speakText } from '../lib/utils'
import type { TextToSignResponse } from '../types'

const SAMPLE_SENTENCES = [
  'Namaste thank you for help',
  'Hello how are you',
  'Please wait one minute',
  'I need help doctor hospital',
  'Good morning friend water',
]

export function TextToSignPage() {
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const { prefs } = usePreferences()
  const toast = useToast()

  const [text, setText] = useState(searchParams.get('text') || '')
  const [language, setLanguage] = useState(prefs.preferred_language || 'ISL')
  const [result, setResult] = useState<TextToSignResponse | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speedMs, setSpeedMs] = useState(1800)
  const [loading, setLoading] = useState(false)

  const supportedTokens = result?.tokens.filter((t) => t.supported && t.entry) ?? []
  const activeToken = result?.tokens[activeIndex] ?? null

  const runTranslate = async (input: string) => {
    if (!input.trim()) {
      toast.info('Please enter a word or sentence to convert.')
      return
    }
    setLoading(true)
    setPlaying(false)
    try {
      const res = await api.translate.textToSign(input.trim(), language)
      setResult(res)
      const firstSupported = res.tokens.findIndex((t) => t.supported)
      setActiveIndex(firstSupported >= 0 ? firstSupported : 0)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Conversion failed.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const initial = searchParams.get('text')
    if (initial) {
      runTranslate(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!playing || !result || result.tokens.length === 0) return
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev + 1 >= result.tokens.length) {
          setPlaying(false)
          return prev
        }
        return prev + 1
      })
    }, speedMs)
    return () => window.clearInterval(timer)
  }, [playing, result, speedMs])

  const handleSave = async () => {
    if (!result) return
    if (!user) {
      toast.info('Sign in to save Text to Sign conversions to your history.')
      return
    }
    try {
      await api.history.create({
        source_type: 'text_to_sign',
        input_text: result.input_text,
        output_text: `${result.supported_count} supported / ${result.unsupported_count} unsupported ISL signs`,
        recognized_sign: supportedTokens[0]?.matched_word ?? null,
        confidence: result.coverage_percent / 100,
        mode: 'dictionary',
        language: result.language,
      })
      toast.success('Saved to translation history.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save.')
    }
  }

  return (
    <AppShell
      title="Text to Sign Language"
      subtitle="Convert supported English text into verified Indian Sign Language (ISL) instructional guides."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Column */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-[#0F172A] dark:text-white">
                Enter Text or Sentence
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'ISL' | 'ISL-EN' | 'EN')}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-[#4338CA] dark:text-indigo-300 focus:outline-none"
                aria-label="Select sign language"
              >
                <option value="ISL">Indian Sign Language (ISL)</option>
              </select>
            </div>

            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a sentence, e.g. Namaste thank you for help"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 p-3.5 text-sm text-[#0F172A] dark:text-white focus:border-[#4338CA] focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 resize-none"
            />

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="md" loading={loading} onClick={() => runTranslate(text)} className="flex-1">
                <Sparkles className="h-4 w-4" />
                Convert to ISL
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setText('')
                  setResult(null)
                  setPlaying(false)
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-medium text-slate-500 mb-2">Quick sample phrases:</p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_SENTENCES.map((sample) => (
                  <button
                    key={sample}
                    onClick={() => {
                      setText(sample)
                      runTranslate(sample)
                    }}
                    className="rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-[#4338CA] transition-colors"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Coverage Summary & Honest Unsupported Warning */}
          {result && (
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#0F172A] dark:text-white">Dictionary Coverage</span>
                <Badge variant={result.unsupported_count === 0 ? 'teal' : 'amber'}>
                  {result.coverage_percent}% supported
                </Badge>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4338CA] to-[#14B8A6] transition-all duration-300"
                  style={{ width: `${result.coverage_percent}%` }}
                />
              </div>
              <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="text-teal-600 dark:text-teal-400 font-semibold">
                  {result.supported_count} supported
                </span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  {result.unsupported_count} unsupported
                </span>
              </div>

              {result.unsupported_words.length > 0 && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                  <p className="font-bold flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    No verified ISL asset for:
                  </p>
                  <p className="leading-relaxed">
                    {result.unsupported_words.join(', ')}. To avoid misleading learners, SignBridge never
                    fabricates unverified animations for unsupported vocabulary.
                  </p>
                </div>
              )}

              <Button variant="outline" size="sm" onClick={handleSave} className="w-full">
                <Save className="h-4 w-4" />
                Save Conversion to History
              </Button>
            </Card>
          )}
        </div>

        {/* Demonstration Stage Column */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="p-6">
            {!result ? (
              <div className="py-16 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-[#4338CA] dark:text-indigo-300">
                  <Play className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
                  Sign Demonstration Stage
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Enter text on the left and click &ldquo;Convert to ISL&rdquo; to step through verified instructional
                  diagrams, handshape notes, and movement cues.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Step {activeIndex + 1} of {result.tokens.length}
                    </span>
                    <h3 className="text-2xl font-bold text-[#0F172A] dark:text-white">
                      {activeToken?.supported ? activeToken.matched_word : activeToken?.token}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        speakText(activeToken?.matched_word || activeToken?.token || '', {
                          rate: prefs.speech_rate,
                          pitch: prefs.speech_pitch,
                        })
                      }
                    >
                      <Volume2 className="h-4 w-4" />
                      Speak
                    </Button>
                    {activeToken?.supported && activeToken.entry ? (
                      <Badge variant="teal">Verified ISL Entry</Badge>
                    ) : (
                      <Badge variant="amber">Unsupported</Badge>
                    )}
                  </div>
                </div>

                <SignIllustration
                  visualKey={activeToken?.supported && activeToken.entry ? activeToken.entry.visual_key : 'unsupported'}
                  word={activeToken?.token || ''}
                  handCount={activeToken?.entry?.hand_count ?? 1}
                  size="lg"
                  animate={playing}
                />

                {activeToken?.supported && activeToken.entry ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                      <p className="text-xs font-semibold text-[#4338CA] dark:text-indigo-400 uppercase mb-1">Handshape</p>
                      <p className="text-slate-700 dark:text-slate-200">{activeToken.entry.handshape}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5">
                      <p className="text-xs font-semibold text-[#4338CA] dark:text-indigo-400 uppercase mb-1">Location &amp; Movement</p>
                      <p className="text-slate-700 dark:text-slate-200">
                        {activeToken.entry.location}. {activeToken.entry.movement}
                      </p>
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3.5 py-2.5 text-xs text-slate-500">
                      <span>Instructional vector diagram — confirm nuances with Deaf ISL educators.</span>
                      <a
                        href={activeToken.entry.reference_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#4338CA] hover:underline shrink-0 ml-2"
                      >
                        ISLRTC <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
                    {activeToken?.reason ?? 'No verified ISL asset available for this word.'}
                  </div>
                )}

                {/* Playback Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={activeIndex === 0}
                      onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={playing ? 'danger' : 'teal'}
                      size="sm"
                      onClick={() => {
                        if (!playing && activeIndex >= result.tokens.length - 1) {
                          setActiveIndex(0)
                        }
                        setPlaying((p) => !p)
                      }}
                    >
                      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      {playing ? 'Pause' : 'Play Sequence'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={activeIndex >= result.tokens.length - 1}
                      onClick={() => setActiveIndex((i) => Math.min(result.tokens.length - 1, i + 1))}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>Pace:</span>
                    <select
                      value={speedMs}
                      onChange={(e) => setSpeedMs(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs"
                    >
                      <option value={2600}>Slow</option>
                      <option value={1800}>Normal</option>
                      <option value={1100}>Fast</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Token Timeline Strip */}
          {result && (
            <Card className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Sentence Sign Sequence
              </p>
              <div className="flex flex-wrap gap-2">
                {result.tokens.map((tok, idx) => (
                  <button
                    key={`${tok.token}-${idx}`}
                    onClick={() => {
                      setPlaying(false)
                      setActiveIndex(idx)
                    }}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold border transition-all ${
                      idx === activeIndex
                        ? tok.supported
                          ? 'bg-[#4338CA] text-white border-[#4338CA] shadow-sm'
                          : 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : tok.supported
                          ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800 hover:bg-teal-100'
                          : 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 border-dashed'
                    }`}
                  >
                    {tok.token}
                    {!tok.supported && ' *'}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </AppShell>
  )
}
