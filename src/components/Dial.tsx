import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { CERT_END, YEAR0, YEAR1, dialState } from '../logic'
import { motionTokens, springs } from '../motion'

const pct = (y: number) => ((y - YEAR0) / (YEAR1 - YEAR0)) * 100

export function Dial() {
  const [year, setYear] = useState(2040)
  const [quantum, setQuantum] = useState(false)
  const s = dialState(year, quantum)
  const at = `${pct(year)}%`

  return (
    <div className="dial">
      <div className="dial-top">
        <div className="age">
          <span className="roll" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.output key={year} htmlFor="yr"
                initial={{ y: '60%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-60%', opacity: 0 }}
                transition={springs.snappy}>{year}</motion.output>
            </AnimatePresence>
          </span>
          <small>{s.age === 0 ? 'The deed is brand new' : `The deed is ${s.age} year${s.age === 1 ? '' : 's'} old`}</small>
        </div>
        <label className="toggle">
          <input type="checkbox" checked={quantum} onChange={(e) => setQuantum(e.target.checked)} />
          <span className="switch" aria-hidden="true"><motion.i layout transition={springs.snappy} /></span>
          A large quantum computer exists by then
        </label>
      </div>
      <label htmlFor="yr" className="small">Year</label>
      <input type="range" id="yr" min={YEAR0} max={YEAR1} value={year} onChange={(e) => setYear(Number(e.target.value))} />

      <div className="track" aria-hidden="true">
        <div className="row">
          <b>RSA signature</b>
          <div className="bar">
            <i className="seg-ok" style={{ width: `${pct(CERT_END)}%` }} />
            <i className="seg-warn" style={{ left: `${pct(CERT_END)}%`, right: 0 }} />
            {/* Full-width layer slid right to the chosen year: transform only. */}
            <motion.i className="seg-bad slide" initial={false}
              animate={{ x: at, opacity: quantum ? 1 : 0 }} transition={springs.snappy} />
            <motion.span className="marker" initial={false} animate={{ x: at }} transition={springs.snappy}><i /></motion.span>
          </div>
        </div>
        <div className="row">
          <b>Q-Vault seal</b>
          <div className="bar">
            <i className="seg-ok" style={{ width: '100%' }} />
            <motion.span className="marker" initial={false} animate={{ x: at }} transition={springs.snappy}><i /></motion.span>
          </div>
        </div>
        <div className="axis"><span>{YEAR0}</span><span>{(YEAR0 + YEAR1) / 2}</span><span>{YEAR1}</span></div>
      </div>

      <div className="status">
        <div>
          <b>RSA signature <span className={`tag ${s.rsa.tone}`}>{s.rsa.tag}</span></b>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={s.rsa.tag} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: motionTokens.duration.fast }}>{s.rsa.text}</motion.p>
          </AnimatePresence>
        </div>
        <div>
          <b>Q-Vault seal <span className="tag ok">Provable</span></b>
          <p>{s.seal}</p>
        </div>
      </div>
    </div>
  )
}
