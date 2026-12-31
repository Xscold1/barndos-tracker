import { Button } from '@/components/ui/button'
import { progressActions } from '@/features/work-items/workflowModel'

export default function ClientReviewActions({ stream, item, selected, onSelect }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">What happened?</legend>
      {progressActions(stream.type, item.status).map(action => (
        <Button key={action.status} variant="outline" aria-pressed={selected === action.status}
          className="min-h-11 w-full justify-start aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          onClick={() => onSelect(action.status)}>{action.label}</Button>
      ))}
    </fieldset>
  )
}
