import { motion, useTransform, type MotionValue } from 'motion/react'
import { useMemo } from 'react'
import { motionTokens, springs } from '../motion'

const seeded = (seed: number) => {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

/** The registrar's desk at night. px/py are the pointer, -1..1, for parallax. */
export function Scene({ px, py }: { px: MotionValue<number>; py: MotionValue<number> }) {
  const { blocks, lights, drops } = useMemo(() => {
    const rnd = seeded(7)
    const blocks: { x: number; y: number; w: number; h: number }[] = []
    const lights: { x: number; y: number }[] = []
    for (let x = 830; x < 1370; ) {
      const w = 26 + rnd() * 40, h = 50 + rnd() * 120, y = 470 - h
      blocks.push({ x, y, w, h })
      for (let wy = y + 10; wy < 460; wy += 14)
        for (let wx = x + 6; wx < x + w - 8; wx += 11) if (rnd() < 0.22) lights.push({ x: wx, y: wy })
      x += w + 2
    }
    const drops = Array.from({ length: 70 }, () => ({
      x: 850 + rnd() * 520, len: 12 + rnd() * 18, dur: 0.7 + rnd() * 0.6, delay: -rnd() * 2,
    }))
    return { blocks, lights, drops }
  }, [])
  // Far things move less than near things: the moon least, the city more.
  const moonX = useTransform(px, (v) => v * -6), moonY = useTransform(py, (v) => v * -4)
  const cityX = useTransform(px, (v) => v * -14), cityY = useTransform(py, (v) => v * -6)
  const glowX = useTransform(px, (v) => v * 24)

  return (
    <svg className="scene" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMax slice" role="img"
      aria-label="A registrar's desk at night: a sale deed on stamp paper with a red wax seal under a desk lamp, files tied with red tape, a glass of chai, and a rainy window over a sleeping city.">
      <defs>
        <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#112a36" /><stop offset="1" stopColor="#1d4148" /></linearGradient>
        <radialGradient id="glow" cx=".5" cy="0" r="1"><stop offset="0" stopColor="#ffd98a" stopOpacity=".42" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        <radialGradient id="moonGlow" cx=".5" cy=".5" r=".5"><stop offset=".55" stopColor="#f3eed6" stopOpacity=".35" /><stop offset="1" stopColor="#f3eed6" stopOpacity="0" /></radialGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a271b" /><stop offset="1" stopColor="#1d130d" /></linearGradient>
        <clipPath id="win"><rect x="840" y="70" width="520" height="400" rx="6" /></clipPath>
      </defs>
      <rect width="1440" height="800" fill="#0c1714" />
      <rect x="822" y="52" width="556" height="436" rx="10" fill="#1a2e28" />
      <g clipPath="url(#win)">
        <rect x="840" y="70" width="520" height="400" fill="url(#glass)" />
        <motion.g style={{ x: moonX, y: moonY }}>
          <circle cx="1250" cy="160" r="90" fill="url(#moonGlow)" />
          <circle cx="1250" cy="160" r="30" fill="#f3eed6" />
        </motion.g>
        <motion.g style={{ x: cityX, y: cityY }} fill="#08130f">
          {blocks.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h + 20} />)}
          <path d="M1000 490v-90h50v90z M1025 330c-30 20-30 50-30 70h60c0-20 0-50-30-70z M1025 318v12" />
          {lights.map((l, i) => <rect key={i} className="lit" x={l.x} y={l.y} width="4" height="6" style={{ animationDelay: `${(i % 9) * -1.3}s` }} />)}
        </motion.g>
        <g className="rain" stroke="#a8cdd2" strokeWidth="1.4" strokeLinecap="round" opacity=".3">
          {drops.map((d, i) => (
            <line key={i} x1={d.x} y1="70" x2={d.x - 4} y2={70 + d.len} style={{ animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s` }} />
          ))}
        </g>
      </g>
      <path d="M1100 70v400M840 270h520" stroke="#1a2e28" strokeWidth="12" />
      <rect x="812" y="480" width="576" height="16" rx="3" fill="#24392f" />
      <path d="M0 590H1440V800H0Z" fill="url(#wood)" />
      <path d="M0 590H1440" stroke="#5a3e2a" strokeWidth="4" />
      <motion.polygon points="610,300 760,300 1150,690 230,690" fill="url(#glow)" style={{ x: glowX }}
        animate={{ opacity: [0.85, 1, 0.9, 1] }}
        transition={{ duration: motionTokens.duration.ambient, repeat: Infinity, ease: 'easeInOut' }} />
      <ellipse cx="690" cy="618" rx="70" ry="12" fill="#000" opacity=".35" />
      <rect x="640" y="600" width="100" height="16" rx="6" fill="#2b3b36" />
      <path d="M690 600 L650 420 L700 300" stroke="#33463f" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M620 300 Q685 236 760 300 Z" fill="#c3311c" />
      <path d="M620 300 Q685 236 760 300" fill="none" stroke="#e85d43" strokeWidth="3" />
      <ellipse cx="690" cy="302" rx="70" ry="9" fill="#ffe7b0" />
      <g transform="translate(1150 512)">
        <ellipse cx="110" cy="84" rx="130" ry="12" fill="#000" opacity=".35" />
        <rect x="0" y="52" width="220" height="30" rx="3" fill="#b9a173" /><rect x="0" y="52" width="220" height="6" fill="#d1bd92" />
        <rect x="10" y="24" width="206" height="30" rx="3" fill="#c9b48a" /><rect x="10" y="24" width="206" height="6" fill="#dccaa4" />
        <rect x="-4" y="0" width="200" height="26" rx="3" fill="#bfa77b" /><rect x="-4" y="0" width="200" height="6" fill="#d6c299" />
        <rect x="120" y="-2" width="12" height="86" fill="#b3261e" />
        <path d="M126 -2 l-14 -14 M126 -2 l14 -12" stroke="#b3261e" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g transform="translate(780 604) skewX(-14)">
        <rect x="6" y="8" width="330" height="150" fill="#000" opacity=".3" />
        <rect x="0" y="0" width="330" height="150" fill="#dfeccf" />
        <rect x="8" y="8" width="314" height="134" fill="none" stroke="#3f8f7a" strokeWidth="1.5" strokeDasharray="2 3" />
        <rect x="20" y="18" width="110" height="9" rx="2" fill="#2d5a4e" />
        <g fill="#7d968b">
          {[[220, 40], [190, 54], [230, 68], [160, 82], [200, 96]].map(([w, y]) => <rect key={y} x="20" y={y} width={w} height="5" rx="2" />)}
        </g>
        <motion.path d="M30 128 q20 -16 34 -2 t36 -4" stroke="#1d3a8a" strokeWidth="2.5" fill="none"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
          transition={{ duration: motionTokens.duration.crawl, delay: motionTokens.duration.slow, ease: motionTokens.easing.smooth }} />
        <g transform="translate(272 108)">
          <motion.circle r="30" fill="none" stroke="#ff8a6e" strokeWidth="3" style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            initial={{ scale: 1, opacity: 0 }} animate={{ scale: [1, 2.6], opacity: [0.8, 0] }}
            transition={{ duration: motionTokens.duration.crawl, delay: 1.8, ease: motionTokens.easing.smooth }} />
          <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            initial={{ scale: 2, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ ...springs.bouncy, delay: 1.6 }}>
            <circle r="30" fill="#a8261a" /><circle r="30" fill="none" stroke="#d94a33" strokeWidth="3" />
            <circle r="21" fill="none" stroke="#f0a593" strokeWidth="1.4" />
            <path d="M0 -11v8M0 -3l-8 10M0 -3l8 10" stroke="#ffe0d6" strokeWidth="2.2" strokeLinecap="round" />
          </motion.g>
        </g>
      </g>
      <g transform="translate(560 560)">
        <ellipse cx="22" cy="58" rx="26" ry="6" fill="#000" opacity=".35" />
        <path d="M2 4 L42 4 L37 56 L7 56 Z" fill="#f2e6c8" opacity=".35" />
        <path d="M5 20 L39 20 L37 56 L7 56 Z" fill="#b8742d" />
        <path d="M2 4 L42 4" stroke="#f6efdc" strokeWidth="2" opacity=".7" />
        <g className="steam" stroke="#f3eed6" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M12 -8 q-6 -14 4 -24" /><path d="M24 -6 q-6 -16 4 -26" style={{ animationDelay: '-1.5s' }} />
        </g>
      </g>
    </svg>
  )
}
