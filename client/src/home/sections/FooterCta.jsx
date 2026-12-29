import { motion } from 'framer-motion'
import CodiviaLogo from '../../components/ui/CodiviaLogo.jsx'
import { scrollToTarget } from '../scroll.js'
import { Magnetic, MaskLines, SceneSlot } from '../ui.jsx'
import { NAV_LINKS } from './Nav.jsx'
import { VERIFY_CERTIFICATE_PATH } from '../../config/paths.js'

export default function FooterCta({ onStartFree }) {
  return (
    <footer id="contact" className="relative overflow-hidden pt-32 sm:pt-48">
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-bone/45">Ready when you are</p>
            <h2 className="mt-6 text-[clamp(3.2rem,9vw,9.5rem)] font-semibold leading-[0.86] tracking-[-0.055em] text-bone">
              <MaskLines lines={['Start', <>coding <span className="font-serif-display text-accent">today.</span></>]} />
            </h2>
          </div>
          {/* the 3D tablet sits here */}
          <SceneSlot name="contact" className="w-full max-w-xs sm:max-w-sm lg:w-[24rem]" />
        </div>

        <div className="mt-14 flex flex-col gap-10 sm:flex-row sm:items-center sm:justify-between">
          <Magnetic strength={0.4}>
            <button
              type="button"
              onClick={onStartFree}
              className="group relative flex h-40 w-40 items-center justify-center overflow-hidden rounded-full bg-accent text-charcoal sm:h-48 sm:w-48 cursor-pointer"
            >
              <span className="absolute inset-0 translate-y-full rounded-full bg-bone transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0" />
              <span className="relative text-center text-base font-semibold leading-tight">
                Create free
                <br />
                account →
              </span>
            </button>
          </Magnetic>
          <p className="max-w-sm text-bone/60">
            Free to sign up. Code your first charts, see how scoring works, then pick the chart pack that fits your
            goal.
          </p>
        </div>

        <div className="mt-28 grid gap-10 border-t border-bone/10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <CodiviaLogo variant="compact" theme="dark" height={30} showTagline />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-bone/50">
              A practice-first medical coding platform — real workflows, de-identified charts, direct enrolment.
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-bone/35">Explore</p>
            <ul className="mt-4 space-y-2.5 text-sm text-bone/70">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <button type="button" onClick={() => scrollToTarget(link.id)} className="transition hover:text-accent cursor-pointer">
                    {link.label}
                  </button>
                </li>
              ))}
              <li>
                <a href={VERIFY_CERTIFICATE_PATH} className="transition hover:text-accent">Verify a certificate</a>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-bone/35">Contact</p>
            <ul className="mt-4 space-y-2.5 text-sm text-bone/70">
              <li><a href="mailto:hello@codivia.in" className="transition hover:text-accent">hello@codivia.in</a></li>
              <li><a href="tel:+910000000000" className="transition hover:text-accent">+91-000-000-0000</a></li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-bone/35">HQ — Coimbatore</p>
            <address className="mt-4 space-y-1 text-sm not-italic leading-relaxed text-bone/70">
              <p>CODIVIA, ThoughtFlows</p>
              <p>Coimbatore, Tamil Nadu, India</p>
            </address>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-bone/10 py-8 text-xs text-bone/40 sm:flex-row">
          <p>© {new Date().getFullYear()} CODIVIA. A product of ThoughtFlows. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-bone/80">Privacy Policy</a>
            <a href="#" className="hover:text-bone/80">Terms of Service</a>
            <a href="#" className="hover:text-bone/80">Refund Policy</a>
          </div>
        </div>
      </div>

      {/* oversized wordmark */}
      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden text-center">
        <motion.p
          initial={{ y: '35%', opacity: 0 }}
          whileInView={{ y: '0%', opacity: 1 }}
          viewport={{ once: true, margin: '-5% 0px' }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          className="home-wordmark pb-[0.04em] text-[22vw] font-semibold leading-[0.8] tracking-[-0.06em]"
        >
          CODIVIA
        </motion.p>
      </div>
    </footer>
  )
}
