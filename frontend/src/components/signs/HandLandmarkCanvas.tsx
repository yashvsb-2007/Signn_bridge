import { useEffect, useRef } from 'react'
import type { DetectedHand } from '../../types'

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]

interface HandLandmarkCanvasProps {
  hands: DetectedHand[]
  width: number
  height: number
  mirrored?: boolean
}

export function HandLandmarkCanvas({ hands, width, height, mirrored = true }: HandLandmarkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (!hands.length) return

    for (const hand of hands) {
      const pts = hand.landmarks.map((lm) => ({
        x: (mirrored ? 1 - lm.x : lm.x) * canvas.width,
        y: lm.y * canvas.height,
      }))

      // Bounding box
      const xs = pts.map((p) => p.x)
      const ys = pts.map((p) => p.y)
      const minX = Math.max(0, Math.min(...xs) - 16)
      const maxX = Math.min(canvas.width, Math.max(...xs) + 16)
      const minY = Math.max(0, Math.min(...ys) - 16)
      const maxY = Math.min(canvas.height, Math.max(...ys) + 16)

      ctx.strokeStyle = 'rgba(20, 184, 166, 0.55)'
      ctx.lineWidth = 1.5
      ctx.setLineDash([6, 4])
      ctx.strokeRect(minX, minY, maxX - minX, maxY - minY)
      ctx.setLineDash([])

      // Label tag
      const label = `${hand.handedness} hand`
      ctx.font = '600 12px Inter, sans-serif'
      const textWidth = ctx.measureText(label).width
      ctx.fillStyle = 'rgba(67, 56, 202, 0.92)'
      ctx.beginPath()
      ctx.roundRect(minX, Math.max(6, minY - 24), textWidth + 14, 20, 6)
      ctx.fill()
      ctx.fillStyle = '#FFFFFF'
      ctx.fillText(label, minX + 7, Math.max(20, minY - 10))

      // Skeleton connections
      ctx.strokeStyle = '#60A5FA'
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      for (const [start, end] of HAND_CONNECTIONS) {
        const a = pts[start]
        const b = pts[end]
        if (!a || !b) continue
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }

      // Landmark joints
      pts.forEach((p, idx) => {
        const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20
        ctx.beginPath()
        ctx.arc(p.x, p.y, isTip ? 5.5 : 3.8, 0, Math.PI * 2)
        ctx.fillStyle = isTip ? '#14B8A6' : idx === 0 ? '#4338CA' : '#FFFFFF'
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = isTip ? '#FFFFFF' : '#4338CA'
        ctx.stroke()
      })
    }
  }, [hands, width, height, mirrored])

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}
