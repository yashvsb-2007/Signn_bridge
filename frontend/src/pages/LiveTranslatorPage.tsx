import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Copy,
  Database,
  Eraser,
  Info,
  Play,
  Plus,
  Save,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { AppShell } from '../components/layout/AppShell'
import { HandLandmarkCanvas } from '../components/signs/HandLandmarkCanvas'
import { Badge, Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { speakText, stopSpeaking } from '../lib/utils'
import type { DetectedHand, LiveTranslationResponse, PipelineStatus } from '../types'

const DEMO_SEQUENCE = [
  { sign: 'NAMASTE', text: 'Namaste', confidence: 0.94, note: 'Simulated preview — NOT live camera recognition' },
  { sign: 'HELLO', text: 'Hello', confidence: 0.89, note: 'Simulated preview — NOT live camera recognition' },
  { sign: 'HELP', text: 'Help', confidence: 0.86, note: 'Simulated preview — NOT live camera recognition' },
  { sign: 'YES', text: 'Yes (Good)', confidence: 0.91, note: 'Simulated preview — NOT live camera recognition' },
  { sign: 'ONE', text: 'One (1)', confidence: 0.93, note: 'Simulated preview — NOT live camera recognition' },
  { sign: 'TWO', text: 'Two (2)', confidence: 0.90, note: 'Simulated preview — NOT live camera recognition' },
]

export function LiveTranslatorPage() {
  const { user } = useAuth()
  const { prefs } = usePreferences()
  const toast = useToast()

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const loopTimerRef = useRef<number | null>(null)
  const inFlightRef = useRef(false)
  const lastCommittedRef = useRef<{ sign: string; time: number } | null>(null)

  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [demoMode, setDemoMode] = useState(false)
  const [demoIndex, setDemoIndex] = useState(0)

  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [liveResult, setLiveResult] = useState<LiveTranslationResponse | null>(null)
  const [detectedHands, setDetectedHands] = useState<DetectedHand[]>([])
  const [transcriptWords, setTranscriptWords] = useState<string[]>([])
  const [sessionHistory, setSessionHistory] = useState<{ sign: string; text: string; confidence: number; mode: string; time: string }[]>([])
  const [autoAppend, setAutoAppend] = useState(true)
  const [speaking, setSpeaking] = useState(false)

  // Dataset sample collector modal state
  const [collectOpen, setCollectOpen] = useState(false)
  const [sampleLabel, setSampleLabel] = useState('NAMASTE')
  const [collecting, setCollecting] = useState(false)
  const [datasetStats, setDatasetStats] = useState<{ total_samples: number; classes: { label: string; count: number }[] } | null>(null)

  const loadStatus = useCallback(async () => {
    try {
      const s = await api.translate.status()
      setPipelineStatus(s)
      setStatusError(null)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Backend AI status unavailable.')
    }
  }, [])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  const commitSign = useCallback(
    (sign: string, displayText: string, confidence: number, mode: string) => {
      const now = Date.now()
      const last = lastCommittedRef.current
      if (last && last.sign === sign && now - last.time < 2200) {
        return
      }
      lastCommittedRef.current = { sign, time: now }

      setTranscriptWords((prev) => [...prev, displayText])
      setSessionHistory((prev) => [
        {
          sign,
          text: displayText,
          confidence,
          mode,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        },
        ...prev.slice(0, 14),
      ])

      if (prefs.auto_speak && mode !== 'demo') {
        speakText(displayText, { rate: prefs.speech_rate, pitch: prefs.speech_pitch })
      }
    },
    [prefs.auto_speak, prefs.speech_pitch, prefs.speech_rate]
  )

  const stopCamera = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearInterval(loopTimerRef.current)
      loopTimerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
    setDetectedHands([])
    api.translate.resetSession('live-workspace').catch(() => {})
  }, [])

  useEffect(() => {
    return () => {
      stopCamera()
      stopSpeaking()
    }
  }, [stopCamera])

  const processFrame = useCallback(async () => {
    if (inFlightRef.current || !videoRef.current || !captureCanvasRef.current) return
    const video = videoRef.current
    if (video.readyState < 2 || video.videoWidth === 0) return

    const canvas = captureCanvasRef.current
    const targetW = 480
    const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW) || 360
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(video, 0, 0, targetW, targetH)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.68)

    inFlightRef.current = true
    try {
      const res = await api.translate.liveFrame(dataUrl, 'live-workspace')
      setLiveResult(res)
      setDetectedHands(res.hands)

      if (
        autoAppend &&
        res.pipeline_ready &&
        res.smoothed_sign &&
        res.display_text &&
        res.stability >= 0.6 &&
        res.confidence >= (pipelineStatus?.confidence_threshold ?? 0.62)
      ) {
        commitSign(res.smoothed_sign, res.display_text, res.confidence, res.mode)
      }
    } catch {
      // keep camera alive even on transient frame error
    } finally {
      inFlightRef.current = false
    }
  }, [autoAppend, commitSign, pipelineStatus?.confidence_threshold])

  const startCamera = async () => {
    setCameraError(null)
    setDemoMode(false)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Webcam API is unavailable in this browser or context. Please use localhost/HTTPS or enable Demo Mode below.'
      )
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraActive(true)
      loopTimerRef.current = window.setInterval(processFrame, 360)
      toast.success('Camera started. Position your hand inside the frame.')
    } catch (err) {
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'NotAllowedError') {
        setCameraError('Camera permission was denied. Allow webcam access in your browser settings and try again.')
      } else if (name === 'NotFoundError') {
        setCameraError('No webcam device was found on this computer. You can inspect the UI using clearly labelled Demo Mode.')
      } else {
        setCameraError('Could not access webcam. Ensure no other app is using it, or try Demo Mode.')
      }
    }
  }

  const triggerDemoStep = () => {
    const sample = DEMO_SEQUENCE[demoIndex % DEMO_SEQUENCE.length]
    setDemoIndex((prev) => prev + 1)
    setLiveResult({
      detected: true,
      hands_count: 1,
      hands: [],
      recognized_sign: sample.sign,
      display_text: sample.text,
      confidence: sample.confidence,
      smoothed_sign: sample.sign,
      stability: 1,
      mode: 'demo',
      mode_label: 'DEMO MODE (Simulated)',
      pipeline_ready: false,
      message: sample.note,
      top_candidates: [{ sign: sample.sign, display_text: sample.text, confidence: sample.confidence }],
      processing_ms: 0,
    })
    commitSign(sample.sign, sample.text, sample.confidence, 'demo')
  }

  const transcriptText = transcriptWords.join(' ')

  const handleSpeak = () => {
    if (!transcriptText) {
      toast.info('Nothing to speak yet.')
      return
    }
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    setSpeaking(true)
    const ok = speakText(transcriptText, {
      rate: prefs.speech_rate,
      pitch: prefs.speech_pitch,
      onEnd: () => setSpeaking(false),
    })
    if (!ok) {
      setSpeaking(false)
      toast.error('Text-to-speech is not supported in this browser.')
    }
  }

  const handleSaveToHistory = async () => {
    if (!transcriptText) {
      toast.info('Translate at least one sign before saving.')
      return
    }
    if (!user) {
      toast.info('Please sign in to save translations to your history.')
      return
    }
    try {
      const latest = sessionHistory[0]
      await api.history.create({
        source_type: 'live',
        input_text: sessionHistory.map((h) => h.sign).reverse().join(', '),
        output_text: transcriptText,
        recognized_sign: latest?.sign ?? null,
        confidence: latest?.confidence ?? null,
        mode: demoMode ? 'demo' : pipelineStatus?.trained_model_loaded ? 'model' : 'geometric',
        language: prefs.preferred_language,
      })
      toast.success('Translation saved to your history!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save translation.')
    }
  }

  const handleCopy = async () => {
    if (!transcriptText) return
    try {
      await navigator.clipboard.writeText(transcriptText)
      toast.success('Copied translated text.')
    } catch {
      toast.error('Clipboard permission denied.')
    }
  }

  const openCollector = async () => {
    setCollectOpen(true)
    try {
      const stats = await api.translate.datasetStats()
      setDatasetStats(stats)
    } catch {
      // ignore
    }
  }

  const handleCollectSample = async () => {
    if (!detectedHands.length) {
      toast.error('Show a hand clearly in the webcam preview first so landmarks can be captured.')
      return
    }
    setCollecting(true)
    try {
      const hand = detectedHands[0]
      const res = await api.translate.collectSample(sampleLabel, hand.handedness, hand.landmarks)
      toast.success(`${res.message} (${res.label_count} total for ${res.label})`)
      const stats = await api.translate.datasetStats()
      setDatasetStats(stats)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save landmark sample.')
    } finally {
      setCollecting(false)
    }
  }

  const currentConfidencePct = Math.round((liveResult?.confidence ?? 0) * 100)
  const stabilityPct = Math.round((liveResult?.stability ?? 0) * 100)

  return (
    <AppShell
      title="Live Sign Language Translator"
      subtitle="Real-time webcam hand landmark detection and Indian Sign Language recognition."
      actions={
        <div className="flex items-center gap-2">
          <Badge variant={demoMode ? 'amber' : pipelineStatus?.trained_model_loaded ? 'emerald' : 'indigo'}>
            {demoMode
              ? 'DEMO MODE — Simulated'
              : pipelineStatus?.active_mode_label ?? 'Checking Pipeline...'}
          </Badge>
          <Button variant="outline" size="sm" onClick={openCollector}>
            <Database className="h-4 w-4 text-[#4338CA]" />
            Collect Sample
          </Button>
        </div>
      }
    >
      {/* Prominent Demo / Honest Status Banner */}
      {demoMode && (
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 px-5 py-3.5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                DEMO MODE ACTIVE — Simulated Output Only
              </p>
              <p className="text-xs text-amber-800/90 dark:text-amber-300/90">
                You are viewing scripted sample outputs for interface testing. This is NOT real-time AI webcam recognition.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setDemoMode(false)}>
            Exit Demo Mode
          </Button>
        </div>
      )}

      {!demoMode && statusError && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-900 px-5 py-3.5 text-sm text-rose-800 dark:text-rose-200">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Backend AI service unreachable</p>
            <p className="text-xs mt-0.5">{statusError}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setDemoMode(true)}>
            Try Demo Mode
          </Button>
        </div>
      )}

      {!demoMode && pipelineStatus && !pipelineStatus.trained_model_loaded && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 dark:bg-indigo-950/40 dark:border-indigo-900 px-5 py-3 text-xs text-indigo-900 dark:text-indigo-200">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#4338CA] dark:text-indigo-400" />
          <p>{pipelineStatus.note}</p>
        </div>
      )}

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Webcam Preview + Controls */}
        <div className="xl:col-span-7 space-y-4">
          <Card className="overflow-hidden">
            <div className="relative aspect-[4/3] w-full bg-[#0F172A] flex items-center justify-center overflow-hidden">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`h-full w-full object-cover scale-x-[-1] ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas ref={captureCanvasRef} className="hidden" />

              {cameraActive && (
                <HandLandmarkCanvas hands={detectedHands} width={640} height={480} mirrored />
              )}

              {/* Live overlay status pills */}
              {cameraActive && (
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 backdrop-blur px-3 py-1 text-xs font-semibold text-white">
                    <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
                    {detectedHands.length > 0
                      ? `${detectedHands.length} hand${detectedHands.length > 1 ? 's' : ''} detected`
                      : 'Searching for hands...'}
                  </span>
                  {liveResult && liveResult.processing_ms > 0 && (
                    <span className="rounded-full bg-slate-900/75 backdrop-blur px-2.5 py-1 text-[11px] font-mono text-slate-200">
                      {liveResult.processing_ms.toFixed(0)} ms
                    </span>
                  )}
                </div>
              )}

              {/* Idle / Error placeholder */}
              {!cameraActive && (
                <div className="p-8 text-center max-w-md space-y-4">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-teal-300">
                    <Camera className="h-8 w-8" />
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    {demoMode ? 'Demo Preview Ready' : 'Webcam Feed Inactive'}
                  </h3>
                  <p className="text-sm text-slate-300">
                    {cameraError
                      ? cameraError
                      : demoMode
                        ? 'Click "Simulate Next Sign" below to preview the translation workflow with clearly labelled demo data.'
                        : 'Click "Start Camera" to begin real-time OpenCV + MediaPipe hand landmark detection for Indian Sign Language.'}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                    {!demoMode ? (
                      <>
                        <Button variant="teal" size="md" onClick={startCamera}>
                          <Camera className="h-4 w-4" />
                          Start Camera
                        </Button>
                        <Button
                          variant="outline"
                          size="md"
                          onClick={() => {
                            stopCamera()
                            setDemoMode(true)
                          }}
                          className="border-white/25 bg-white/10 text-white hover:bg-white/20"
                        >
                          Use Demo Mode
                        </Button>
                      </>
                    ) : (
                      <Button variant="teal" size="md" onClick={triggerDemoStep}>
                        <Play className="h-4 w-4" />
                        Simulate Next Sign
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 px-5 py-3.5 bg-white dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2">
                {cameraActive ? (
                  <Button variant="danger" size="sm" onClick={stopCamera}>
                    <CameraOff className="h-4 w-4" />
                    Stop Camera
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={startCamera}>
                    <Camera className="h-4 w-4" />
                    Start Camera
                  </Button>
                )}

                {demoMode && (
                  <Button variant="teal" size="sm" onClick={triggerDemoStep}>
                    <Play className="h-4 w-4" />
                    Simulate Next Sign
                  </Button>
                )}

                <label className="ml-2 inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoAppend}
                    onChange={(e) => setAutoAppend(e.target.checked)}
                    className="rounded border-slate-300 text-[#4338CA] focus:ring-[#4338CA]"
                  />
                  Auto-add stable signs
                </label>
              </div>

              {!demoMode && (
                <button
                  onClick={() => {
                    stopCamera()
                    setDemoMode(true)
                  }}
                  className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline"
                >
                  Switch to Demo Mode
                </button>
              )}
            </div>
          </Card>

          {/* Supported Gestures Reference Strip */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#14B8A6]" />
                Supported Static Live Gestures
              </h3>
              <span className="text-xs text-slate-500">
                {pipelineStatus?.supported_live_gestures.length ?? 14} classes
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(pipelineStatus?.supported_live_gestures ?? [
                'NAMASTE', 'HELLO', 'HELP', 'YES', 'NO',
                'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
              ]).map((g) => (
                <span
                  key={g}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                    liveResult?.recognized_sign === g
                      ? 'bg-[#14B8A6] text-white border-[#14B8A6]'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {g}
                </span>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Recognition Output + Sentence Builder + Session Log */}
        <div className="xl:col-span-5 space-y-4">
          {/* Active Recognition Card */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Recognized Sign
              </span>
              {liveResult?.mode && (
                <Badge variant={liveResult.mode === 'demo' ? 'amber' : liveResult.mode === 'model' ? 'emerald' : 'teal'}>
                  {liveResult.mode_label}
                </Badge>
              )}
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-indigo-50/90 to-teal-50/70 dark:from-slate-800 dark:to-indigo-950/50 border border-indigo-100/80 dark:border-slate-700 p-5 text-center">
              <p className="text-4xl font-extrabold tracking-tight text-[#0F172A] dark:text-white min-h-[48px]">
                {liveResult?.display_text ?? '—'}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {liveResult?.message ?? 'Waiting for hand landmarks...'}
              </p>
            </div>

            {/* Confidence & Stability Meters */}
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Confidence</span>
                  <span className="font-bold text-[#4338CA] dark:text-indigo-400">{currentConfidencePct}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#4338CA] to-[#60A5FA] transition-all duration-200"
                    style={{ width: `${currentConfidencePct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">Frame Stability</span>
                  <span className="font-bold text-teal-600 dark:text-teal-400">{stabilityPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#14B8A6] to-emerald-400 transition-all duration-200"
                    style={{ width: `${stabilityPct}%` }}
                  />
                </div>
              </div>
            </div>

            {liveResult?.recognized_sign && liveResult.display_text && (
              <Button
                variant="secondary"
                size="sm"
                className="w-full mt-4"
                onClick={() =>
                  commitSign(
                    liveResult.recognized_sign!,
                    liveResult.display_text!,
                    liveResult.confidence,
                    liveResult.mode
                  )
                }
              >
                <Plus className="h-4 w-4" />
                Add &ldquo;{liveResult.display_text}&rdquo; to Sentence
              </Button>
            )}
          </Card>

          {/* Translated Text Output */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Translated Text Output
              </span>
              <span className="text-xs text-slate-500">{transcriptWords.length} words</span>
            </div>

            <div className="min-h-[96px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-4 text-base font-medium text-[#0F172A] dark:text-white leading-relaxed">
              {transcriptText || (
                <span className="text-sm font-normal text-slate-400">
                  Recognized signs will build into a readable sentence here...
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="teal" size="sm" onClick={handleSpeak}>
                {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {speaking ? 'Stop' : 'Speak'}
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveToHistory}>
                <Save className="h-4 w-4" />
                Save
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopy}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTranscriptWords((prev) => prev.slice(0, -1))}
                disabled={transcriptWords.length === 0}
              >
                <Undo2 className="h-4 w-4" />
                Undo
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTranscriptWords([])
                  lastCommittedRef.current = null
                }}
                disabled={transcriptWords.length === 0}
              >
                <Eraser className="h-4 w-4" />
                Clear
              </Button>
            </div>
          </Card>

          {/* Session Feed */}
          <Card className="p-5">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white mb-3">Session Log</h3>
            {sessionHistory.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No signs captured in this session yet.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {sessionHistory.map((item, idx) => (
                  <div
                    key={`${item.time}-${idx}`}
                    className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className={`h-3.5 w-3.5 ${item.mode === 'demo' ? 'text-amber-500' : 'text-teal-500'}`} />
                      <span className="font-semibold text-[#0F172A] dark:text-white">{item.text}</span>
                      {item.mode === 'demo' && <Badge variant="amber">demo</Badge>}
                    </div>
                    <span className="text-slate-400 font-mono">
                      {Math.round(item.confidence * 100)}% · {item.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Dataset Sample Collector Modal */}
      <Modal
        open={collectOpen}
        onClose={() => setCollectOpen(false)}
        title="Expand ISL Training Dataset"
        subtitle="Save real normalized 21-point hand landmarks to SQLite to train a custom ML model."
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 p-3.5 text-xs text-indigo-900 dark:text-indigo-200 leading-relaxed">
            Keep your webcam running with your hand clearly detected. Choose a gesture label and click{' '}
            <strong>Capture Landmark Sample</strong> 15–30 times from slight angle variations. Then run{' '}
            <code className="font-mono bg-white/80 dark:bg-slate-900 px-1.5 py-0.5 rounded">
              python -m ai.train_model
            </code>{' '}
            inside <code className="font-mono">backend/</code> to train your real classifier.
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Gesture Class Label
            </label>
            <input
              type="text"
              value={sampleLabel}
              onChange={(e) => setSampleLabel(e.target.value.toUpperCase())}
              placeholder="e.g. NAMASTE, THANK_YOU, WATER"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm font-mono focus:border-[#4338CA] focus:outline-none"
            />
          </div>

          <Button
            variant="primary"
            className="w-full"
            loading={collecting}
            onClick={handleCollectSample}
          >
            <Database className="h-4 w-4" />
            Capture Current Hand Landmarks ({detectedHands.length ? 'Hand ready' : 'No hand in view'})
          </Button>

          {datasetStats && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Stored Samples: {datasetStats.total_samples}
              </p>
              {datasetStats.classes.length === 0 ? (
                <p className="text-xs text-slate-400">No custom samples collected yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {datasetStats.classes.map((c) => (
                    <Badge key={c.label} variant="teal">
                      {c.label}: {c.count}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </AppShell>
  )
}
