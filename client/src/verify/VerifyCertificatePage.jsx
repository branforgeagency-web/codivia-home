import { useEffect, useRef, useState } from 'react'
import { FaArrowLeft, FaCheckCircle, FaDownload } from 'react-icons/fa'
import CodiviaLogo from '../components/ui/CodiviaLogo.jsx'
import { CertificateSheet } from './CertificateSheet.jsx'
import { formatDateTime } from './formatDate.js'
import { printCertificates } from './printCertificates.js'
import VerifyForm from './VerifyForm.jsx'
import { CODE_SET_LABELS } from './verifyModes.js'

const NOT_FOUND = 404
const SUPPORT_EMAIL = 'hello@codivia.in'

function Problem({ error }) {
  const isNoMatch = error.status === NOT_FOUND
  return (
    <div className="mt-6 rounded-xl border border-amber-700/30 bg-amber-50 p-5 text-sm leading-relaxed text-charcoal/80">
      <p className="font-semibold text-charcoal">{isNoMatch ? 'No matching certificate' : 'We could not run this check'}</p>
      <p className="mt-1">
        {isNoMatch
          ? 'Check the spelling against the certificate and use the full name. A student who has not earned a certificate yet will not appear here.'
          : error.message}
      </p>
    </div>
  )
}

function Results({ result, onReset }) {
  const headingRef = useRef(null)
  const sheetsRef = useRef(null)
  const { certificates, verifiedAt } = result
  const checkedOn = formatDateTime(verifiedAt)

  const download = () =>
    printCertificates(
      [...sheetsRef.current.querySelectorAll('.cvcert-wrap')],
      certificates.length === 1 ? `Codivia certificate ${certificates[0].certificateNo}` : 'Codivia certificates'
    )

  // Move to the answer, for keyboard and screen reader users too.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [result])

  return (
    <section className="mx-auto max-w-[1104px] px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="flex items-center gap-3 text-3xl font-semibold tracking-tight text-charcoal outline-none focus-visible:outline-none sm:text-4xl">
            <FaCheckCircle className="h-7 w-7 shrink-0 text-emerald-700" aria-hidden="true" />
            {certificates.length === 1 ? 'Certificate verified' : `${certificates.length} certificates verified`}
          </h1>
          <p className="mt-2 text-charcoal/65">Checked against Codivia records on {checkedOn}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onReset}
            className="cursor-pointer rounded-xl border border-charcoal/25 px-5 py-3 text-sm font-semibold text-charcoal transition-colors hover:border-charcoal"
          >
            Check another
          </button>
          <button
            type="button"
            onClick={download}
            className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl bg-charcoal px-5 py-3 text-sm font-semibold text-bone transition-colors hover:bg-accent hover:text-charcoal"
          >
            <FaDownload className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </button>
        </div>
      </div>

      <div ref={sheetsRef} className="mt-9 space-y-10">
        {certificates.map((certificate) => (
          <CertificateSheet
            key={certificate.certificateNo}
            certificate={certificate}
            codeSets={certificate.elements.map((element) => CODE_SET_LABELS[element] || element)}
            logo="/codivia-logo.png"
            note={`Checked against Codivia records on ${checkedOn}.`}
          />
        ))}
      </div>
    </section>
  )
}

// route: /verify-certificate — public, for employers. Shows nothing until the details match.
export default function VerifyCertificatePage() {
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [isPending, setIsPending] = useState(false)
  const latestCheck = useRef(0)

  useEffect(() => {
    document.title = 'Verify a certificate | CODIVIA'
  }, [])

  // Editing the form drops the old message and ignores an answer still on its way.
  const clear = () => {
    latestCheck.current += 1
    setIsPending(false)
    setError(null)
    setResult(null)
  }

  const verify = async (mode, details) => {
    clear()
    const check = latestCheck.current
    setIsPending(true)
    try {
      const found = await mode.submit(details)
      if (check === latestCheck.current) setResult(found)
    } catch (failure) {
      if (check === latestCheck.current) setError(failure)
    } finally {
      if (check === latestCheck.current) setIsPending(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-bone text-charcoal">
      <header className="bg-charcoal">
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <a href="/" aria-label="Codivia home">
            <CodiviaLogo variant="compact" theme="dark" height={30} showTagline={false} />
          </a>
          <a href="/" className="inline-flex items-center gap-2 text-sm font-medium text-bone/80 transition-colors hover:text-bone">
            <FaArrowLeft className="h-3 w-3" aria-hidden="true" />
            Back to website
          </a>
        </div>
      </header>

      <main className="flex-1">
        {result ? (
          <Results result={result} onReset={clear} />
        ) : (
          <section className="mx-auto grid max-w-6xl items-start gap-10 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1.05fr] lg:grid-rows-[auto_1fr] lg:gap-x-20">
            <div className="lg:pt-6">
              <h1 className="text-balance text-[clamp(2.4rem,5vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
                Verify a Codivia certificate
              </h1>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-charcoal/75">
                Hiring a Codivia student? Confirm their medical coding or medical billing certificate here. It is free
                and you don’t need an account.
              </p>
            </div>

            <div className="rounded-2xl border border-charcoal/10 bg-white lg:col-start-2 lg:row-span-2 lg:row-start-1 p-6 shadow-[0_24px_60px_-30px_rgba(20,18,16,0.35)] sm:p-9">
              <VerifyForm isPending={isPending} onSubmit={verify} onEdit={clear} />
              <div role="status">{error && <Problem error={error} />}</div>
            </div>

            <div className="max-w-md border-t border-charcoal/15 pt-7 text-[15px] leading-relaxed text-charcoal/75">
              <h2 className="font-semibold text-charcoal">What you will see</h2>
              <p className="mt-2">
                For medical coders: the department, charts completed and code sets. For medical billers: the claims
                completed. Both show the average accuracy and issue date. Contact details are never shown.
              </p>
              <h2 className="mt-6 font-semibold text-charcoal">Why we ask for two details</h2>
              <p className="mt-2">
                A student ID only works together with the student’s full name, so records can’t be browsed by guessing.
              </p>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-charcoal/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-7 text-sm text-charcoal/65 sm:flex-row sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} CODIVIA. A product of ThoughtFlows.</p>
          <p>
            Something doesn’t look right?{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-charcoal underline underline-offset-4 hover:text-accent-dim">
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>
      </footer>
    </div>
  )
}
