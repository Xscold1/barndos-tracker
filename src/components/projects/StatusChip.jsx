import { cn } from '@/lib/utils'

const colors = {
  Waiting: 'bg-muted text-muted-foreground',
  'In Progress': 'bg-blue-50 text-blue-800 dark:bg-blue-400/15 dark:text-blue-200',
  'For Review': 'bg-violet-50 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200',
  'For Client Review': 'bg-amber-50 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200',
  'Revision Requested': 'bg-rose-50 text-rose-800 dark:bg-rose-400/15 dark:text-rose-200',
  Done: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200',
  'Not Needed': 'bg-muted text-muted-foreground',
}

export default function StatusChip({ status, label }) {
  return (
    <span className={cn('inline-flex max-w-full rounded-md px-2 py-1 text-xs font-medium', colors[status])}>
      {label ?? status}
    </span>
  )
}
