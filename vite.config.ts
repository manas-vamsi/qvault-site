import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

import { PAGES, SHORT } from './src/routes.ts'
import { SITE, csp, sitemap, withHead } from './src/head.ts'

const HASH = process.env.VITE_ROUTING === 'hash'
const HOME = PAGES[0]

// Gives every page and short link its own index.html (a static host serves
// dist/<route>/index.html for /<route>), each with that page's title and
// description for link previews; 404.html catches the rest. Also writes the
// sitemap and robots.txt, and adds the Content Security Policy.
function pagesPlugin(): Plugin {
  let template = ''
  let building = false
  return {
    name: 'qvault-pages',
    configResolved(c) { building = c.command === 'build' },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (building && !HASH) html = html.replace('<head>', `<head>\n<meta http-equiv="Content-Security-Policy" content="${csp(process.env.VITE_FORM_ENDPOINT)}">`)
        template = html
        return withHead(html, HOME)
      },
    },
    closeBundle() {
      if (!building || HASH) return
      const write = (path: string, text: string) => {
        mkdirSync(join('dist', path, '..'), { recursive: true })
        writeFileSync(join('dist', path), text)
      }
      for (const p of PAGES) if (p.slug) write(`${p.slug}/index.html`, withHead(template, p))
      for (const [s, target] of Object.entries(SHORT)) write(`${s}/index.html`, withHead(template, PAGES.find((p) => p.slug === target)!))
      write('404.html', withHead(template, HOME))
      write('sitemap.xml', sitemap(PAGES.map((p) => p.slug)))
      write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
    },
  }
}

// VITE_BASE: where the site lives ('/qvault-site/' at https://manas-vamsi.github.io/qvault-site).
// Path routing needs an absolute base; the hash build uses './'.
export default defineConfig({
  base: HASH ? './' : (process.env.VITE_BASE ?? '/'),
  plugins: [react(), pagesPlugin()],
})
