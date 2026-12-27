// What goes in each page's <head>, worked out at build time: link previews
// (WhatsApp, LinkedIn, search engines) read the HTML without running it.
import type { Page } from './routes'

export const SITE = 'https://manas-vamsi.github.io/qvault-site'

export const titleOf = (p: Page) => (p.slug ? `${p.title} · Q-Vault` : 'Q-Vault: proof that outlives the quantum computer')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Fills the {{title}}, {{desc}}, {{url}} and {{site}} slots of index.html for one page. */
export function withHead(html: string, p: Page, site = SITE): string {
  return html
    .replaceAll('{{title}}', esc(titleOf(p)))
    .replaceAll('{{desc}}', esc(p.description))
    .replaceAll('{{url}}', `${site}/${p.slug}`)
    .replaceAll('{{site}}', site)
}

/**
 * The Content Security Policy: the page may load code, styles, fonts and
 * images only from its own address, and send data only to itself and the
 * form endpoint. Inline style attributes stay allowed: animations set them.
 */
export function csp(formEndpoint?: string): string {
  let form = ''
  try {
    const u = new URL(formEndpoint ?? '')
    if (u.protocol === 'https:') form = ` ${u.origin}`
  } catch { /* no endpoint, or not a URL: allow nothing extra */ }
  return [
    "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
    "font-src 'self'", `connect-src 'self'${form}`, "form-action 'self'", "base-uri 'self'", "object-src 'none'",
  ].join('; ')
}

export function sitemap(slugs: string[], site = SITE): string {
  const urls = slugs.map((s) => `  <url><loc>${site}/${s}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}
