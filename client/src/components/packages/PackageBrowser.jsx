import PackageGrid from './PackageGrid.jsx'

// Packs are sold by number of charts, for every department, so there is nothing to filter.
export default function PackageBrowser({ onBuy, className = '' }) {
  return <PackageGrid className={className} onBuy={onBuy} />
}
