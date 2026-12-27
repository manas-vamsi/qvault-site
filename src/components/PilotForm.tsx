import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState, type FormEvent } from 'react'
import { CONTACT_EMAIL, DOC_COUNTS, EMPTY, mailto, pilotMail, sendRequest, validate, type Errors, type PilotRequest } from '../form'
import { motionTokens, springs } from '../motion'
import { Button, Link } from './Bits'

const ENDPOINT = import.meta.env.VITE_FORM_ENDPOINT as string | undefined

type Status = 'idle' | 'sending' | 'sent' | 'busy' | 'failed' | 'mail-opened'

const FIELDS: { key: 'name' | 'email' | 'company'; label: string; type: string; auto: string }[] = [
  { key: 'name', label: 'Your name', type: 'text', auto: 'name' },
  { key: 'email', label: 'Work email', type: 'email', auto: 'email' },
  { key: 'company', label: 'Company', type: 'text', auto: 'organization' },
]

export function PilotForm() {
  const [r, setR] = useState<PilotRequest>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<Status>('idle')
  const key = useRef(crypto.randomUUID()) // one key per request, kept across retries
  const form = useRef<HTMLFormElement>(null)
  const set = (k: keyof PilotRequest, v: string) => {
    setR({ ...r, [k]: v })
    if (errors[k]) setErrors({ ...errors, [k]: undefined })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (status === 'sending') return // a second click while sending does nothing
    const found = validate(r)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      form.current?.querySelector<HTMLElement>(`#f-${first}`)?.focus()
      return
    }
    if (!ENDPOINT) {
      // No form service: the request opens in the visitor's own mail app, ready to send.
      if (r.website === '') location.href = pilotMail(r)
      return setStatus('mail-opened')
    }
    setStatus('sending')
    const res = await sendRequest(r, key.current, { endpoint: ENDPOINT })
    if (res.ok) {
      setStatus('sent')
      key.current = crypto.randomUUID()
    } else setStatus(res.reason === 'busy' ? 'busy' : 'failed')
  }

  const err = (k: keyof PilotRequest) => errors[k] && (
    <motion.p id={`e-${k}`} className="err" role="alert" initial={{ opacity: 0, y: -motionTokens.distance.xs }} animate={{ opacity: 1, y: 0 }} transition={springs.snappy}>{errors[k]}</motion.p>
  )

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === 'sent' ? (
        <motion.div key="done" className="sent" role="status" initial={{ opacity: 0, scale: motionTokens.scale.subtle }} animate={{ opacity: 1, scale: 1 }} transition={springs.gentle}>
          <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
            <motion.circle cx="28" cy="28" r="25" fill="var(--teal)" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={springs.bouncy} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            <motion.path d="M17 29l7 7 15-16" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: motionTokens.duration.normal, delay: 0.2 }} />
          </svg>
          <h2>Thank you. We'll write within two working days.</h2>
          <Button onClick={() => { setR(EMPTY); setStatus('idle') }}>Send another request</Button>
        </motion.div>
      ) : (
        <motion.form key="form" ref={form} className="pilot-form" noValidate onSubmit={submit} exit={{ opacity: 0, transition: { duration: motionTokens.duration.fast } }}>
          {FIELDS.map((f) => (
            <div className="field" key={f.key}>
              <label htmlFor={`f-${f.key}`}>{f.label} <span aria-hidden="true">*</span></label>
              <input id={`f-${f.key}`} type={f.type} autoComplete={f.auto} required value={r[f.key]} maxLength={200}
                aria-invalid={!!errors[f.key]} aria-describedby={errors[f.key] ? `e-${f.key}` : undefined}
                onChange={(e) => set(f.key, e.target.value)} />
              {err(f.key)}
            </div>
          ))}
          <fieldset className="field">
            <legend>How many signed documents do you keep? <span aria-hidden="true">*</span></legend>
            <div className="chips">
              {DOC_COUNTS.map((d, i) => (
                <label key={d} className={r.documents === d ? 'chip on' : 'chip'}>
                  <input type="radio" name="documents" id={i === 0 ? 'f-documents' : undefined} value={d} checked={r.documents === d} onChange={() => set('documents', d)} />
                  {d}
                </label>
              ))}
            </div>
            {err('documents')}
          </fieldset>
          <div className="field">
            <label htmlFor="f-message">What should we know? (optional)</label>
            <textarea id="f-message" rows={4} maxLength={2000} value={r.message} onChange={(e) => set('message', e.target.value)} />
            {err('message')}
          </div>
          <div className="hp" aria-hidden="true">
            <label htmlFor="f-website">Leave this empty</label>
            <input id="f-website" tabIndex={-1} autoComplete="off" value={r.website} onChange={(e) => set('website', e.target.value)} />
          </div>
          <p className="small">{!ENDPOINT && 'This form sends nothing by itself: it opens your own email app with the request written out. '}We use these details only to reply about your pilot. See our <Link to="privacy">privacy notice</Link>.</p>
          <div className="form-end">
            <Button type="submit" primary disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : ENDPOINT ? 'Request a pilot' : 'Open in my email app'}</Button>
            <p className="small" role="status" aria-live="polite">
              {status === 'busy' && 'Lots of requests right now. Please try again in a minute; nothing was lost.'}
              {status === 'failed' && "That didn't go through. Please check your connection and try again; nothing was sent twice."}
              {status === 'mail-opened' && <>Your email app should have opened with the request ready: press send there. Nothing opened? Write to <a href={mailto('Q-Vault pilot request')}>{CONTACT_EMAIL}</a>.</>}
            </p>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  )
}
