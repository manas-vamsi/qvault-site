// Pure logic behind the page's demos, kept apart from React so it is tested.

export interface Deed {
  buyer: string
  price: string
  plot: string
}

export const ORIGINAL: Deed = { buyer: 'Ravi Kumar', price: '45,00,000', plot: '42' }

/** The text that gets fingerprinted: what the seal in 2026 covered. */
export function deedText(d: Deed): string {
  return [
    'SALE DEED',
    'Seller: Anil Sharma',
    `Buyer: ${d.buyer}`,
    `Property: Plot ${d.plot}, Survey No. 118, Demo Village`,
    `Sale price: Rs ${d.price}`,
    'Registered: 2026, Sub-Registrar Office, Demo District',
  ].join('\n')
}

const encoder = new TextEncoder()

/** Real SHA-384 through Web Crypto (browsers and Node). */
export async function sha384(data: string | Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const bytes = typeof data === 'string' ? encoder.encode(data) : data
  return new Uint8Array(await crypto.subtle.digest('SHA-384', bytes))
}

export const hex = (b: Uint8Array): string => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')

/** For each character of `now`, whether it differs from `sealed`. */
export function diffMask(sealed: string, now: string): boolean[] {
  return Array.from(now, (c, i) => c !== sealed[i])
}

/** Groups a hex string into blocks of four for reading. */
export const groupHex = (h: string, chars: number): string => h.slice(0, chars).replace(/(.{4})(?=.)/g, '$1 ')

export const YEAR0 = 2026
export const YEAR1 = 2076
/** The fictional registrar certificate is valid for three years. */
export const CERT_END = 2029

export type Tone = 'ok' | 'warn' | 'bad'

export interface DialState {
  age: number
  rsa: { tag: string; tone: Tone; text: string }
  seal: string
}

/** What each proof says about the 2026 deed in a given year. */
export function dialState(year: number, quantum: boolean): DialState {
  if (!Number.isInteger(year) || year < YEAR0 || year > YEAR1) {
    throw new RangeError(`year must be a whole year from ${YEAR0} to ${YEAR1}`)
  }
  const age = year - YEAR0
  const rsa = quantum
    ? { tag: 'Forgeable', tone: 'bad' as const, text: "A quantum computer can work out the registrar's private key and sign new deeds that check out exactly like the real one." }
    : year < CERT_END
      ? { tag: 'Trusted', tone: 'ok' as const, text: "The registrar's certificate is still valid, so today's tools trust the signature." }
      : { tag: 'Expired', tone: 'warn' as const, text: `The certificate expired in ${CERT_END}. The signature still checks, but proving it was trusted in 2026 now depends on old records.` }
  const why = quantum ? ', because ML-DSA and SLH-DSA are built to resist quantum computers' : ''
  const renew = age > 8 ? ' Its timestamp is renewed along the way, before it expires.' : ''
  return { age, rsa, seal: `The 2026 seal still shows which deed is real${why}.${renew}` }
}

function compareBytes(a: Uint8Array, b: Uint8Array): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]
  return a.length - b.length
}

/**
 * Builds a hash tree the RFC 4998 way: each pair of hashes is sorted in
 * binary ascending order, joined and hashed again. An odd last node moves up
 * unchanged. Returns every level, leaves first, root last.
 */
export async function merkleLevels(leaves: Uint8Array<ArrayBuffer>[]): Promise<Uint8Array<ArrayBuffer>[][]> {
  if (leaves.length === 0) throw new RangeError('a tree needs at least one leaf')
  const levels = [leaves]
  for (let cur = leaves; cur.length > 1; ) {
    const next: Uint8Array<ArrayBuffer>[] = []
    for (let i = 0; i < cur.length; i += 2) {
      if (i + 1 === cur.length) {
        next.push(cur[i])
        continue
      }
      const [x, y] = compareBytes(cur[i], cur[i + 1]) <= 0 ? [cur[i], cur[i + 1]] : [cur[i + 1], cur[i]]
      const joined = new Uint8Array(x.length + y.length)
      joined.set(x)
      joined.set(y, x.length)
      next.push(await sha384(joined))
    }
    levels.push(next)
    cur = next
  }
  return levels
}

/** Indexes of a leaf's ancestors on each level (the path its proof covers). */
export function pathOf(leaf: number, levelCount: number): number[] {
  return Array.from({ length: levelCount }, (_, l) => leaf >> l)
}
