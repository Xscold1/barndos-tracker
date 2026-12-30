import { ChevronDown, DraftingCompass, Layers3, Calculator, PanelsTopLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

const icons = {
  bp: { icon: Layers3, color: 'bg-teal-50 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300' },
  cp: { icon: DraftingCompass, color: 'bg-blue-50 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300' },
  kitchen: { icon: PanelsTopLeft, color: 'bg-violet-50 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300' },
  takeoffs: { icon: Calculator, color: 'bg-orange-50 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300' },
}

export default function DashboardSummaryCard({ stream, summary, selected, onSelect }) {
  const labelId = `dashboard-card-${stream.type}`
  const { icon: Icon, color } = icons[stream.type]
  return (
    <button type="button" data-workstream-card={stream.type} aria-expanded={selected} aria-controls="dashboard-workstream-list"
      aria-labelledby={labelId} aria-describedby={`${labelId}-counts`} onClick={onSelect}
      className={cn('group grid min-w-0 grid-cols-[1fr_auto_1rem] items-center gap-x-2 rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary/60 sm:block sm:p-4 xl:p-5',
        selected && 'border-primary ring-1 ring-primary')}>
      <span className="contents sm:flex sm:items-center sm:gap-2.5">
        <span className="flex items-center gap-2.5">
          <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', color)}>
            <Icon className="size-[18px]" aria-hidden="true" />
          </span>
          <span id={labelId} className="text-sm font-semibold xl:text-[15px]">{stream.label}</span>
        </span>
        <ChevronDown className={cn('col-start-3 row-start-1 ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:text-primary', selected && 'rotate-180 text-primary')} aria-hidden="true" />
      </span>
      <span id={`${labelId}-counts`} className="contents tabular-nums sm:block">
        <span className="col-start-2 row-start-1 flex items-baseline gap-1 sm:mt-3 sm:gap-2">
          <span className="text-xl font-semibold tracking-tight sm:text-3xl xl:text-[2rem]" data-count="pending">{summary?.pending ?? '—'}</span>
          <span className="text-xs text-muted-foreground sm:text-sm">pending</span>
        </span>
        <span className="col-span-3 mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 pl-[2.625rem] text-xs text-muted-foreground sm:mt-3 sm:justify-between sm:gap-x-2 sm:border-t sm:pt-3 sm:pl-0">
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-(--chart-orange)" />
            <span data-count="due_today" className="font-semibold text-foreground">{summary?.due_today ?? '—'}</span>Due today
          </span>
          <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-(--chart-red)" />
            <span data-count="overdue" className="font-semibold text-foreground">{summary?.overdue ?? '—'}</span>Overdue
          </span>
        </span>
      </span>
    </button>
  )
}
