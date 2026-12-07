import { useState } from 'react'
import SectionHeading from '../ui/SectionHeading.jsx'
import PackageBrowser from '../packages/PackageBrowser.jsx'

export default function PricingGate({ onPay, isPaying = false }) {
  const [processingPackageId, setProcessingPackageId] = useState(null)

  const handleBuy = async (pkg) => {
    if (isPaying || processingPackageId) return
    setProcessingPackageId(pkg.id)
    try {
      await onPay?.(pkg)
    } finally {
      setProcessingPackageId(null)
    }
  }

  return (
    <section id="pricing" className="relative bg-gradient-to-b from-[#FAF6F2] via-white to-[#FAF6F2] py-16 sm:py-24 lg:py-32 border-t border-charcoal/10 overflow-hidden">
      <div className="pointer-events-none absolute -top-40 right-[-10%] h-[550px] w-[550px] rounded-full bg-accent/10 blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-40 left-[-10%] h-[550px] w-[550px] rounded-full bg-amber-400/10 blur-[140px]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        <SectionHeading
          dark={false}
          eyebrow="Transparent Practice Packages"
          title="Choose your chart volume. Unlock the Coding Studio."
          description="Practice on authentic de-identified hospital encounters. Every tier grants instant access to the Codivia EHR workspace and real-time sub-second scoring engine."
        />

        <PackageBrowser
          className="mt-12 sm:mt-16"
          onBuy={handleBuy}
          processingPackageId={processingPackageId}
          disabled={isPaying}
        />
      </div>
    </section>
  )
}
