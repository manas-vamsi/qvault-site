// The site's pages and short links: shared by the router and the build.

export interface Page {
  slug: string
  title: string
  description: string // for search results and link previews
  nav?: string
}

export const PAGES: Page[] = [
  { slug: '', title: 'Home', description: 'Q-Vault seals and locks your records with quantum-safe cryptography, so they stay provable and private for decades. Your files never leave your servers.' },
  { slug: 'try-it', title: 'Try it', nav: 'Try it', description: 'Try to forge a sale deed sealed in 2026 and watch the quantum-safe seal catch it. Real SHA-384 fingerprints, computed in your browser.' },
  { slug: 'how-it-works', title: 'How it works', nav: 'How it works', description: 'How Q-Vault seals a batch of signed documents: fingerprints, one hash tree, two quantum-safe signatures, a timestamp and a proof file for each document.' },
  { slug: 'security', title: 'Security', nav: 'Security', description: "The open standards Q-Vault is built on, how we test it against NIST's own cases and independent software, and the limits we are honest about." },
  { slug: 'pilot', title: 'Request a pilot', description: 'Request a Q-Vault pilot: seal a folder of your signed documents on your own machine and check the proofs with the free verifier.' },
  { slug: 'privacy', title: 'Privacy notice', description: 'What Q-Vault collects when you request a pilot, why, and how to have it corrected or deleted.' },
]

/** Short links: shareable, easy to say on a call. */
export const SHORT: Record<string, string> = {
  try: 'try-it', demo: 'try-it', forge: 'try-it',
  how: 'how-it-works', seal: 'how-it-works',
  sec: 'security', trust: 'security',
  p: 'pilot', join: 'pilot', contact: 'pilot',
}
