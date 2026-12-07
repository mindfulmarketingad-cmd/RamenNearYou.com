import AdUnit, { AD_SLOTS } from './ad-unit'

// Desktop-only sidebar (exactly 300px at ≥1024px, hidden below — see
// globals.css .ad-sidebar). Holds the Vertical AdSense unit, sticky
// within the column on desktop. Auto ads may still place additional
// units elsewhere. Do not add a custom sticky/anchor unit on mobile;
// Auto ads handles those.
export default function AdSidebar({ className = '' }: { className?: string }) {
  return (
    <aside id="sidebar" className={`ad-sidebar ${className}`} aria-label="Advertisements">
      <AdUnit placement="sidebar" slot={AD_SLOTS.vertical} />
    </aside>
  )
}
