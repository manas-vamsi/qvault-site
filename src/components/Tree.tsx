import { motion, useInView, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { hex, merkleLevels, pathOf, sha384 } from '../logic'
import { motionTokens, springs } from '../motion'
import { Button } from './Bits'

const DOCS = [
  'Offer letter, R. Kumar', 'PF nomination, A. Shah', 'Sale deed, plot 42', 'Form 16, FY 2025-26',
  'NDA, Demo Pvt Ltd', 'Board resolution 14', 'Batch record B-209', 'Gratuity form, S. Rao',
]
const PROVEN = 2 // the document whose proof path is shown

export const STEPS = [
  { title: 'Check the signature', text: "Validate today's RSA or ECDSA signature and its certificate chain while they are still trusted, and keep the evidence." },
  { title: 'Take a fingerprint', text: 'A SHA-384 fingerprint of each file. The document itself never leaves your building.' },
  { title: 'Build one tree', text: 'Fingerprints fold pair by pair into one root, so a whole batch needs a single signature.' },
  { title: 'Seal it twice', text: 'Sign the root with ML-DSA-87 and SLH-DSA, two different quantum-safe designs, plus an RFC 3161 timestamp and a public Rekor anchor.' },
  { title: 'Hand out proof files', text: 'Each document gets an RFC 4998 evidence record, about 24 KB: the hashes on its path to the root, and the seal.' },
  { title: 'Check it anywhere', text: 'A free, open-source verifier rebuilds the path offline in a browser. No Q-Vault account needed, now or in 2070.' },
]
const LAST = STEPS.length - 1
const H = 380

export function Tree() {
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(640)
  const n = W >= 560 ? 8 : 4
  const [levels, setLevels] = useState<string[][]>([])
  const [stage, setStage] = useState(LAST) // complete at load; plays when seen
  const [playing, setPlaying] = useState(false)
  const reduce = useReducedMotion()
  const seen = useInView(box, { once: true, amount: 0.5 })

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    let live = true
    Promise.all(DOCS.slice(0, n).map((d) => sha384(d)))
      .then(merkleLevels)
      .then((lv) => live && setLevels(lv.map((l) => l.map(hex))))
    return () => { live = false }
  }, [n])
  const play = useCallback(() => {
    if (reduce) return setStage(LAST)
    setStage(0)
    setPlaying(true)
  }, [reduce])
  useEffect(() => { if (seen) play() }, [seen, play])
  useEffect(() => {
    if (!playing) return
    if (stage >= LAST) return setPlaying(false)
    const t = setTimeout(() => setStage((s) => s + 1), motionTokens.stepMs)
    return () => clearTimeout(t)
  }, [playing, stage])

  // Geometry, in real pixels so text stays 13px at any width.
  const L = Math.log2(n) + 1
  const m = 12, cell = (W - 2 * m) / n
  const leafY = H - 118, rootY = 70, docY = H - 58
  const yOf = (l: number) => leafY - (l * (leafY - rootY)) / (L - 1)
  const xOf = (l: number, j: number) => m + (j + 0.5) * cell * 2 ** l
  const boxW = (l: number) => (l === L - 1 ? 132 : Math.min(cell * 2 ** l - 10, 110))
  const path = pathOf(PROVEN, L)
  const onPath = (l: number, j: number) => stage >= 4 && path[l] === j
  const sibling = (l: number, j: number) => stage >= 4 && l < L - 1 && (path[l] ^ 1) === j
  const visible = (l: number) => (l === 0 ? stage >= 1 : stage >= 2)
  const label = (l: number, j: number) => (levels[l]?.[j] ?? '······').slice(0, l === L - 1 ? 12 : 6)

  return (
    <div className="tree">
      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" aria-current={stage === i ? 'step' : undefined} className={stage >= i ? 'done' : undefined}
              onClick={() => { setPlaying(false); setStage(i) }}>
              {stage === i && <motion.span layoutId="step-active" className="step-bar" transition={springs.snappy} />}
              <b>{s.title}</b>
              <span>{s.text}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="tree-fig">
        <div ref={box} className="tree-box">
          <svg width={W} height={H} role="img" aria-label={`${n} documents fingerprinted and folded into one hash tree whose root is sealed twice and timestamped; one document's proof path is highlighted.`}>
            {/* edges */}
            {Array.from({ length: L - 1 }, (_, l) =>
              Array.from({ length: n >> (l + 1) }, (_, j) =>
                [0, 1].map((k) => (
                  <motion.line key={`${l}-${j}-${k}`} x1={xOf(l, 2 * j + k)} y1={yOf(l) - 14} x2={xOf(l + 1, j)} y2={yOf(l + 1) + 14}
                    className={onPath(l, 2 * j + k) ? 'edge hot' : 'edge'} initial={false}
                    animate={{ pathLength: stage >= 2 ? 1 : 0, opacity: stage >= 2 ? 1 : 0 }}
                    transition={{ duration: motionTokens.duration.slow, delay: stage === 2 ? l * 0.35 : 0 }} />
                )),
              ),
            )}
            {/* documents with their signature tick */}
            {Array.from({ length: n }, (_, j) => (
              <motion.g key={`doc-${j}`} initial={false} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                animate={{ opacity: 1, y: 0, scale: stage === 0 ? [0.6, 1] : 1 }}
                transition={{ ...springs.bouncy, delay: stage === 0 ? j * motionTokens.stagger : 0 }}>
                <rect x={xOf(0, j) - 11} y={docY} width="22" height="28" rx="3" className={onPath(0, j) ? 'doc hot' : 'doc'} />
                <path d={`M${xOf(0, j) - 6} ${docY + 9}h12M${xOf(0, j) - 6} ${docY + 15}h9`} className="doc-lines" />
                <motion.path d={`M${xOf(0, j) + 4} ${docY + 24}l4 4 8-9`} className="tick" initial={false}
                  animate={{ pathLength: 1 }} transition={{ duration: motionTokens.duration.normal, delay: stage === 0 ? 0.3 + j * motionTokens.stagger : 0 }} />
                {n === 8 && j === PROVEN && stage >= 4 && (
                  <motion.g initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={springs.bouncy}>
                    <rect x={xOf(0, j) + 14} y={docY + 2} width="34" height="20" rx="4" className="ers" />
                    <text x={xOf(0, j) + 31} y={docY + 16} textAnchor="middle" className="ers-t">.ers</text>
                  </motion.g>
                )}
              </motion.g>
            ))}
            {/* hash nodes */}
            {Array.from({ length: L }, (_, l) =>
              Array.from({ length: n >> l }, (_, j) => {
                const root = l === L - 1, w = boxW(l)
                return (
                  <motion.g key={`n-${l}-${j}`} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} initial={false}
                    animate={{ opacity: visible(l) ? 1 : 0, scale: visible(l) ? 1 : 0.5 }}
                    transition={{ ...springs.gentle, delay: (l === 0 ? stage === 1 : stage === 2) ? (l * 0.35 + j * motionTokens.stagger) : 0 }}>
                    <rect x={xOf(l, j) - w / 2} y={yOf(l) - 14} width={w} height="28" rx="6"
                      className={`node${root ? ' root' : ''}${onPath(l, j) ? ' hot' : ''}${sibling(l, j) ? ' sib' : ''}`} />
                    <text x={xOf(l, j)} y={yOf(l) + 5} textAnchor="middle" className="hash">{label(l, j)}</text>
                  </motion.g>
                )
              }),
            )}
            {/* the two signatures and the timestamp on the root */}
            {[['ML', -1], ['SLH', 1]].map(([t, side], i) => (
              <motion.g key={t} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} initial={false}
                animate={{ opacity: stage >= 3 ? 1 : 0, scale: stage >= 3 ? 1 : 2.2, rotate: stage >= 3 ? 0 : -25 }}
                transition={{ ...springs.bouncy, delay: stage === 3 ? 0.2 + i * 0.35 : 0 }}>
                <circle cx={xOf(L - 1, 0) + (side as number) * 92} cy={rootY} r="19" className="wax" />
                <text x={xOf(L - 1, 0) + (side as number) * 92} y={rootY + 4} textAnchor="middle" className="wax-t">{t}</text>
              </motion.g>
            ))}
            <motion.g initial={false} animate={{ opacity: stage >= 3 ? 1 : 0, y: stage >= 3 ? 0 : 10 }}
              transition={{ ...springs.gentle, delay: stage === 3 ? 0.9 : 0 }}>
              <text x={xOf(L - 1, 0)} y={rootY - 26} textAnchor="middle" className="stamp-t">Timestamped 2026</text>
            </motion.g>
            <motion.g initial={false} animate={{ opacity: stage >= 5 ? 1 : 0, scale: stage >= 5 ? 1 : 0.6 }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }} transition={springs.bouncy}>
              <rect x={xOf(L - 1, 0) - 40} y={rootY + 22} width="80" height="24" rx="12" className="valid" />
              <text x={xOf(L - 1, 0)} y={rootY + 38} textAnchor="middle" className="valid-t">Valid</text>
            </motion.g>
          </svg>
        </div>
        <div className="tree-foot">
          <Button onClick={play}>{playing ? 'Playing…' : 'Replay'}</Button>
          <span className="small">Real SHA-384 fingerprints, paired the RFC 4998 way (shortened to fit). Highlighted: one document's proof path.</span>
        </div>
      </div>
    </div>
  )
}
