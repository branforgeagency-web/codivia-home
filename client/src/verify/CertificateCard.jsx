import { FaCheckCircle } from 'react-icons/fa'
import CodiviaLogo from '../components/ui/CodiviaLogo.jsx'
import { formatDate } from './formatDate.js'
import { CODE_SET_LABELS } from './verifyModes.js'

function Detail({ label, children, className = '' }) {
  return (
    <div className={className}>
      <dt className="text-[13px] text-charcoal/60">{label}</dt>
      <dd className="mt-1 font-semibold text-charcoal">{children}</dd>
    </div>
  )
}

export default function CertificateCard({ certificate }) {
  const { certificateNo, studentName, deptName, elements, worked, avg, issuedAt } = certificate
  const codeSets = elements.map((element) => CODE_SET_LABELS[element] || element).join(', ')

  return (
    <article className="break-inside-avoid overflow-hidden rounded-2xl border border-charcoal/15 bg-white">
      <div className="h-1.5 bg-accent [print-color-adjust:exact]" />
      <div className="p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <CodiviaLogo variant="compact" theme="light" height={30} showTagline={false} />
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-sm font-semibold text-emerald-800">
            <FaCheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Issued by Codivia
          </span>
        </div>

        <p className="mt-10 text-sm text-charcoal/65">Certificate of Coding Proficiency, awarded to</p>
        <h3 className="mt-2 break-words text-3xl font-semibold leading-tight tracking-tight text-charcoal sm:text-[2.6rem]">
          {studentName}
        </h3>
        <p className="mt-4 max-w-2xl leading-relaxed text-charcoal/75">
          Completed <strong className="font-semibold text-charcoal">{worked} {deptName} charts</strong> on the Codivia
          coding platform with an average accuracy of <strong className="font-semibold text-charcoal">{avg}%</strong>.
        </p>

        <dl className="mt-9 grid gap-x-8 gap-y-6 border-t border-charcoal/10 pt-7 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.4fr]">
          <Detail label="Certificate number">
            <span className="whitespace-nowrap font-mono text-[15px]">{certificateNo}</span>
          </Detail>
          <Detail label="Department">{deptName}</Detail>
          <Detail label="Issued on">{formatDate(issuedAt)}</Detail>
          {codeSets && <Detail label="Code sets">{codeSets}</Detail>}
        </dl>
      </div>
    </article>
  )
}
