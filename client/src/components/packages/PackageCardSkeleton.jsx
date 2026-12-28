const Bar = ({ className }) => <div className={`rounded-full bg-bone/10 ${className}`} />

export default function PackageCardSkeleton() {
  return (
    <div className="flex flex-col justify-between rounded-[28px] border border-bone/10 bg-[#121110]/85 p-6 sm:p-7 animate-pulse" aria-hidden="true">
      <div>
        <Bar className="h-5 w-2/3" />
        <Bar className="mt-4 h-9 w-1/2" />
        <Bar className="mt-4 h-3 w-full" />
        <Bar className="mt-2 h-3 w-4/5" />
        <div className="mt-5 h-16 rounded-2xl bg-bone/[0.04]" />
        <div className="mt-5 space-y-3">
          <Bar className="h-3 w-full" />
          <Bar className="h-3 w-5/6" />
          <Bar className="h-3 w-4/6" />
          <Bar className="h-3 w-5/6" />
        </div>
      </div>
      <Bar className="mt-8 h-11 w-full" />
    </div>
  )
}
