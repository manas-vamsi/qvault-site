import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ORIGINAL, deedText, diffMask, groupHex, hex, sha384, type Deed } from '../logic'
import { motionTokens, springs } from '../motion'
import { Button } from './Bits'

const SHOWN = 48 // hex characters of the fingerprint shown (of 96)

const fields: { key: keyof Deed; label: string; numeric?: boolean }[] = [
  { key: 'buyer', label: 'Buyer' },
  { key: 'price', label: 'Price (Rs)', numeric: true },
  { key: 'plot', label: 'Plot no.' },
]

export function Forge() {
  const [deed, setDeed] = useState<Deed>(ORIGINAL)
  const [sealed, setSealed] = useState('')
  const [now, setNow] = useState('')
  const [unsupported, setUnsupported] = useState(false)
  const run = useRef(0)
  const firstInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!globalThis.crypto?.subtle) {
      setUnsupported(true)
      return
    }
    sha384(deedText(ORIGINAL)).then((h) => setSealed(hex(h)))
  }, [])
  useEffect(() => {
    if (unsupported) return
    const id = ++run.current
    sha384(deedText(deed)).then((h) => id === run.current && setNow(hex(h))) // drop stale answers
  }, [deed, unsupported])

  const ready = sealed !== '' && now !== ''
  const same = !ready || now === sealed
  const a = groupHex(sealed, SHOWN), b = groupHex(now, SHOWN)
  const mask = diffMask(a, b)

  return (
    <div className="demo">
      <form className="deed" aria-label="Sale deed" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
        <div className="stamp"><b>Sale Deed</b><span>Demo, all names fictional</span></div>
        <dl>
          <dt>Seller</dt><dd>Anil Sharma</dd>
          {fields.map((f, i) => (
            <div className="row-pair" key={f.key}>
              <dt><label htmlFor={f.key}>{f.label}</label></dt>
              <dd>
                <input id={f.key} ref={i === 0 ? firstInput : undefined} value={deed[f.key]} spellCheck={false}
                  inputMode={f.numeric ? 'numeric' : undefined}
                  onChange={(e) => setDeed({ ...deed, [f.key]: e.target.value })} />
              </dd>
            </div>
          ))}
          <dt>Survey</dt><dd>No. 118, Demo Village</dd>
          <dt>Registered</dt><dd>2026, Sub-Registrar Office</dd>
        </dl>
        <p className="sig">Signed: Sub-Registrar, Demo District (RSA-2048)</p>
      </form>

      <div className="panel">
        <div className="check">
          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="5" y="3" width="24" height="28" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M11 18l4 4 8-9" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" /></svg>
          <b>Today's PDF signature check <span className="tag ok">Valid</span></b>
          <p>The forger signs with the real registrar key, so this check passes for the fake deed too.</p>
        </div>
        <div className="check">
          <SealIcon broken={!same} />
          <b>Q-Vault seal from 2026 <span className={`tag ${same ? 'ok' : 'bad'}`}>{same ? 'Valid' : 'Invalid'}</span></b>
          <p>{same ? "The deed's fingerprint matches the one sealed in 2026." : 'The file has changed since 2026. Even one character gives a completely different fingerprint.'}</p>
        </div>
        <div className="fp" aria-label="Fingerprints">
          <span>Sealed in 2026</span>
          <div>{unsupported ? 'Open this page over https to try the demo.' : ready ? `${a} …` : 'computing…'}</div>
          <span>This deed now</span>
          <div aria-live="off">
            {ready && Array.from(b, (c, i) => (
              <motion.span key={`${i}-${c}`} className={mask[i] ? 'changed' : undefined}
                initial={{ opacity: 0, y: -motionTokens.distance.sm }} animate={{ opacity: 1, y: 0 }}
                transition={{ ...springs.snappy, delay: i * 0.004 }}>{c}</motion.span>
            ))}
            {ready && ' …'}
          </div>
        </div>
        <div className="verdict" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={same ? 'real' : 'forged'} className={same ? undefined : 'caught'}
              initial={{ opacity: 0, y: motionTokens.distance.sm }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -motionTokens.distance.sm, transition: { duration: motionTokens.duration.fast } }}
              transition={springs.gentle}>
              {same ? 'This is the real deed.' : 'Caught: this deed is forged.'}
            </motion.p>
          </AnimatePresence>
        </div>
        <div><Button onClick={() => { setDeed(ORIGINAL); firstInput.current?.focus() }}>Undo my changes</Button></div>
        <p className="small">The fingerprints are real SHA-384, computed in your browser. In the product, the 2026 fingerprint is signed with ML-DSA-87 and SLH-DSA and timestamped, so nobody can swap it later.</p>
      </div>
    </div>
  )
}

function SealIcon({ broken }: { broken: boolean }) {
  return (
    <motion.svg width="38" height="38" viewBox="0 0 34 34" aria-hidden="true" initial={false}
      animate={broken ? { x: [0, -3, 3, -2, 2, 0] } : { x: 0 }} transition={{ duration: motionTokens.duration.normal }}>
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} initial={false}
        animate={broken ? { rotate: -8, scale: 0.94 } : { rotate: 0, scale: 1 }} transition={springs.bouncy}>
        <circle cx="17" cy="17" r="15" fill="var(--wax)" />
        <circle cx="17" cy="17" r="10.5" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.2" />
      </motion.g>
      <motion.path d="M6 8 L14 15 L11 20 L19 23 L17 29 M14 15 L22 12 L28 16" stroke="var(--paper)" strokeWidth="2.4" fill="none"
        strokeLinecap="round" strokeLinejoin="round" initial={false}
        animate={{ pathLength: broken ? 1 : 0, opacity: broken ? 1 : 0 }} transition={{ duration: motionTokens.duration.normal }} />
    </motion.svg>
  )
}
