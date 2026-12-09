import { describe, expect, it } from 'vitest'
import { csp, sitemap, titleOf, withHead } from './head'
import { PAGES } from './routes'

describe('withHead', () => {
  it('fills every slot and escapes text', () => {
    const html = '<title>{{title}}</title><meta content="{{desc}}"><link href="{{url}}"><meta content="{{site}}/og.png">'
    const out = withHead(html, { slug: 'pilot', title: 'A & "B"', description: '<x>' }, 'https://e.test')
    expect(out).toBe('<title>A &amp; &quot;B&quot; · Q-Vault</title><meta content="&lt;x&gt;"><link href="https://e.test/pilot"><meta content="https://e.test/og.png">')
  })
  it('gives every page a real title and description', () => {
    for (const p of PAGES) {
      expect(titleOf(p)).toContain('Q-Vault')
      expect(p.description.length).toBeGreaterThan(50)
      expect(p.description.length).toBeLessThan(200) // search engines cut longer ones
    }
  })
})

describe('csp', () => {
  it('allows sending only to itself without a form endpoint', () => {
    expect(csp()).toContain("connect-src 'self';")
    expect(csp('not a url')).toContain("connect-src 'self';")
  })
  it('adds the form endpoint origin, https only', () => {
    expect(csp('https://formspree.io/f/abc')).toContain("connect-src 'self' https://formspree.io;")
    expect(csp('http://evil.test/x')).toContain("connect-src 'self';")
    expect(csp('javascript:alert(1)')).toContain("connect-src 'self';")
  })
  it('never allows outside scripts', () => expect(csp('https://formspree.io/f/abc')).toContain("script-src 'self';"))
})

describe('sitemap', () => {
  it('lists each page once', () => {
    const xml = sitemap(['', 'pilot'], 'https://e.test')
    expect(xml).toContain('<loc>https://e.test/</loc>')
    expect(xml).toContain('<loc>https://e.test/pilot</loc>')
    expect(xml.match(/<url>/g)).toHaveLength(2)
  })
})
