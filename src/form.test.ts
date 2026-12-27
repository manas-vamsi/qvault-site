import { describe, expect, it, vi } from 'vitest'
import { CONTACT_EMAIL, EMPTY, backoffMs, mailto, pilotMail, sendRequest, validate, type PilotRequest } from './form'
import { PAGES, SHORT, href, parse } from './router'

const good: PilotRequest = { ...EMPTY, name: 'Asha Rao', email: 'asha@example.com', company: 'Demo Pvt Ltd', documents: 'Over 1 million' }
const reply = (status: number) => Promise.resolve(new Response(null, { status }))
const noSleep = () => Promise.resolve()

describe('validate', () => {
  it('accepts a complete request', () => expect(validate(good)).toEqual({}))
  it('names each missing or wrong field', () => {
    const e = validate({ ...EMPTY, email: 'not-an-email' })
    expect(Object.keys(e).sort()).toEqual(['company', 'documents', 'email', 'name'])
  })
  it('limits long input', () => {
    expect(validate({ ...good, message: 'x'.repeat(2001) }).message).toBeDefined()
    expect(validate({ ...good, company: 'x'.repeat(201) }).company).toBeDefined()
  })
})

describe('backoffMs', () => {
  it('grows with each attempt and never passes the cap', () => {
    expect(backoffMs(1, 500, 8000, () => 0.999)).toBe(999)
    expect(backoffMs(3, 500, 8000, () => 0.999)).toBe(3996)
    expect(backoffMs(10, 500, 8000, () => 0.999)).toBe(7992)
    expect(backoffMs(4, 500, 8000, () => 0)).toBe(0)
  })
})

describe('sendRequest', () => {
  it('sends once and succeeds', async () => {
    const f = vi.fn(() => reply(200))
    expect(await sendRequest(good, 'k1', { endpoint: '/api', fetchFn: f, sleep: noSleep })).toEqual({ ok: true })
    expect(f).toHaveBeenCalledTimes(1)
  })
  it('retries when the server is busy, with the same idempotency key', async () => {
    const f = vi.fn().mockReturnValueOnce(reply(503)).mockReturnValueOnce(reply(429)).mockReturnValue(reply(201))
    expect(await sendRequest(good, 'same-key', { endpoint: '/api', fetchFn: f, sleep: noSleep })).toEqual({ ok: true })
    expect(f).toHaveBeenCalledTimes(3)
    const keys = f.mock.calls.map((c) => JSON.parse((c[1] as RequestInit).body as string).request_id)
    expect(new Set(keys)).toEqual(new Set(['same-key']))
  })
  it('gives up after the last attempt and says the server was busy', async () => {
    const f = vi.fn(() => reply(503))
    expect(await sendRequest(good, 'k', { endpoint: '/api', fetchFn: f, sleep: noSleep, attempts: 3 })).toEqual({ ok: false, reason: 'busy' })
    expect(f).toHaveBeenCalledTimes(3)
  })
  it('does not retry a rejected request', async () => {
    const f = vi.fn(() => reply(400))
    expect(await sendRequest(good, 'k', { endpoint: '/api', fetchFn: f, sleep: noSleep })).toEqual({ ok: false, reason: 'rejected' })
    expect(f).toHaveBeenCalledTimes(1)
  })
  it('reports network failure', async () => {
    const f = vi.fn(() => Promise.reject(new TypeError('offline')))
    expect(await sendRequest(good, 'k', { endpoint: '/api', fetchFn: f, sleep: noSleep, attempts: 2 })).toEqual({ ok: false, reason: 'network' })
  })
  it('sends nothing for a bot that filled the hidden field', async () => {
    const f = vi.fn(() => reply(200))
    expect(await sendRequest({ ...good, website: 'spam.example' }, 'k', { endpoint: '/api', fetchFn: f })).toEqual({ ok: true })
    expect(f).not.toHaveBeenCalled()
  })
})

describe('router', () => {
  it('parses paths and hashes to page slugs', () => {
    expect(parse('/how-it-works/')).toEqual({ slug: 'how-it-works', known: true, short: false })
    expect(parse('#pilot')).toEqual({ slug: 'pilot', known: true, short: false })
    expect(parse('')).toEqual({ slug: '', known: true, short: false })
    expect(parse('#home').slug).toBe('')
    expect(parse('/Security').slug).toBe('security')
  })
  it('resolves every short link to a real page', () => {
    for (const [short, slug] of Object.entries(SHORT)) {
      expect(parse(`/${short}`)).toEqual({ slug, known: true, short: true })
      expect(PAGES.some((p) => p.slug === slug)).toBe(true)
    }
  })
  it('marks unknown and malformed addresses', () => {
    expect(parse('/nope').known).toBe(false)
    expect(parse('/a/b').known).toBe(false)
    expect(parse('/<script>').known).toBe(false)
    expect(parse('/constructor').known).toBe(false) // not a short link inherited from Object
    expect(parse('/toString').known).toBe(false)
  })
  it('builds links for both routing modes', () => {
    expect(href('pilot', 'path', '/')).toBe('/pilot')
    expect(href('pilot', 'path', '/Q-vault/')).toBe('/Q-vault/pilot')
    expect(href('', 'path', '/Q-vault')).toBe('/Q-vault/')
    expect(href('', 'hash', '/')).toBe('#home')
  })
})

describe('mail-app request', () => {
  const r = { name: ' Ravi K ', email: 'ravi@acme.in', company: 'Acme & Sons', documents: 'Not sure yet', message: 'Line 1\nLine 2?', website: '' }
  it('opens the mail app addressed to us with every field, safely encoded', () => {
    const url = pilotMail(r)
    expect(url.startsWith(`mailto:${CONTACT_EMAIL}?subject=`)).toBe(true)
    expect(url).not.toMatch(/[\s&]Sons/) // "&" in a company name must not split the link
    const q = new URLSearchParams(url.slice(url.indexOf('?') + 1))
    expect(q.get('subject')).toBe('Q-Vault pilot request: Acme & Sons')
    expect(q.get('body')).toBe('Name: Ravi K\nWork email: ravi@acme.in\nCompany: Acme & Sons\nSigned documents kept: Not sure yet\n\nLine 1\nLine 2?')
  })
  it('leaves out an empty body', () => expect(mailto('Hello there')).toBe(`mailto:${CONTACT_EMAIL}?subject=Hello%20there`))
})
