import { animate, motion, useInView, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { createContext, useContext, useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { motionTokens, springs } from '../motion'
import { PAGES, link } from '../router'

/** Navigation function from the router, shared with every Link. */
export const NavContext = createContext<(slug: string) => void>(() => {})

const press = { whileHover: { y: -2 }, whileTap: { scale: motionTokens.scale.press }, transition: springs.snappy }

export function Button({ children, onClick, primary, type = 'button', disabled }: {
  children: ReactNode; onClick?: () => void; primary?: boolean; type?: 'button' | 'submit'; disabled?: boolean
}) {
  return <motion.button type={type} className={`btn${primary ? ' pri' : ''}`} onClick={onClick} disabled={disabled} {...press}>{children}</motion.button>
}

/** An in-site link: a real href (works with new tabs and no JavaScript), routed in place on a plain click. */
export function Link({ to, children, className, button, primary, onNavigate }: {
  to: string; children: ReactNode; className?: string; button?: boolean; primary?: boolean; onNavigate?: () => void
}) {
  const go = useContext(NavContext)
  const click = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onNavigate?.()
    go(to)
  }
  const cls = button ? `btn${primary ? ' pri' : ''}` : className
  return button
    ? <motion.a href={link(to)} className={cls} onClick={click} {...press}>{children}</motion.a>
    : <a href={link(to)} className={cls} onClick={click}>{children}</a>
}

export function Logo({ size = 30 }: { size?: number }) {
  const draw = (delay: number) => ({
    initial: { pathLength: 0 }, animate: { pathLength: 1 },
    transition: { duration: motionTokens.duration.slow, delay, ease: motionTokens.easing.smooth },
  })
  const pop = (delay: number) => ({
    style: { transformBox: 'fill-box' as const, transformOrigin: 'center' },
    initial: { scale: 0 }, animate: { scale: 1 }, transition: { ...springs.bouncy, delay },
  })
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <motion.circle cx="15" cy="15" r="13" fill="#c3311c" {...pop(0)} />
      <motion.circle cx="15" cy="15" r="9.5" fill="none" stroke="#ffd7cc" strokeWidth="1.2" {...draw(0.15)} />
      <motion.path d="M15 9v5M15 14l-4 5M15 14l4 5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" {...draw(0.35)} />
      <motion.circle cx="15" cy="9" r="1.8" fill="#fff" {...pop(0.3)} />
      <motion.circle cx="11" cy="19.5" r="1.8" fill="#fff" {...pop(0.55)} />
      <motion.circle cx="19" cy="19.5" r="1.8" fill="#fff" {...pop(0.65)} />
    </svg>
  )
}

/** Counts up to its value the first time it scrolls into view. */
export function CountUp({ to, decimals = 0, prefix = '', suffix = '' }: { to: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLElement>(null)
  const seen = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const text = (v: number) => `${prefix}${v.toFixed(decimals)}${suffix}`
  useEffect(() => {
    const el = ref.current
    if (!seen || reduce || !el) return
    const c = animate(0, to, { duration: motionTokens.duration.crawl * 1.4, ease: motionTokens.easing.smooth, onUpdate: (v) => { el.textContent = text(v) } })
    return () => c.stop()
  }, [seen]) // eslint-disable-line react-hooks/exhaustive-deps
  return <b ref={ref}>{text(to)}</b>
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, springs.snappy)
  return <motion.div className="progress" style={{ scaleX }} aria-hidden="true" />
}

export function Breadcrumbs({ slug }: { slug: string }) {
  const page = PAGES.find((p) => p.slug === slug)
  if (!slug) return null
  return (
    <nav aria-label="Breadcrumb" className="crumbs">
      <ol>
        <li><Link to="">Home</Link></li>
        <li aria-current="page">{page?.title ?? 'Page not found'}</li>
      </ol>
    </nav>
  )
}
