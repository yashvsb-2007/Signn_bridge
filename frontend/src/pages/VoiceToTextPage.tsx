import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Eraser,
  Mic,
  MicOff,
  Save,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { AppShell } from '../components/layout/AppShell'
import { Badge, Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { speakText, stopSpeaking } from '../lib/utils'

interface SpeechRecognitionInstance {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

export function VoiceToTextPage() {
  const { user } = useAuth()
  const { prefs } = usePreferences()
  const toast = useToast()
  const navigate = useNavigate()

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const [supported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()))
  const [recording, setRecording] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [lang, setLang] = useState('en-IN')
  const [error, setError] = useState<string | null>(null)
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore
        }
      }
      stopSpeaking()
    }
  }, [])

  const startRecording = () => {
    setError(null)
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      setError('Speech recognition is not supported in this browser. Please try Chrome or Edge.')
      return
    }

    const rec = new Ctor()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = lang

    rec.onresult = (event) => {
      let finalChunk = ''
      let interimChunk = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i]
        if (res.isFinal) {
          finalChunk += res[0].transcript + ' '
        } else {
          interimChunk += res[0].transcript
        }
      }
      if (finalChunk) {
        setTranscript((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${finalChunk}`.trimStart())
      }
      setInterim(interimChunk)
    }

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('Microphone permission was denied. Please enable microphone access in your browser settings.')
      } else if (event.error === 'no-speech') {
        setError('No speech detected. Try speaking clearly closer to your microphone.')
      } else {
        setError(`Speech recognition error: ${event.error}`)
      }
      setRecording(false)
    }

    rec.onend = () => {
      setRecording(false)
      setInterim('')
    }

    recognitionRef.current = rec
    try {
      rec.start()
      setRecording(true)
    } catch {
      setError('Could not start microphone recognition. Please try again.')
    }
  }

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore
      }
    }
    setRecording(false)
    setInterim('')
  }

  const handleSpeak = () => {
    if (!transcript.trim()) {
      toast.info('Enter or record some text first.')
      return
    }
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    setSpeaking(true)
    const ok = speakText(transcript, {
      rate: prefs.speech_rate,
      pitch: prefs.speech_pitch,
      lang,
      onEnd: () => setSpeaking(false),
    })
    if (!ok) {
      setSpeaking(false)
      toast.error('Text-to-speech is not supported in this browser.')
    }
  }

  const handleSave = async () => {
    if (!transcript.trim()) {
      toast.info('Nothing to save yet.')
      return
    }
    if (!user) {
      toast.info('Please sign in to save transcriptions to history.')
      return
    }
    try {
      await api.history.create({
        source_type: 'voice_to_text',
        input_text: `Speech (${lang})`,
        output_text: transcript.trim(),
        mode: 'speech',
        language: prefs.preferred_language,
      })
      toast.success('Transcription saved to history.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save transcription.')
    }
  }

  return (
    <AppShell
      title="Voice to Text"
      subtitle="Live speech recognition with editable transcript and instant conversion to ISL sign demonstrations."
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {!supported && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 p-4 text-sm text-amber-900 dark:text-amber-200">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-bold">Browser Compatibility Notice</p>
              <p className="text-xs mt-0.5">
                The Web Speech Recognition API is not available in this browser (try Google Chrome or Microsoft Edge).
                You can still type text below, play it aloud, and convert it to ISL signs.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-900 p-4 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Mic Recorder Hero Card */}
        <Card className="p-8 text-center">
          <div className="flex justify-center mb-5">
            <div className="relative">
              {recording && (
                <motion.div
                  className="absolute inset-0 rounded-full bg-teal-400/35"
                  animate={{ scale: [1, 1.55, 1], opacity: [0.7, 0, 0.7] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              )}
              <button
                onClick={recording ? stopRecording : startRecording}
                disabled={!supported}
                className={`relative flex h-24 w-24 items-center justify-center rounded-full shadow-elevated transition-all disabled:opacity-50 ${
                  recording
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-gradient-to-br from-[#4338CA] to-[#14B8A6] hover:scale-105 text-white'
                }`}
                aria-label={recording ? 'Stop recording' : 'Start recording'}
              >
                {recording ? <MicOff className="h-9 w-9" /> : <Mic className="h-9 w-9" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 mb-2">
            <Badge variant={recording ? 'rose' : 'indigo'}>
              {recording ? 'Listening live...' : 'Ready to record'}
            </Badge>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              disabled={recording}
              className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-0.5 text-xs font-medium"
              aria-label="Recognition language"
            >
              <option value="en-IN">English (India)</option>
              <option value="en-US">English (US)</option>
            </select>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400">
            {recording
              ? 'Speak naturally into your microphone. Click the button again to stop.'
              : 'Tap the microphone button to start live speech transcription.'}
          </p>

          {interim && (
            <p className="mt-4 inline-block rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-100 dark:border-teal-800 px-4 py-2 text-sm italic text-teal-800 dark:text-teal-200">
              &ldquo;{interim}&rdquo;
            </p>
          )}
        </Card>

        {/* Editable Transcript Card */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white">Editable Transcription</h3>
            <span className="text-xs text-slate-400">{transcript.trim() ? transcript.trim().split(/\s+/).length : 0} words</span>
          </div>

          <textarea
            rows={5}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Your spoken transcription will appear here. You can also edit or type directly..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 p-4 text-base text-[#0F172A] dark:text-white focus:border-[#4338CA] focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Button variant="teal" size="sm" onClick={handleSpeak}>
                {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {speaking ? 'Stop Speech' : 'Play Aloud'}
              </Button>
              <Button variant="outline" size="sm" onClick={handleSave}>
                <Save className="h-4 w-4" />
                Save
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTranscript('')
                  setInterim('')
                }}
              >
                <Eraser className="h-4 w-4" />
                Clear
              </Button>
            </div>

            <Button
              variant="primary"
              size="sm"
              disabled={!transcript.trim()}
              onClick={() => navigate(`/text-to-sign?text=${encodeURIComponent(transcript.trim())}`)}
            >
              Convert to ISL Signs
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      </div>
    </AppShell>
  )
}
