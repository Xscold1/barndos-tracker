import { CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDeadline } from '@/features/projects/projectModel'

export default function CompanyDateStatus({ companyToday, error, onRetry }) {
  return (
    <div className="mt-1.5 min-h-5 text-sm text-muted-foreground">
      {companyToday && (
        <p className="flex flex-wrap items-center gap-x-2">
          <CalendarDays className="size-4" aria-hidden="true" />
          <time dateTime={companyToday}>{formatDeadline(companyToday)}</time>
          <span className="lg:sr-only">· Tennessee time (CT)</span>
        </p>
      )}
      {error && companyToday && (
        <div role="alert" className="mt-2 flex flex-wrap items-center gap-3 rounded-md border p-3 text-sm">
          <p>The Tennessee date could not be refreshed. Indicators still use {formatDeadline(companyToday)}.</p>
          <Button variant="outline" onClick={onRetry}>Retry company date</Button>
        </div>
      )}
    </div>
  )
}
