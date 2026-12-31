import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/useAuth'
import { useEmployees } from '@/features/work-items/useEmployees'

export default function AssigneeSelect({ streamType, value, currentAssignee, onChange, disabled }) {
  const { profile } = useAuth()
  const { data: employees, loading, error, reload } = useEmployees()
  const [search, setSearch] = useState('')
  const matching = employees.filter((employee) => employee.display_name.toLowerCase().includes(search.trim().toLowerCase()))
  const selected = employees.find(({ id }) => id === value) ?? (currentAssignee?.id === value ? currentAssignee : null)
  const visible = selected && !matching.some(({ id }) => id === selected.id) ? [selected, ...matching] : matching
  const blocked = disabled || loading || Boolean(error)
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="sr-only">Assignee</legend>
      <div className="flex items-center justify-between gap-3">
        <label className="text-sm font-medium" htmlFor={`assignee-search-${streamType}`}>Assignee</label>
        <Button variant="ghost" className="h-8 px-2 text-primary" disabled={blocked} onClick={() => { setSearch(''); onChange(profile.id) }}>Assign to me</Button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <input id={`assignee-search-${streamType}`} placeholder="Search employees…" aria-label="Search employees" type="search"
          value={search} disabled={blocked} onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            document.getElementById(`assignee-${streamType}`)?.focus()
          }}
          className="w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm" />
        <label className="sr-only" htmlFor={`assignee-${streamType}`}>Assigned employee</label>
        <select id={`assignee-${streamType}`} value={value} disabled={blocked} onChange={(event) => onChange(event.target.value)}
          className="w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm">
          <option value="">Unassigned</option>
          {visible.map((employee) => {
            const inactive = !loading && !error && !employees.some(({ id }) => id === employee.id)
            const duplicate = employees.some((other) => other.id !== employee.id && other.display_name === employee.display_name)
            return <option key={employee.id} value={employee.id} disabled={inactive}>{employee.display_name}{inactive ? ' (current inactive assignee)' : duplicate ? ` · ${employee.id.slice(-6)}` : ''}</option>
          })}
        </select>
      </div>
      {loading && <p role="status" className="text-xs text-muted-foreground">Loading employees…</p>}
      {error && <div role="alert" className="text-sm text-destructive">{error}<Button variant="outline" className="mt-2" onClick={reload}>Retry employees</Button></div>}
      {!loading && !error && search && !matching.length && <p role="status" className="text-xs text-muted-foreground">No matching employees. Your current selection is unchanged.</p>}
    </fieldset>
  )
}
