import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Accessibility,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Cpu,
  Eye,
  HeartHandshake,
  Mic,
  ShieldCheck,
  Sparkles,
  Type,
  Volume2,
} from 'lucide-react'
import { SignBridgeLogo } from '../components/brand/SignBridgeLogo'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Card'

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Capture Gesture Frame',
    desc: 'Your webcam streams video locally with explicit permission. Frames are processed securely only while active.',
    icon: Camera,
  },
  {
    step: '02',
    title: 'Detect 21 Hand Landmarks',
    desc: 'OpenCV and MediaPipe extract precise 3D wrist, finger, and joint coordinates across up to two hands.',
    icon: Eye,
  },
  {
    step: '03',
    title: 'Normalize & Classify',
    desc: 'Coordinates are wrist-centered and scale-normalized before passing to our trained ML or geometric ISL classifier.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Speak & Display',
    desc: 'Recognized signs appear as readable text with confidence scores and optional real-time speech synthesis.',
    icon: Volume2,
  },
]

const FEATURES = [
  {
    title: 'Real-Time ISL Translator',
    desc: 'Live webcam workspace with skeleton landmark overlays, confidence meter, stability smoothing, and honest mode indicators.',
    icon: Camera,
    color: 'from-indigo-500 to-indigo-700',
  },
  {
    title: 'Text to Sign Guidance',
    desc: 'Converts supported English sentences into verified ISL instructional diagrams while transparently flagging unsupported words.',
    icon: Type,
    color: 'from-sky-500 to-blue-600',
  },
  {
    title: 'Voice to Text Bridge',
    desc: 'Uses the Web Speech API for live spoken transcription with editable output and one-click conversion to ISL demonstrations.',
    icon: Mic,
    color: 'from-teal-500 to-emerald-600',
  },
  {
    title: 'Verified ISL Dictionary',
    desc: 'Searchable reference covering greetings, everyday expressions, numbers 1–10, emergency signs, and two-handed alphabet notes.',
    icon: BookOpen,
    color: 'from-violet-500 to-indigo-600',
  },
  {
    title: 'Accessibility First',
    desc: 'Built-in high-contrast toggle, large text scaling, reduced motion support, keyboard-friendly navigation, and speech speed control.',
    icon: Accessibility,
    color: 'from-teal-500 to-cyan-600',
  },
  {
    title: 'Honest & Expandable AI',
    desc: 'Zero fabricated predictions. Includes a built-in landmark dataset collector and training pipeline to grow your custom ML model.',
    icon: ShieldCheck,
    color: 'from-slate-700 to-slate-900',
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 dark:border-slate-800 glass-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <SignBridgeLogo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#how-it-works" className="hover:text-[#4338CA] dark:hover:text-indigo-400 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#4338CA] dark:hover:text-indigo-400 transition-colors">
              Features
            </a>
            <a href="#accessibility" className="hover:text-[#4338CA] dark:hover:text-indigo-400 transition-colors">
              Accessibility
            </a>
            <Link to="/dictionary" className="hover:text-[#4338CA] dark:hover:text-indigo-400 transition-colors">
              ISL Dictionary
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-grid-subtle">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-50/70 via-transparent to-[#F8FAFC] dark:from-indigo-950/30 dark:to-[#0B1120] pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 space-y-6"
            >
              <Badge variant="teal" className="px-3 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Powered by MediaPipe · Focused on Indian Sign Language (ISL)
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-[#0F172A] dark:text-white">
                Every Gesture{' '}
                <span className="bg-gradient-to-r from-[#4338CA] via-[#4F46E5] to-[#14B8A6] bg-clip-text text-transparent">
                  Has a Voice.
                </span>
              </h1>

              <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                SignBridge is a modern, AI-powered Indian Sign Language translation platform bridging real-time
                communication between Deaf or hard-of-hearing individuals and everyone around them through live
                gesture recognition, speech transcription, and verified sign guidance.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link to="/register">
                  <Button variant="primary" size="lg">
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/live">
                  <Button variant="outline" size="lg">
                    <Camera className="h-4 w-4 text-[#14B8A6]" />
                    Try Live Translator
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-500" />
                  Real 21-point hand tracking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-500" />
                  No fake predictions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-teal-500" />
                  ISLRTC-aligned lexicon
                </span>
              </div>
            </motion.div>

            {/* Animated Sign-Language Landmark Bridge Illustration */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <div className="relative rounded-3xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-elevated overflow-hidden">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-400 animate-pulse" />
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      ISL Landmark Bridge Preview
                    </span>
                  </div>
                  <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-[11px] font-semibold text-[#4338CA] dark:text-indigo-300">
                    21 Keypoints / Hand
                  </span>
                </div>

                {/* Stylized animated hand-skeleton SVG */}
                <div className="relative rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#0F172A] p-6 overflow-hidden">
                  <svg viewBox="0 0 420 230" className="w-full h-auto" aria-label="Animated hand landmark tracking illustration">
                    {/* Subtle scan grid */}
                    <defs>
                      <linearGradient id="bridgeGlow" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#60A5FA" />
                        <stop offset="50%" stopColor="#14B8A6" />
                        <stop offset="100%" stopColor="#818CF8" />
                      </linearGradient>
                    </defs>

                    {/* Left hand landmark skeleton */}
                    <g stroke="#60A5FA" strokeWidth="2.4" strokeLinecap="round">
                      <line x1="95" y1="185" x2="66" y2="152" />
                      <line x1="66" y1="152" x2="48" y2="122" />
                      <line x1="95" y1="185" x2="78" y2="128" />
                      <line x1="78" y1="128" x2="72" y2="82" />
                      <line x1="95" y1="185" x2="98" y2="122" />
                      <line x1="98" y1="122" x2="100" y2="68" />
                      <line x1="95" y1="185" x2="116" y2="128" />
                      <line x1="116" y1="128" x2="124" y2="82" />
                      <line x1="95" y1="185" x2="132" y2="142" />
                      <line x1="132" y1="142" x2="144" y2="106" />
                    </g>

                    {[
                      [95, 185], [66, 152], [48, 122], [78, 128], [72, 82],
                      [98, 122], [100, 68], [116, 128], [124, 82], [132, 142], [144, 106],
                    ].map(([cx, cy], idx) => (
                      <motion.circle
                        key={idx}
                        cx={cx}
                        cy={cy}
                        r={idx % 2 === 0 && idx > 0 ? 5 : 3.8}
                        fill={idx === 6 || idx === 4 ? '#14B8A6' : '#FFFFFF'}
                        animate={{ scale: [1, 1.28, 1] }}
                        transition={{ duration: 2.2, repeat: Infinity, delay: idx * 0.12 }}
                      />
                    ))}

                    {/* Signal bridge arcs */}
                    <motion.path
                      d="M150 112 Q210 56 270 112"
                      fill="none"
                      stroke="url(#bridgeGlow)"
                      strokeWidth="3"
                      strokeDasharray="6 6"
                      animate={{ strokeDashoffset: [0, -24] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                    />
                    <motion.path
                      d="M155 138 Q210 92 265 138"
                      fill="none"
                      stroke="#14B8A6"
                      strokeWidth="2"
                      strokeOpacity="0.65"
                      strokeDasharray="4 6"
                      animate={{ strokeDashoffset: [0, -20] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                    />

                    {/* Right side voice waveform & output card */}
                    <rect x="276" y="76" width="122" height="82" rx="16" fill="rgba(255,255,255,0.08)" stroke="rgba(148,163,184,0.35)" />
                    <text x="292" y="102" fill="#99F6E4" fontSize="11" fontWeight="600" fontFamily="Inter, sans-serif">
                      DETECTED SIGN
                    </text>
                    <text x="292" y="128" fill="#FFFFFF" fontSize="22" fontWeight="800" fontFamily="Inter, sans-serif">
                      Namaste
                    </text>
                    {[0, 1, 2, 3, 4, 5, 6].map((b) => (
                      <motion.rect
                        key={b}
                        x={292 + b * 12}
                        y={138}
                        width="6"
                        height="10"
                        rx="3"
                        fill="#14B8A6"
                        animate={{ scaleY: [0.5, 1.4, 0.7, 1.2, 0.5] }}
                        transition={{ duration: 1.4, repeat: Infinity, delay: b * 0.12 }}
                        style={{ transformOrigin: `${295 + b * 12}px 148px` }}
                      />
                    ))}

                    <text x="48" y="212" fill="#94A3B8" fontSize="11" fontFamily="Inter, sans-serif">
                      OpenCV + MediaPipe → Normalized Vector → Speech Output
                    </text>
                  </svg>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                    <p className="text-lg font-bold text-[#4338CA] dark:text-indigo-400">ISL</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Primary Language</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                    <p className="text-lg font-bold text-teal-600 dark:text-teal-400">14</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Live Gestures</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
                    <p className="text-lg font-bold text-sky-600 dark:text-sky-400">2-Way</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Sign &amp; Speech</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white dark:bg-slate-900/60 border-y border-slate-200/70 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <Badge variant="indigo">Pipeline Architecture</Badge>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              How SignBridge Works
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              A modular computer-vision and machine-learning pipeline designed for clarity, accuracy, and transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map(({ step, title, desc, icon: Icon }, i) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 hover:shadow-card transition-shadow"
              >
                <span className="text-xs font-bold text-[#4338CA] dark:text-indigo-400 tracking-widest">
                  STEP {step}
                </span>
                <div className="mt-3 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#14B8A6] text-white shadow-sm">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-[#0F172A] dark:text-white">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <Badge variant="teal">Platform Modules</Badge>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              Everything Needed for Inclusive Communication
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              Built like a real-world SaaS product with dedicated modules for live translation, learning, and history.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ title, desc, icon: Icon, color }) => (
              <div
                key={title}
                className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-soft hover:shadow-card transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow-sm`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#0F172A] dark:text-white">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Accessibility Benefits */}
      <section id="accessibility" className="py-20 bg-gradient-to-br from-[#4338CA] via-[#3730A3] to-[#0F172A] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-200">
                <HeartHandshake className="h-4 w-4" />
                Built With Deaf Accessibility In Mind
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Breaking Barriers in Classrooms, Clinics &amp; Daily Life
              </h2>
              <p className="text-indigo-100/90 text-base leading-relaxed max-w-2xl">
                Indian Sign Language is a complete, natural language with its own grammar, non-manual expressions,
                and rich cultural community. SignBridge pairs visual clarity with honest engineering—clearly showing
                when a gesture is supported and encouraging verification with Deaf ISL educators and ISLRTC standards.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                {[
                  'High-contrast & large-text accessibility controls',
                  'Reduced-motion mode for visual comfort',
                  'Web Speech TTS with adjustable speed & pitch',
                  'Transparent confidence scores & Demo Mode labels',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-sm text-indigo-50">
                    <CheckCircle2 className="h-5 w-5 text-teal-300 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-7 space-y-4">
                <h3 className="text-xl font-bold">Ready to try SignBridge?</h3>
                <p className="text-sm text-indigo-100">
                  Launch the Live Translator right away or create an account to save translation history,
                  customize speech preferences, and expand the training dataset.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link to="/live" className="flex-1">
                    <Button variant="teal" size="md" className="w-full">
                      Try Live Translator
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1">
                    <Button
                      variant="outline"
                      size="md"
                      className="w-full border-white/30 bg-white/10 text-white hover:bg-white/20"
                    >
                      Create Account
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <SignBridgeLogo size="md" />
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
                Breaking Barriers Through Communication. An accessible, honest AI-powered Indian Sign Language (ISL)
                translation platform built with React, FastAPI, OpenCV, and MediaPipe.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-white mb-3">Platform</h4>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li><Link to="/live" className="hover:text-[#4338CA]">Live Translator</Link></li>
                <li><Link to="/text-to-sign" className="hover:text-[#4338CA]">Text to Sign</Link></li>
                <li><Link to="/voice-to-text" className="hover:text-[#4338CA]">Voice to Text</Link></li>
                <li><Link to="/dictionary" className="hover:text-[#4338CA]">Sign Dictionary</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-white mb-3">References &amp; Contact</h4>
              <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a
                    href="https://islrtc.nic.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#4338CA]"
                  >
                    ISLRTC Official Portal
                  </a>
                </li>
                <li>hello@signbridge.app</li>
                <li className="text-xs text-slate-400">Verify signs with Deaf ISL educators.</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} SignBridge. Built for inclusive communication.</span>
            <span>Every Gesture Has a Voice.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
