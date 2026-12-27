import { AnimatePresence, LayoutGroup, MotionConfig, motion, useMotionValue, useSpring } from 'motion/react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { motionTokens, springs } from './motion'
import { titleOf } from './head'
import { PAGES, useRoute } from './router'
import { Breadcrumbs, CountUp, Link, Logo, NavContext, ScrollProgress } from './components/Bits'
import { Dial } from './components/Dial'
import { Forge } from './components/Forge'
import { CONTACT_EMAIL, LINKEDIN_URL, mailto } from './form'
import { PilotForm } from './components/PilotForm'
import { Scene } from './components/Scene'
import { Tree } from './components/Tree'

const REPO = 'https://github.com/manas-vamsi/Q-vault'

export default function App() {
  const [route, go] = useRoute()
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  const page = PAGES.find((p) => p.slug === route.slug)

  useEffect(() => {
    document.title = route.known && page ? titleOf(page) : 'Page not found · Q-Vault'
    if (first.current) first.current = false
    else main.current?.focus({ preventScroll: true }) // screen readers land on the new page
  }, [route.slug, route.known, page])

  return (
    <MotionConfig reducedMotion="user">
      <NavContext.Provider value={go}>
        <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
        <ScrollProgress />
        <Nav slug={route.slug} />
        <main id="main" ref={main} tabIndex={-1}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={route.known ? route.slug : '404'}
              initial={{ opacity: 0, y: motionTokens.distance.md }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -motionTokens.distance.sm, transition: { duration: motionTokens.duration.fast } }}
              transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}>
              {route.known && route.slug !== '' && <div className="band crumbs-band"><div className="wrap"><Breadcrumbs slug={route.slug} /></div></div>}
              {!route.known ? <NotFound /> : route.slug === '' ? <Home /> : route.slug === 'try-it' ? <TryIt />
                : route.slug === 'how-it-works' ? <HowItWorks /> : route.slug === 'security' ? <Security /> : route.slug === 'privacy' ? <Privacy /> : <Pilot />}
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer />
      </NavContext.Provider>
    </MotionConfig>
  )
}

function Nav({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [slug])
  const items = PAGES.filter((p) => p.nav)
  return (
    <header className="nav">
      <Link to="" className="logo"><Logo /><span>Q-Vault</span></Link>
      <button type="button" className="menu-btn" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        <span className="sr">Menu</span>
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <motion.path stroke="currentColor" strokeWidth="2" strokeLinecap="round" initial={false} animate={{ d: open ? 'M5 5L17 17' : 'M3 7H19' }} transition={springs.snappy} />
          <motion.path stroke="currentColor" strokeWidth="2" strokeLinecap="round" initial={false} animate={{ d: open ? 'M5 17L17 5' : 'M3 15H19' }} transition={springs.snappy} />
        </svg>
      </button>
      <nav id="menu" aria-label="Main" className={open ? 'open' : undefined}>
        <LayoutGroup>
          <ul>
            {items.map((p) => (
              <li key={p.slug}>
                <Link to={p.slug} className={slug === p.slug ? 'active' : undefined}>
                  {slug === p.slug && <motion.span layoutId="nav-pill" className="pill" transition={springs.snappy} />}
                  <span className="lbl" aria-current={slug === p.slug ? 'page' : undefined}>{p.nav}</span>
                </Link>
              </li>
            ))}
          </ul>
        </LayoutGroup>
        <Link to="pilot" button primary>Request a pilot</Link>
      </nav>
    </header>
  )
}

function Hero() {
  const px = useSpring(useMotionValue(0), springs.gentle), py = useSpring(useMotionValue(0), springs.gentle)
  const move = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    px.set(((e.clientX - r.left) / r.width) * 2 - 1)
    py.set(((e.clientY - r.top) / r.height) * 2 - 1)
  }
  const words = 'Proof that outlives the quantum computer.'.split(' ')
  return (
    <section className="hero" onPointerMove={move} onPointerLeave={() => { px.set(0); py.set(0) }}>
      <Scene px={px} py={py} />
      <div className="hero-text">
        <h1 aria-label={words.join(' ')}>
          {words.map((w, i) => (
            <motion.span key={i} aria-hidden="true" className="word" initial={{ opacity: 0, y: motionTokens.distance.lg }} animate={{ opacity: 1, y: 0 }}
              transition={{ ...springs.gentle, delay: 0.1 + i * motionTokens.stagger }}>{w} </motion.span>
          ))}
        </h1>
        <motion.div initial={{ opacity: 0, y: motionTokens.distance.md }} animate={{ opacity: 1, y: 0 }} transition={{ ...springs.gentle, delay: 0.6 }}>
          <p className="lead">Q-Vault seals your records with quantum-safe signatures and a trusted timestamp, and locks the private ones so only the right people can read them. Decades from now, when today's signatures can be forged, you can still show which record is real. Your files never leave your servers.</p>
          <div className="cta"><Link to="try-it" button primary>Try to forge a deed</Link><Link to="how-it-works" button>See how it works</Link></div>
        </motion.div>
      </div>
    </section>
  )
}

const TEASERS = [
  { to: 'try-it', title: 'Catch a forgery', text: 'Edit a sealed sale deed and watch the seal crack. Real SHA-384, in your browser.' },
  { to: 'how-it-works', title: 'Watch a batch get sealed', text: 'Fingerprints fold into one tree, sealed twice, timestamped, and handed out as proof files.' },
  { to: 'security', title: 'Check our homework', text: "Open standards, NIST's own test cases, an independent re-check of every proof, and our honest limits." },
]

function Home() {
  return (
    <>
      <Hero />
      <section className="band" aria-labelledby="t-h">
        <div className="wrap">
          <h2 id="t-h" className="sr">Explore</h2>
          <div className="teasers">
            {TEASERS.map((t) => (
              <motion.div key={t.to} whileHover={{ y: -motionTokens.distance.xs }} transition={springs.snappy}>
                <Link to={t.to} className="teaser"><h3>{t.title}</h3><p>{t.text}</p><span className="go" aria-hidden="true">→</span></Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      <Breach />
      <Numbers />
      <Who />
      <Cta />
    </>
  )
}

const BREACH = [
  ['Stolen files stay unreadable', "Every locked file has its own key, wrapped with quantum-safe encryption. A copied folder is useless without the keys, today and after quantum computers arrive."],
  ['Changes are provable', 'After an incident, the first question is "did they change anything?" Any sealed record that was edited fails its check, even if an insider did it.'],
  ['A record nobody can quietly erase', 'Who opened what, from which machine and when, is written to a log that is chained and sealed. Deleting or editing it shows.'],
]

function Breach() {
  return (
    <section className="band alt" aria-labelledby="breach-h">
      <div className="wrap">
        <div className="intro"><h2 id="breach-h">If you are breached, the damage stops here</h2>
          <p>No product can promise you will never be attacked: most attacks start with a stolen password, not broken encryption. Q-Vault limits what an attacker can do once inside.</p></div>
        <div className="who">{BREACH.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
      </div>
    </section>
  )
}

function TryIt() {
  return (
    <>
      <section className="band" aria-labelledby="forge-h">
        <div className="wrap">
          <div className="intro"><h1 id="forge-h">Go on, change the deed.</h1>
            <p>This sale deed was sealed in 2026. Pretend you are a forger in 2045 who holds the registrar's stolen RSA key. Change the buyer, the price or the plot, and watch what each check says.</p></div>
          <Forge />
        </div>
      </section>
      <section className="band alt" aria-labelledby="time-h">
        <div className="wrap">
          <div className="intro"><h2 id="time-h">Move the years. Watch which proof survives.</h2>
            <p>Nobody knows the year a large quantum computer arrives, so you decide. Land and PF records must stay provable for 30 to 100 years.</p></div>
          <Dial />
        </div>
      </section>
      <Cta />
    </>
  )
}

function HowItWorks() {
  return (
    <>
      <section className="band dark" aria-labelledby="how-h">
        <div className="wrap">
          <div className="intro"><h1 id="how-h">How a batch of documents gets sealed</h1>
            <p>Six steps, all on your own servers except the timestamp, which only ever sees a fingerprint. Press a step to see it, or replay the whole thing.</p></div>
          <Tree />
        </div>
      </section>
      <section className="band" aria-labelledby="mods-h">
        <div className="wrap">
          <h2 id="mods-h">Two jobs, one vault</h2>
          <div className="two">
            <Module title="Seal" icon="seal" text="Proof that a document existed on a date, that its signature was valid then, and that not one byte has changed since."
              points={['Batches of any size under one signature', "Seal chain with public anchors, so old seals can't be quietly rewritten", 'Timestamp renewal keeps proofs alive for decades', 'Signing keys can live in AWS KMS, Google Cloud KMS or your own HSM']} />
            <Module title="Lock" icon="lock" text={'Secrecy that survives "harvest now, decrypt later". Files recorded today stay unreadable after quantum computers arrive.'}
              points={['ML-KEM-1024 with P-384, AES-256-GCM per file', 'Share with up to about 600 people per file, revoke any time', 'Author signatures show who locked it', 'Signed receipts prove the other side opened it']} />
          </div>
          <div className="who spaced">
            <div><h3>Find what needs locking</h3><p>A scan on your own machine spots Aadhaar, PAN, bank and medical details and sensitive document types, and locks those files. Nothing is sent anywhere.</p></div>
            <div><h3>Know who opened what</h3><p>An activity log records every use: who, which machine, from where. It is chained and sealed, raises alerts on odd patterns, and feeds your monitoring tools.</p></div>
            <div><h3>Check without us</h3><p>Proofs are standard RFC 4998 files. Anyone can check one offline, in a browser, with the free open-source verifier.</p></div>
          </div>
        </div>
      </section>
      <Numbers />
      <Cta />
    </>
  )
}

function Module({ title, text, points, icon }: { title: string; text: string; points: string[]; icon: 'seal' | 'lock' }) {
  return (
    <motion.div className="mod" initial="rest" whileHover="hover" animate="rest">
      <h3 className="mh">
        <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
          {icon === 'seal' ? (
            <motion.g variants={{ rest: { y: 0, scale: 1 }, hover: { y: 3, scale: 0.92 } }} transition={springs.bouncy} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              <circle cx="20" cy="20" r="16" fill="var(--wax)" /><circle cx="20" cy="20" r="11" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" />
              <path d="M20 13v6M20 19l-5 7M20 19l5 7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            </motion.g>
          ) : (
            <>
              <motion.path d="M13 19v-5a7 7 0 0 1 14 0v5" fill="none" stroke="var(--teal)" strokeWidth="3"
                variants={{ rest: { y: -4 }, hover: { y: 0 } }} transition={springs.bouncy} />
              <rect x="9" y="18" width="22" height="17" rx="3" fill="var(--teal)" /><circle cx="20" cy="26" r="2.5" fill="var(--bg)" />
            </>
          )}
        </svg>
        {title}
      </h3>
      <p>{text}</p>
      <ul>{points.map((p) => <li key={p}>{p}</li>)}</ul>
    </motion.div>
  )
}

function Numbers() {
  return (
    <section className="band numbers" aria-labelledby="num-h">
      <div className="wrap">
        <h2 id="num-h">Fast enough for a whole archive</h2>
        <div className="figs">
          <div><CountUp to={1} suffix=" s" /><span>to seal 10,000 documents</span></div>
          <div><CountUp to={9} suffix=" s" /><span>to lock 10,000 files</span></div>
          <div><CountUp to={10} suffix=" ms" /><span>to check one proof</span></div>
          <div><CountUp to={24} suffix=" KB" /><span>per proof file</span></div>
        </div>
        <p className="small">Measured in December 2026 on a 4-CPU Linux test server with 20 KB files, and re-measured on every change to the code. Windows is slower; your servers will differ.</p>
      </div>
    </section>
  )
}

const WHO = [
  ['Banks and NBFCs', 'Loan agreements, KYC and guarantees kept for decades, and customer data that must stay private even if it is stolen.'],
  ['Large companies', 'Contracts, board records and employee files, protected against insider edits and provable in any later dispute or audit.'],
  ['HR and PF trusts', 'Offer letters, PF nominations, Form 16, settlements: disputes come years later.'],
  ['E-sign platforms', 'Add quantum-safe sealing to every document you already sign, under your own brand.'],
  ['Pharma', 'Batch and trial records that regulators may ask for decades on.'],
  ['Law, CA and CS firms', 'Client contracts and filings that may one day be needed as evidence.'],
]

function Who() {
  return (
    <section className="band" aria-labelledby="who-h">
      <div className="wrap">
        <h2 id="who-h">For any organisation whose records must outlive their signatures</h2>
        <div className="who">
          {WHO.map(([t, d], i) => (
            <motion.div key={t} initial={{ opacity: 1, y: 0 }} whileInView={{ y: [motionTokens.distance.sm, 0] }} viewport={{ once: true }}
              transition={{ ...springs.gentle, delay: i * motionTokens.stagger }}><h3>{t}</h3><p>{d}</p></motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

const STANDARDS = [['FIPS 203', 'ML-KEM'], ['FIPS 204', 'ML-DSA'], ['FIPS 205', 'SLH-DSA'], ['RFC 4998', 'evidence records'], ['RFC 3161', 'timestamps'], ['Sigstore Rekor', 'public log']]
const CHECKS = [
  ['Every change is tested', 'Hundreds of automated tests run on Linux and Windows on every change, including exhaustive attacks on locked files and seal chains.'],
  ["NIST's own test cases", 'The three post-quantum algorithms are checked against the official NIST test cases, including the ones built to fail.'],
  ['An independent second opinion', 'Proofs are re-checked with separate software (OpenSSL), not our own code. A changed file, a forged signature and the wrong key must all be rejected.'],
  ['Hostile input', 'Proofs, locked files and keys are mangled at random, millions of times. A crash, or a damaged proof that still passes, fails the build.'],
  ['Pulling the plug', "Sealing is killed mid-run at different moments. No wrong proof may pass, and the next run must work without clean-up."],
  ['Known vulnerabilities', "Go's vulnerability scanner checks our code and every library it uses, on each change and every Monday."],
  ['Code scanning', "GitHub CodeQL reads all our code for risky patterns; findings land in the repository's Security tab."],
  ['Dependencies', 'Dependabot proposes updates as soon as a fix is published.'],
]

function Security() {
  return (
    <>
      <section className="band" aria-labelledby="sec-h">
        <div className="wrap">
          <div className="intro"><h1 id="sec-h">Check our homework</h1>
            <p>Everything that protects your documents is an open standard, and anyone can check a proof without us. Here is what we use, how we test it, and what we can't promise yet.</p></div>
          <ul className="std" aria-label="Standards Q-Vault is built on">
            {STANDARDS.map(([a, b]) => <li key={a}><b>{a}</b> {b}</li>)}
            <li>No blockchain</li><li>Open-source verifier</li><li>Your files never leave your servers</li>
          </ul>
        </div>
      </section>
      <section className="band alt" aria-labelledby="checks-h">
        <div className="wrap">
          <h2 id="checks-h">How we find bugs before you do</h2>
          <div className="who">{CHECKS.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
          <p className="limits">Honest limits: a seal proves a document hasn't changed since it was sealed, not that it was true before. Q-Vault limits the damage of a breach; it doesn't replace passwords, patching or backups. We're early: the product hasn't had an external audit yet, and Indian courts haven't yet ruled on RFC 4998 evidence records.</p>
          <p className="small spaced">Found a security problem? Please report it privately on <a href={`${REPO}/security`}>GitHub's Security tab</a>, not in a public issue.</p>
        </div>
      </section>
      <Cta />
    </>
  )
}

function Pilot() {
  return (
    <section className="band" aria-labelledby="pilot-h">
      <div className="wrap pilot-grid">
        <div className="intro">
          <h1 id="pilot-h">Request a pilot</h1>
          <p>We're running a small number of pilots with Indian banks, companies and firms. Bring a folder of signed documents; leave with proofs your auditors can check without us.</p>
          <ol className="next">
            <li><b>A 30-minute call</b> about your documents and how long you must keep them.</li>
            <li><b>A sealed sample</b>: we seal a test folder on your own machine.</li>
            <li><b>Your verdict</b>: your team checks the proofs with the free verifier.</li>
          </ol>
          <p className="spaced">Prefer to write directly? <a href={mailto('Q-Vault enquiry')}>{CONTACT_EMAIL}</a>{LINKEDIN_URL && <> or <a href={LINKEDIN_URL} rel="noopener">LinkedIn</a></>}.</p>
        </div>
        <PilotForm />
      </div>
    </section>
  )
}

const UPDATED = '28 December 2026'

function Privacy() {
  return (
    <section className="band" aria-labelledby="priv-h">
      <div className="wrap prose">
        <h1 id="priv-h">Privacy notice</h1>
        <p className="small">Last updated {UPDATED}</p>
        <h2>While you browse</h2>
        <p>This site collects nothing about you. There are no cookies, no analytics and no tracking, and the fonts and code all come from this site, not from outside services. The demos run entirely in your browser; nothing you type into them is sent anywhere.</p>
        <p>The site is hosted on GitHub Pages. Like any web host, GitHub briefly records visitors' IP addresses to keep its service secure; see <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub's privacy statement</a>.</p>
        <h2>If you request a pilot</h2>
        <p>We collect what you type in the form: your name, work email, company, roughly how many documents you keep, and your message. We use it only to reply to you about a pilot. We don't sell it or share it for marketing.</p>
        <p>The form sends nothing by itself: it opens your own email app with the request written out, and you send it to us as an ordinary email. We delete requests within 12 months if no pilot follows, or sooner if you ask.</p>
        <h2>Your rights</h2>
        <p>Under India's Digital Personal Data Protection Act, 2023, you can ask us what we hold about you, correct it, delete it, or withdraw your consent. Write to <a href={mailto('Privacy request')}>{CONTACT_EMAIL}</a> with "Privacy request" in the subject. If you aren't satisfied with our answer, you can complain to the Data Protection Board of India.</p>
        <p>This site isn't meant for children under 18.</p>
        <h2>Changes</h2>
        <p>If this notice changes, the date at the top changes with it.</p>
      </div>
    </section>
  )
}

function Cta() {
  return (
    <section className="band cta-band" aria-labelledby="cta-h">
      <div className="wrap cta-grid">
        <div>
          <h2 id="cta-h">Seal your first archive this month.</h2>
          <p>Bring a folder of signed documents; leave with proofs anyone can check, without us.</p>
          <div className="cta"><Link to="pilot" button primary>Request a pilot</Link><a className="btn" href={REPO}>See the code on GitHub</a></div>
        </div>
        <motion.svg width="150" height="150" viewBox="0 0 150 150" aria-hidden="true" className="big-seal"
          initial={{ scale: 1.6, rotate: -30, opacity: 0 }} whileInView={{ scale: 1, rotate: 0, opacity: 1 }} viewport={{ once: true, amount: 0.6 }} transition={springs.bouncy}>
          <circle cx="75" cy="75" r="66" fill="#8f1f0f" /><circle cx="75" cy="75" r="66" fill="none" stroke="#ff9a82" strokeWidth="3" />
          <circle cx="75" cy="75" r="48" fill="none" stroke="#ffd0c4" strokeWidth="2" />
          <path d="M75 50v22M75 72l-17 24M75 72l17 24" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
          <circle cx="75" cy="50" r="7" fill="#fff" /><circle cx="58" cy="96" r="7" fill="#fff" /><circle cx="92" cy="96" r="7" fill="#fff" />
        </motion.svg>
      </div>
    </section>
  )
}

function NotFound() {
  return (
    <section className="band">
      <div className="wrap intro">
        <h1>This page isn't in the vault.</h1>
        <p>The address may be mistyped, or the page has moved.</p>
        <div className="cta"><Link to="" button primary>Go to the home page</Link><Link to="try-it" button>Try the demo</Link></div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="band foot">
      <div className="wrap">
        <div className="foot-brand"><Logo size={26} /><b>Q-Vault</b><span>Quantum-safe proof and secrecy for documents. Built in India.</span></div>
        <ul>
          {PAGES.filter((p) => p.slug).map((p) => <li key={p.slug}><Link to={p.slug}>{p.title}</Link></li>)}
          <li><a href={REPO}>GitHub</a></li>
          <li><a href={mailto('Q-Vault enquiry')}>Email us</a></li>
          {LINKEDIN_URL && <li><a href={LINKEDIN_URL} rel="noopener">LinkedIn</a></li>}
        </ul>
      </div>
    </footer>
  )
}
