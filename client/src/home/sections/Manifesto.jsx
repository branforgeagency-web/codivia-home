import { SceneSlot, ScrubWords, SectionLabel } from '../ui.jsx'

const TEXT =
  'Codivia is where medical coders learn by doing. You open a real-format hospital chart, read the notes, code it in an EHR workspace, and get scored on every single check — then a human auditor reviews your work, the way it happens on the job.'

export default function Manifesto() {
  return (
    <section id="manifesto" className="relative py-32 sm:py-48">
      <div className="relative z-10 mx-auto grid max-w-[1440px] items-start gap-12 px-5 sm:px-10 lg:grid-cols-[1fr_22rem]">
        <div>
          <SectionLabel index="01">Why Codivia</SectionLabel>
          <ScrubWords
            text={TEXT}
            accentWords={['real-format', 'every', 'human']}
            className="mt-10 max-w-[22ch] text-[clamp(2rem,4.4vw,4.4rem)] font-medium leading-[1.05] tracking-[-0.035em] text-bone"
          />
        </div>
        {/* the 3D tablet sits here; it stays beside the text while it lights up */}
        <SceneSlot name="manifesto" className="mx-auto w-full max-w-[18rem] lg:sticky lg:top-[30vh] lg:mt-24 lg:max-w-none" />
      </div>
    </section>
  )
}
