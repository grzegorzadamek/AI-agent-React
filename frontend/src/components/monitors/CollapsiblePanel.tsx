import type { ReactNode } from 'react'

type CollapsiblePanelProps = {
  id: string
  title: string
  description?: string
  isOpen: boolean
  onToggle: () => void
  children: ReactNode
}

export function CollapsiblePanel({
  id,
  title,
  description,
  isOpen,
  onToggle,
  children,
}: CollapsiblePanelProps) {
  return (
    <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <span>
          <span role="heading" aria-level={3} className="block text-lg font-semibold text-zinc-100">
            {title}
          </span>
          {description && <span className="mt-1 block text-sm text-zinc-400">{description}</span>}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className={`h-5 w-5 shrink-0 text-zinc-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        >
          <path
            d="m5 7.5 5 5 5-5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      </button>
      <fieldset id={id} hidden={!isOpen} disabled={!isOpen} className="mt-4 space-y-4 border-0 p-0">
        <legend className="sr-only">{title}</legend>
        {children}
      </fieldset>
    </section>
  )
}
