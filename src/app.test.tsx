// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import App from './App'
import { PAGES } from './router'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

describe('every page renders', () => {
  for (const path of [...PAGES.map((p) => `/${p.slug}`), '/try', '/nope']) {
    it(path, async () => {
      history.replaceState(null, '', path)
      const el = document.createElement('div')
      document.body.append(el)
      const root = createRoot(el)
      await act(async () => root.render(<App />))
      expect(el.querySelector('main h1, main .hero h1')).not.toBeNull()
      act(() => root.unmount())
      el.remove()
    }, 10000)
  }
})
