import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

import { PAGES, SHORT } from './src/routes.ts'

// Pages and short links that must open directly from a typed or shared URL.
const ROUTES = [...PAGES.map((p) => p.slug).filter(Boolean), ...Object.keys(SHORT)]

// A static host serves dist/<route>/index.html for /<route>, so every page
// and short link works without a server, and 404.html catches the rest.
function routeCopies(): Plugin {
  return {
    name: 'route-copies',
    apply: 'build',
    closeBundle() {
      if (process.env.VITE_ROUTING === 'hash') return
      for (const r of ROUTES) {
        mkdirSync(join('dist', r), { recursive: true })
        copyFileSync(join('dist', 'index.html'), join('dist', r, 'index.html'))
      }
      copyFileSync(join('dist', 'index.html'), join('dist', '404.html'))
    },
  }
}

// VITE_BASE: where the site lives, e.g. /Q-vault/ on GitHub Pages ('/' by
// default). Path routing needs an absolute base; the hash build uses './'.
export default defineConfig({
  base: process.env.VITE_ROUTING === 'hash' ? './' : (process.env.VITE_BASE ?? '/'),
  plugins: [react(), routeCopies()],
})
