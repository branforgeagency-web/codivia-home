import PackageBrowser from '../../components/packages/PackageBrowser.jsx'
import { MaskLines, Reveal, SceneSlot, SectionLabel } from '../ui.jsx'

// Live packages from the API; buying opens the purchase dialog (price, coupon) and Razorpay checkout.
export default function Pricing({ onBuy }) {
  return (
    <section id="pricing" className="relative py-24 sm:py-36">
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-10">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-center">
          <div>
            <SectionLabel index="07">Chart packs</SectionLabel>
            <h2 className="mt-8 text-[clamp(2.4rem,5vw,4.5rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-bone">
              <MaskLines lines={['Pick a pack.', <>Unlock <span className="font-serif-display text-accent">instantly.</span></>]} />
            </h2>
            <Reveal className="mt-6 max-w-sm text-bone/60">
              Choose how many charts you want and pay securely. Then pick your charts in Codivia, from any department,
              system, disease and difficulty.
            </Reveal>
          </div>
          {/* the 3D tablet sits here */}
          <SceneSlot name="pricing" className="w-full max-w-[18rem] sm:max-w-xs lg:mr-8 lg:w-[20rem] lg:max-w-none" />
        </div>

        <Reveal className="mt-14">
          <PackageBrowser onBuy={onBuy} />
        </Reveal>
      </div>
    </section>
  )
}
