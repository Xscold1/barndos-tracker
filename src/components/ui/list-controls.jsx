import { useId, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const control = 'h-10 min-w-0 w-full rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring'

export function FilterSelect({ id, label, value, onChange, children, ...props }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium">{label}</label>
      <select {...props} id={id} className={control} value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </div>
  )
}

export function ListFilters({ id, label, search, activeFilters, onChange, onClear, toolbar, children }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  return (
    <div className="mt-5 space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <label htmlFor={id} className="relative min-w-0 flex-1 basis-48">
          <span className="sr-only">{label}</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
          <input
            id={id} type="search" maxLength={120} value={search} aria-keyshortcuts={id === 'project-search' ? 'Control+k Meta+k' : undefined}
            placeholder="Client or project #" className={cn(control, 'pl-9')}
            onChange={(event) => onChange('q', event.target.value)}
          />
        </label>
        {toolbar}
        <Button
          className={cn('h-10 bg-card px-3 sm:px-4', open && 'border-primary bg-primary/5 text-primary')}
          variant="outline" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          Filters{activeFilters.length > 0 && ` (${activeFilters.length})`}
        </Button>
      </div>
      {(search || activeFilters.length > 0) && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Active filters">
          {activeFilters.map(([key, name]) => (
            <button
              key={key} type="button" aria-label={`Remove filter: ${name}`} onClick={() => onChange(key, '')}
              className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-md bg-primary/10 px-2.5 text-left text-xs font-medium text-primary hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="wrap-anywhere">{name}</span>
              <X aria-hidden="true" className="size-3.5 shrink-0" />
            </button>
          ))}
          <Button variant="ghost" className="h-8 px-2 text-xs" onClick={onClear}>Clear filters</Button>
        </div>
      )}
      <div hidden={!open} id={panelId} className="rounded-xl border bg-card p-4">
        {children}
      </div>
    </div>
  )
}

export function ListRange({ pagination, name, sizeId, size, onChange }) {
  return (
    <div className="my-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
      <p role="status" className="tabular-nums">
        {pagination?.total === 1 && `1 ${name.slice(0, -1)}`}
        {pagination?.total === 0 && `0 ${name}`}
        {pagination?.total > 1 && `${(pagination.page - 1) * size + 1}–${Math.min(pagination.page * size, pagination.total)} of ${pagination.total} ${name}`}
      </p>
      <div className="flex items-center gap-2">
        <label htmlFor={sizeId}>Per page</label>
        <select
          id={sizeId} value={size} onChange={(event) => onChange('size', event.target.value)}
          className="h-8 rounded-md border border-input bg-card px-2 font-medium text-foreground"
        >
          {[10, 20, 50].map((value) => <option key={value}>{value}</option>)}
        </select>
      </div>
    </div>
  )
}

export function ListPagination({ label, pagination, onChange }) {
  const { page, page_count: pageCount } = pagination
  if (pageCount <= 1) return null
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-between gap-2 text-sm">
      <Button variant="outline" className="bg-card px-3" disabled={page <= 1} aria-label="Previous page" onClick={() => onChange('page', page - 1)}>
        <ChevronLeft className="size-4" aria-hidden="true" /><span className="hidden sm:inline">Previous</span>
      </Button>
      <span className="text-muted-foreground tabular-nums">Page {page} of {pageCount}</span>
      <Button variant="outline" className="bg-card px-3" disabled={page >= pageCount} aria-label="Next page" onClick={() => onChange('page', page + 1)}>
        <span className="hidden sm:inline">Next</span><ChevronRight className="size-4" aria-hidden="true" />
      </Button>
    </nav>
  )
}
