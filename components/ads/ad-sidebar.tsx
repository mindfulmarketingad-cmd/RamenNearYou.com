import AdUnit from './ad-unit'

// Desktop-only sidebar (exactly 300px at ≥1024px, hidden below — see
// globals.css .ad-sidebar). Holds one responsive AdSense unit. Auto ads may
// still place additional units elsewhere on the page.
export default function AdSidebar({ className = '' }: { className?: string }) {
  return (
    <aside id="sidebar" className={`ad-sidebar ${className}`} aria-label="Advertisements">
      <AdUnit />
    </aside>
  )
}
