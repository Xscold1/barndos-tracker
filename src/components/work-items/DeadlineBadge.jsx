import { cn } from '@/lib/utils'

const labels = { due_today: 'Due today (CT)', overdue: 'Overdue (CT)', upcoming: 'Upcoming', awaiting_client: 'Awaiting client' }
const tones = {
  due_today: 'text-amber-800 dark:text-amber-300',
  overdue: 'text-rose-700 dark:text-rose-300',
}

export default function DeadlineBadge({ state }) {
  if (!labels[state]) return null
  return (
    <span data-deadline-state={state} className={cn('mt-0.5 block text-xs font-medium', tones[state] ?? 'text-muted-foreground')}>
      {labels[state]}
    </span>
  )
}
