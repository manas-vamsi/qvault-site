// The pilot request form's logic: validation and a careful sender. With
// many people submitting at once, the server may answer "busy" (429/503);
// the sender then waits a growing, randomised time before one more try, so
// a crowd of retries doesn't arrive all at once and make it worse.

export interface PilotRequest {
  name: string
  email: string
  company: string
  documents: string
  message: string
  website: string // honeypot: hidden from people, bots fill it in
}

export const EMPTY: PilotRequest = { name: '', email: '', company: '', documents: '', message: '', website: '' }

export const DOC_COUNTS = ['Under 10,000', '10,000 to 1 million', 'Over 1 million', 'Not sure yet']

export type Errors = Partial<Record<keyof PilotRequest, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validate(r: PilotRequest): Errors {
  const e: Errors = {}
  if (r.name.trim().length < 2) e.name = 'Please enter your name.'
  if (!EMAIL.test(r.email.trim())) e.email = 'Please enter a work email, like name@company.com.'
  if (r.company.trim().length < 2) e.company = 'Please enter your company.'
  if (!DOC_COUNTS.includes(r.documents)) e.documents = 'Please choose roughly how many documents.'
  if (r.message.length > 2000) e.message = 'Please keep it under 2,000 characters.'
  for (const k of ['name', 'company'] as const) if (r[k].length > 200) e[k] = 'Please keep it under 200 characters.'
  return e
}

/** Where requests go. The site has no server: the form opens the visitor's own mail app. */
export const CONTACT_EMAIL = 'manasavamsi1214@gmail.com'
/** The founder's LinkedIn profile; leave empty to hide the link. */
export const LINKEDIN_URL = ''

/** A mailto: link that opens the visitor's mail app (Outlook, Gmail, Mail) with the message ready. */
export function mailto(subject: string, body = '', to = CONTACT_EMAIL): string {
  const q = [`subject=${encodeURIComponent(subject)}`, body && `body=${encodeURIComponent(body)}`].filter(Boolean).join('&')
  return `mailto:${to}?${q}`
}

/** The pilot request as an email the visitor sends themselves. */
export function pilotMail(r: PilotRequest): string {
  const lines = [`Name: ${r.name.trim()}`, `Work email: ${r.email.trim()}`, `Company: ${r.company.trim()}`, `Signed documents kept: ${r.documents}`]
  if (r.message.trim()) lines.push('', r.message.trim())
  return mailto(`Q-Vault pilot request: ${r.company.trim()}`, lines.join('\n'))
}

/** Full-jitter exponential backoff: random wait in [0, base * 2^attempt). */
export function backoffMs(attempt: number, base = 500, cap = 8000, rnd = Math.random): number {
  return Math.floor(rnd() * Math.min(cap, base * 2 ** attempt))
}

export type SendResult = { ok: true } | { ok: false; reason: 'busy' | 'rejected' | 'network' | 'spam' }

interface SendOptions {
  endpoint: string
  attempts?: number
  timeoutMs?: number
  fetchFn?: typeof fetch
  sleep?: (ms: number) => Promise<void>
}

/**
 * Sends one request. The same request_id goes with every retry, so a server
 * that checks it can store the request once even if a reply was lost.
 */
export async function sendRequest(r: PilotRequest, key: string, o: SendOptions): Promise<SendResult> {
  if (r.website !== '') return { ok: true } // a bot: pretend success, send nothing
  const { attempts = 4, timeoutMs = 10000, fetchFn = fetch, sleep = (ms) => new Promise((res) => setTimeout(res, ms)) } = o
  const body = JSON.stringify({ name: r.name.trim(), email: r.email.trim(), company: r.company.trim(), documents: r.documents, message: r.message.trim(), request_id: key })
  let reason: 'busy' | 'network' = 'network'
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await sleep(backoffMs(attempt))
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), timeoutMs)
    try {
      const res = await fetchFn(o.endpoint, {
        method: 'POST', body, signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, // no custom headers: they fail the browser's CORS check on form services
      })
      if (res.ok) return { ok: true }
      if (res.status === 429 || res.status >= 500) { reason = 'busy'; continue }
      return { ok: false, reason: 'rejected' }
    } catch {
      reason = 'network'
    } finally {
      clearTimeout(timer)
    }
  }
  return { ok: false, reason }
}
