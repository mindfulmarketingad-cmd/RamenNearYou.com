'use client'

import type { ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { PLUS_FILTERS, type PlusFilterId } from '@/lib/plus-filters'
import { usePlus } from '@/components/plus/plus-provider'

export default function PlusFilterBar({
  selected,
  onChange,
  extra,
  ids,
}: {
  selected: PlusFilterId[]
  onChange: (next: PlusFilterId[]) => void
  extra?: ReactNode
  ids?: PlusFilterId[]
}) {
  const { plus, requirePlus } = usePlus()

  function toggle(id: PlusFilterId) {
    if (!requirePlus()) return
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])
  }

  return (
    <div className="flex flex-wrap gap-2">
      {extra}
      {PLUS_FILTERS.filter((item) => !ids || ids.includes(item.id)).map((item) => {
        const on = selected.includes(item.id)
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(item.id)}
            className={`h-9 px-3 rounded-full text-sm border shrink-0 inline-flex items-center gap-1.5 ${
              on ? 'bg-ink text-white border-ink' : 'bg-white text-ink border-line/15'
            }`}
          >
            {!plus && <Lock className="w-3 h-3" aria-hidden="true" />}
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
