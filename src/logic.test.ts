import { describe, expect, it } from 'vitest'
import { CERT_END, ORIGINAL, YEAR0, YEAR1, deedText, diffMask, dialState, groupHex, hex, merkleLevels, pathOf, sha384 } from './logic'

describe('sha384', () => {
  it('matches the FIPS 180 test vector for "abc"', async () => {
    expect(hex(await sha384('abc'))).toBe(
      'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
    )
  })
  it('changes completely when one character of the deed changes', async () => {
    const a = hex(await sha384(deedText(ORIGINAL)))
    const b = hex(await sha384(deedText({ ...ORIGINAL, plot: '43' })))
    expect(a).not.toBe(b)
    expect(diffMask(a, b).filter(Boolean).length).toBeGreaterThan(60)
  })
})

describe('deedText', () => {
  it('names every editable field', () => {
    const t = deedText({ buyer: 'Suresh Verma', price: '4,50,000', plot: '7' })
    expect(t).toContain('Buyer: Suresh Verma')
    expect(t).toContain('Rs 4,50,000')
    expect(t).toContain('Plot 7,')
  })
})

describe('diffMask and groupHex', () => {
  it('marks only the changed characters', () => {
    expect(diffMask('abcd', 'abxd')).toEqual([false, false, true, false])
    expect(diffMask('ab', 'abc')).toEqual([false, false, true])
  })
  it('groups hex in fours without a trailing space', () => {
    expect(groupHex('0123456789abcdef', 10)).toBe('0123 4567 89')
    expect(groupHex('01234567', 8)).toBe('0123 4567')
  })
})

describe('dialState', () => {
  it('trusts RSA only while the certificate is valid', () => {
    expect(dialState(YEAR0, false).rsa.tone).toBe('ok')
    expect(dialState(CERT_END - 1, false).rsa.tone).toBe('ok')
    expect(dialState(CERT_END, false).rsa.tag).toBe('Expired')
  })
  it('calls RSA forgeable once a quantum computer exists, in any year', () => {
    expect(dialState(YEAR0, true).rsa.tag).toBe('Forgeable')
    expect(dialState(YEAR1, true).rsa.tone).toBe('bad')
  })
  it('always keeps the seal provable, and mentions renewal for old deeds', () => {
    expect(dialState(2030, false).seal).not.toContain('renewed')
    expect(dialState(2060, true).seal).toContain('renewed')
    expect(dialState(2060, true).age).toBe(34)
  })
  it('refuses years outside the dial', () => {
    expect(() => dialState(YEAR0 - 1, false)).toThrow(RangeError)
    expect(() => dialState(YEAR1 + 1, false)).toThrow(RangeError)
    expect(() => dialState(2030.5, false)).toThrow(RangeError)
  })
})

describe('merkleLevels', () => {
  it('hashes each pair in sorted order, so leaf order inside a pair does not matter', async () => {
    const a = await sha384('a'), b = await sha384('b')
    const [lo, hi] = hex(a) < hex(b) ? [a, b] : [b, a]
    const joined = new Uint8Array([...lo, ...hi])
    const want = hex(await sha384(joined))
    expect(hex((await merkleLevels([a, b]))[1][0])).toBe(want)
    expect(hex((await merkleLevels([b, a]))[1][0])).toBe(want)
  })
  it('builds log2(n)+1 levels for 8 leaves and moves an odd leaf up unchanged', async () => {
    const leaves = await Promise.all(Array.from({ length: 8 }, (_, i) => sha384(`doc ${i}`)))
    expect((await merkleLevels(leaves)).map((l) => l.length)).toEqual([8, 4, 2, 1])
    const three = await merkleLevels(leaves.slice(0, 3))
    expect(three.map((l) => l.length)).toEqual([3, 2, 1])
    expect(hex(three[1][1])).toBe(hex(leaves[2]))
  })
  it('has the leaf itself as the root of a one-leaf tree, and refuses an empty tree', async () => {
    const a = await sha384('only')
    expect(hex((await merkleLevels([a])).at(-1)![0])).toBe(hex(a))
    await expect(merkleLevels([])).rejects.toThrow(RangeError)
  })
  it('finds the ancestors of a leaf', () => {
    expect(pathOf(5, 4)).toEqual([5, 2, 1, 0])
  })
})
