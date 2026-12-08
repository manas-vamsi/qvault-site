// A tiny router: real paths (/how-it-works) on a normal web host, or plain
// #names when the build is made for a host that can't serve paths (set
// VITE_ROUTING=hash). Short links (/try) are redirected to their pages.
import { useCallback, useEffect, useState } from 'react'

import { PAGES, SHORT } from './routes'

export { PAGES, SHORT }
export type { Page } from './routes'

const SLUG = /^[a-z0-9-]*$/

/** Turns a path below the base, or a hash, into a page slug. */
export function parse(raw: string): { slug: string; known: boolean; short: boolean } {
  let s = raw.replace(/^[#/]+|\/+$/g, '').toLowerCase()
  if (s === 'home') s = ''
  if (!SLUG.test(s)) return { slug: s, known: false, short: false }
  if (Object.hasOwn(SHORT, s)) return { slug: SHORT[s], known: true, short: true }
  return { slug: s, known: PAGES.some((p) => p.slug === s), short: false }
}

export type Mode = 'path' | 'hash'

export function href(slug: string, mode: Mode, base: string): string {
  if (mode === 'hash') return `#${slug || 'home'}`
  return `${base.replace(/\/?$/, '/')}${slug}`
}

const MODE: Mode = import.meta.env.VITE_ROUTING === 'hash' ? 'hash' : 'path'
const BASE = import.meta.env.BASE_URL

function readLocation(): string {
  if (MODE === 'hash') return location.hash
  const base = BASE.replace(/\/$/, '')
  return location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname
}

export const link = (slug: string) => href(slug, MODE, BASE)

export function useRoute(): [ReturnType<typeof parse>, (slug: string) => void] {
  const [route, setRoute] = useState(() => parse(readLocation()))
  useEffect(() => {
    const sync = () => setRoute(parse(readLocation()))
    window.addEventListener(MODE === 'hash' ? 'hashchange' : 'popstate', sync)
    return () => window.removeEventListener(MODE === 'hash' ? 'hashchange' : 'popstate', sync)
  }, [])
  // A short link is replaced by its full address, so people bookmark that.
  useEffect(() => {
    if (route.short) history.replaceState(null, '', link(route.slug))
  }, [route])
  const go = useCallback((slug: string) => {
    if (MODE === 'hash') location.hash = slug || 'home'
    else history.pushState(null, '', link(slug))
    setRoute(parse(slug))
    window.scrollTo({ top: 0 })
  }, [])
  return [route, go]
}
