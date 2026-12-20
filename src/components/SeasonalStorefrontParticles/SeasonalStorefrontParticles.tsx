import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import './SeasonalStorefrontParticles.css'

type SeasonalParticle = {
  left: string
  delay: string
  duration: string
  size: string
  opacity: string
  drift: string
  symbol: string
  blur: string
}

const symbols = ['✦', '✧', '·', '◦', '✦', '·']

function SeasonalStorefrontParticles() {
  const particles = useMemo<SeasonalParticle[]>(
    () =>
      Array.from({ length: 28 }, (_, index) => ({
        left: `${(index * 37 + 11) % 100}%`,
        delay: `-${((index * 1.83) % 18).toFixed(2)}s`,
        duration: `${16 + (index % 7) * 1.9}s`,
        size: `${(2 + (index % 5) * 0.75).toFixed(1)}px`,
        opacity: (0.12 + (index % 5) * 0.035).toFixed(2),
        drift: `${((index * 17) % 40) - 20}px`,
        symbol: symbols[index % symbols.length],
        blur: index % 6 === 0 ? '0.4px' : '0px',
      })),
    [],
  )

  const now = new Date()
  const isHolidayWindow =
    now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 7)

  if (!isHolidayWindow) return null

  return (
    <div className="seasonal-storefront-particles" aria-hidden="true">
      {particles.map((particle, index) => (
        <span
          className="seasonal-particle"
          key={index}
          style={
            {
              '--particle-left': particle.left,
              '--particle-delay': particle.delay,
              '--particle-duration': particle.duration,
              '--particle-size': particle.size,
              '--particle-opacity': particle.opacity,
              '--particle-drift': particle.drift,
              '--particle-blur': particle.blur,
            } as CSSProperties
          }
        >
          <span className="seasonal-particle-glyph">{particle.symbol}</span>
        </span>
      ))}
    </div>
  )
}

export default SeasonalStorefrontParticles
