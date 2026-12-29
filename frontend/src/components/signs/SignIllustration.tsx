import { motion } from 'framer-motion'
import { AlertCircle, Hand, ArrowUp, RotateCw, MoveRight } from 'lucide-react'
import { cn } from '../../lib/utils'

interface SignIllustrationProps {
  visualKey: string
  word: string
  handCount?: number
  animate?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

/**
 * Renders a clean, clearly-labelled instructional diagram for verified ISL entries.
 * Never claims photorealistic official video; pairs vector pose guides with ISLRTC text instructions.
 */
function HandPose({
  fingers,
  pinch,
  thumbUp,
  x = 80,
  y = 85,
  scale = 1,
  flip = false,
  tilt = 0,
}: {
  fingers: { thumb?: boolean; index?: boolean; middle?: boolean; ring?: boolean; pinky?: boolean }
  pinch?: 'index' | 'middle' | 'ring' | 'pinky'
  thumbUp?: boolean
  x?: number
  y?: number
  scale?: number
  flip?: boolean
  tilt?: number
}) {
  const sx = flip ? -scale : scale
  return (
    <g transform={`translate(${x}, ${y}) scale(${sx}, ${scale}) rotate(${tilt})`}>
      {/* Wrist */}
      <rect x="-13" y="22" width="26" height="20" rx="6" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2" />
      {/* Palm */}
      <rect x="-20" y="-12" width="40" height="38" rx="14" fill="#EEF2FF" stroke="#4338CA" strokeWidth="2.4" />

      {/* Thumb */}
      {thumbUp ? (
        <path
          d="M-18 -2 C-28 -10 -28 -30 -16 -36 C-8 -38 -6 -24 -10 -12"
          fill="#EEF2FF"
          stroke="#4338CA"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : fingers.thumb ? (
        <line x1="-18" y1="6" x2="-36" y2="-10" stroke="#4338CA" strokeWidth="8.5" strokeLinecap="round" />
      ) : (
        <path d="M-18 8 Q-4 2 4 10" fill="none" stroke="#4338CA" strokeWidth="6.5" strokeLinecap="round" />
      )}

      {/* Index */}
      {fingers.index ? (
        <line x1="-12" y1="-12" x2="-15" y2="-44" stroke="#4338CA" strokeWidth="8" strokeLinecap="round" />
      ) : (
        <circle cx="-12" cy="-7" r="4.5" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2" />
      )}

      {/* Middle */}
      {fingers.middle ? (
        <line x1="-3" y1="-14" x2="-3" y2="-49" stroke="#4338CA" strokeWidth="8" strokeLinecap="round" />
      ) : (
        <circle cx="-3" cy="-8" r="4.5" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2" />
      )}

      {/* Ring */}
      {fingers.ring ? (
        <line x1="7" y1="-13" x2="8" y2="-45" stroke="#4338CA" strokeWidth="8" strokeLinecap="round" />
      ) : (
        <circle cx="7" cy="-7" r="4.5" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2" />
      )}

      {/* Pinky */}
      {fingers.pinky ? (
        <line x1="16" y1="-9" x2="19" y2="-37" stroke="#4338CA" strokeWidth="7" strokeLinecap="round" />
      ) : (
        <circle cx="15" cy="-5" r="4" fill="#C7D2FE" stroke="#4338CA" strokeWidth="2" />
      )}

      {/* Pinch highlight ring */}
      {pinch && (
        <circle
          cx={pinch === 'index' ? -12 : pinch === 'middle' ? -2 : pinch === 'ring' ? 7 : 15}
          cy={pinch === 'pinky' ? -4 : -6}
          r="9"
          fill="#14B8A6"
          fillOpacity="0.28"
          stroke="#14B8A6"
          strokeWidth="2.4"
        />
      )}

      {/* Joint accents */}
      <circle cx="0" cy="8" r="3" fill="#14B8A6" />
    </g>
  )
}

export function SignIllustration({
  visualKey,
  word,
  handCount = 1,
  animate = true,
  size = 'md',
  className,
}: SignIllustrationProps) {
  const heightClass = size === 'sm' ? 'h-24' : size === 'lg' ? 'h-56' : 'h-36'

  if (visualKey === 'unsupported') {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-300 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-800 px-3 text-center',
          heightClass,
          className
        )}
      >
        <AlertCircle className="h-7 w-7 text-amber-600 dark:text-amber-400 mb-1.5" />
        <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">No verified ISL asset</span>
        <span className="text-[11px] text-amber-700/80 dark:text-amber-300/80 mt-0.5">{word}</span>
      </div>
    )
  }

  const renderSvgContent = () => {
    switch (visualKey) {
      case 'namaste':
        return (
          <>
            <HandPose
              fingers={{ thumb: true, index: true, middle: true, ring: true, pinky: true }}
              x={64}
              y={88}
              scale={0.92}
              tilt={8}
            />
            <HandPose
              fingers={{ thumb: true, index: true, middle: true, ring: true, pinky: true }}
              x={96}
              y={88}
              scale={0.92}
              flip
              tilt={8}
            />
            <circle cx="80" cy="40" r="10" fill="none" stroke="#14B8A6" strokeWidth="2" strokeDasharray="3 3" />
          </>
        )
      case 'help':
        return (
          <>
            <HandPose
              fingers={{ index: true, middle: true, ring: true, pinky: true }}
              x={80}
              y={104}
              scale={0.85}
              tilt={-88}
            />
            <HandPose fingers={{}} thumbUp x={82} y={70} scale={0.78} />
          </>
        )
      case 'num_1':
      case 'index_up':
        return <HandPose fingers={{ index: true }} x={80} y={88} />
      case 'num_2':
        return <HandPose fingers={{ index: true, middle: true }} x={80} y={88} />
      case 'num_3':
        return <HandPose fingers={{ thumb: true, index: true, middle: true }} x={80} y={88} />
      case 'num_4':
        return <HandPose fingers={{ index: true, middle: true, ring: true, pinky: true }} x={80} y={88} />
      case 'num_5':
      case 'open_palm':
      case 'thank_you':
      case 'chest_circle':
        return (
          <HandPose
            fingers={{ thumb: true, index: true, middle: true, ring: true, pinky: true }}
            x={80}
            y={88}
          />
        )
      case 'num_6':
        return <HandPose fingers={{ index: true, middle: true, ring: true }} pinch="pinky" x={80} y={88} />
      case 'num_7':
        return <HandPose fingers={{ index: true, middle: true, pinky: true }} pinch="ring" x={80} y={88} />
      case 'num_8':
        return <HandPose fingers={{ index: true, ring: true, pinky: true }} pinch="middle" x={80} y={88} />
      case 'num_9':
        return <HandPose fingers={{ middle: true, ring: true, pinky: true }} pinch="index" x={80} y={88} />
      case 'thumb_up':
        return <HandPose fingers={{}} thumbUp x={82} y={88} />
      case 'fist':
      case 'fist_circle':
        return <HandPose fingers={{}} x={80} y={90} />
      case 'roof':
        return (
          <>
            <HandPose fingers={{ index: true, middle: true, ring: true, pinky: true }} x={62} y={88} scale={0.78} tilt={28} />
            <HandPose fingers={{ index: true, middle: true, ring: true, pinky: true }} x={98} y={88} scale={0.78} flip tilt={28} />
          </>
        )
      case 'c_curve':
        return (
          <path
            d="M104 42 C56 38 48 112 104 106"
            fill="none"
            stroke="#4338CA"
            strokeWidth="12"
            strokeLinecap="round"
          />
        )
      default:
        return handCount === 2 ? (
          <>
            <HandPose fingers={{ index: true, middle: true, ring: true, pinky: true }} x={58} y={88} scale={0.78} />
            <HandPose fingers={{ index: true, middle: true, ring: true, pinky: true }} x={102} y={88} scale={0.78} flip />
          </>
        ) : (
          <HandPose fingers={{ thumb: true, index: true, middle: true, ring: true, pinky: true }} x={80} y={88} />
        )
    }
  }

  const motionHint =
    visualKey === 'thank_you' || visualKey === 'brush_palm'
      ? { Icon: MoveRight, label: 'Move outward' }
      : visualKey === 'chest_circle' || visualKey === 'fist_circle'
        ? { Icon: RotateCw, label: 'Circular motion' }
        : visualKey === 'help' || visualKey === 'sunrise'
          ? { Icon: ArrowUp, label: 'Lift upward' }
          : null

  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50/90 via-slate-50 to-teal-50/70 dark:from-slate-800/90 dark:via-slate-800/70 dark:to-indigo-950/60 border border-indigo-100/80 dark:border-slate-700 overflow-hidden',
        heightClass,
        className
      )}
    >
      <motion.svg
        viewBox="0 0 160 132"
        className="w-full h-full max-w-[200px]"
        animate={
          animate
            ? visualKey === 'open_palm'
              ? { rotate: [0, -4, 4, 0] }
              : visualKey === 'help'
                ? { y: [2, -4, 2] }
                : { y: [0, -2, 0] }
            : undefined
        }
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        aria-label={`Instructional ISL diagram for ${word}`}
      >
        {renderSvgContent()}
      </motion.svg>

      <div className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-white/90 dark:bg-slate-900/90 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-slate-700">
        <Hand className="h-2.5 w-2.5" />
        {handCount === 2 ? '2 Hands' : '1 Hand'}
      </div>

      {motionHint && size !== 'sm' && (
        <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-teal-600/90 px-2 py-0.5 text-[10px] font-semibold text-white">
          <motionHint.Icon className="h-2.5 w-2.5" />
          {motionHint.label}
        </div>
      )}
    </div>
  )
}
