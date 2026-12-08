// The site's pages and short links: shared by the router and the build.

export interface Page {
  slug: string
  title: string
  nav?: string
}

export const PAGES: Page[] = [
  { slug: '', title: 'Home' },
  { slug: 'try-it', title: 'Try it', nav: 'Try it' },
  { slug: 'how-it-works', title: 'How it works', nav: 'How it works' },
  { slug: 'security', title: 'Security', nav: 'Security' },
  { slug: 'pilot', title: 'Request a pilot' },
]

/** Short links: shareable, easy to say on a call. */
export const SHORT: Record<string, string> = {
  try: 'try-it', demo: 'try-it', forge: 'try-it',
  how: 'how-it-works', seal: 'how-it-works',
  sec: 'security', trust: 'security',
  p: 'pilot', join: 'pilot', contact: 'pilot',
}
