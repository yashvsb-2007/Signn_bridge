import { cn } from '../../lib/utils'

interface SignBridgeLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  inverted?: boolean
  className?: string
}

export function SignBridgeLogo({ size = 'md', showText = true, inverted = false, className }: SignBridgeLogoProps) {
  const iconDims = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9'
  const textDims = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] via-[#4F46E5] to-[#14B8A6] shadow-soft',
          iconDims
        )}
      >
        <svg viewBox="0 0 36 36" fill="none" className="w-[72%] h-[72%]" aria-hidden="true">
          {/* Stylized bridge arc connecting two open sign hands */}
          <path
            d="M5 23C9 14 27 14 31 23"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.95"
          />
          <path
            d="M9 26C12 19.5 24 19.5 27 26"
            stroke="#99F6E4"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="8" cy="14" r="2.2" fill="white" />
          <circle cx="18" cy="10" r="2.4" fill="#99F6E4" />
          <circle cx="28" cy="14" r="2.2" fill="white" />
          <path d="M8 14L18 10L28 14" stroke="white" strokeWidth="1.2" strokeOpacity="0.65" />
        </svg>
      </div>
      {showText && (
        <div className="leading-none">
          <span
            className={cn(
              'font-bold tracking-tight',
              textDims,
              inverted ? 'text-white' : 'text-[#0F172A] dark:text-white'
            )}
          >
            Sign<span className={inverted ? 'text-teal-300' : 'text-[#4338CA] dark:text-indigo-400'}>Bridge</span>
          </span>
        </div>
      )}
    </div>
  )
}
