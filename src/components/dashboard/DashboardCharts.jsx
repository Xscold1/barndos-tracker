import { useState } from 'react'
import { ChartColumn, Info } from 'lucide-react'
import { deadlineBreakdown } from '@/features/dashboard/dashboardView'
import { cn } from '@/lib/utils'

const comparisons = [
  { key: 'unassigned', label: 'Unassigned', color: 'var(--chart-blue)' },
  { key: 'due_today', label: 'Due today', color: 'var(--chart-orange)' },
  { key: 'overdue', label: 'Overdue', color: 'var(--chart-red)' },
]
const pending = { key: 'pending', label: 'Pending', color: 'var(--chart-teal)' }

function WorkloadChart({ streams, cards, scope, onDrill }) {
  const options = comparisons.filter(item => scope === 'team' || item.key !== 'unassigned')
  const [choice, setChoice] = useState(options[0].key)
  const comparison = options.find(item => item.key === choice)
  const tick = Math.ceil(Math.max(...cards.map(card => card.pending)) / 4)

  return (
    <section aria-labelledby="workload-title" className="min-w-0 rounded-xl border bg-card p-5 xl:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="workload-title" className="font-semibold tracking-tight">Workload by workstream</h2>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Compare
          <select className="h-9 rounded-lg border bg-card px-2 text-sm font-medium text-foreground" value={choice} onChange={event => setChoice(event.target.value)}>
            {options.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground" aria-hidden="true">
        {[pending, comparison].map(series => (
          <span className="flex items-center gap-2" key={series.key}>
            <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: series.color }} />{series.label}
          </span>
        ))}
        <span className="ml-auto hidden sm:inline">Select a bar to view work</span>
      </div>
      <div className="relative mt-10 mb-10 h-44 pl-7 text-xs tabular-nums xl:h-48">
        {[0, 1, 2, 3, 4].map(index => (
          <div key={index} aria-hidden="true" style={{ bottom: `${index * 25}%` }} className={cn('absolute right-0 left-7 border-b', index > 0 && 'border-dashed')}>
            <span className="absolute -left-9 w-7 -translate-y-1/2 text-right text-muted-foreground">{tick * index}</span>
          </div>
        ))}
        <div className="relative grid h-full grid-cols-4">
          {streams.map(stream => {
            const card = cards.find(item => item.workstream_type === stream.type)
            return (
              <div key={stream.type} className="relative flex min-w-0 items-end justify-center gap-0.5 sm:gap-1">
                {[pending, comparison].map(series => (
                  <button key={series.key} type="button"
                    aria-label={`${stream.label}, ${card[series.key]} ${series.label.toLowerCase()}`}
                    title={`${stream.label} · ${series.label} (${card[series.key]})`}
                    className="group relative flex h-full w-[42%] min-w-6 max-w-10 items-end rounded-md hover:bg-muted/60"
                    onClick={() => onDrill(stream.type, series.key)}>
                    <span className="relative block w-full rounded-t-[5px] transition-[height] duration-200 ease-out group-hover:brightness-90"
                      style={{ height: `${card[series.key] / (tick * 4) * 100}%`, backgroundColor: series.color }}>
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 font-medium">{card[series.key]}</span>
                    </span>
                  </button>
                ))}
                <span aria-hidden="true" className="absolute top-full mt-3 text-center text-xs text-muted-foreground">
                  <span className="sm:hidden">{stream.shortLabel}</span><span className="hidden sm:inline">{stream.label}</span>
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function PendingChart({ cards, scope }) {
  const totals = deadlineBreakdown(cards)
  const unassigned = cards.reduce((sum, card) => sum + card.unassigned, 0)
  const [group, setGroup] = useState(scope === 'team' && totals.other === totals.pending ? 'assignment' : 'deadline')
  const byAssignment = group === 'assignment'
  const segments = byAssignment ? [
    { label: 'Assigned', count: totals.pending - unassigned, color: 'var(--chart-teal)' },
    { label: 'Unassigned', count: unassigned, color: 'var(--chart-blue)' },
  ] : [
    { label: 'Overdue', count: totals.overdue, color: 'var(--chart-red)' },
    { label: 'Due today', count: totals.today, color: 'var(--chart-orange)' },
    { label: 'Awaiting client', count: totals.awaiting, color: 'var(--chart-violet)' },
    { label: 'Later or undated', count: totals.other, color: 'var(--chart-teal)' },
  ]
  const [hovered, setHovered] = useState(null)
  const active = segments.find(item => item.label === hovered)
  const visible = segments.filter(item => item.count > 0)
  return (
    <section aria-labelledby="pending-title" className="flex min-w-0 flex-col rounded-xl border bg-card p-5 xl:p-6">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-3">
        <h2 id="pending-title" className="font-semibold tracking-tight">{scope === 'mine' ? 'Deadline overview' : 'Pending work'}</h2>
        {scope === 'team' && (
          <select aria-label="Group pending work" className="h-9 rounded-lg border bg-card px-2 text-sm font-medium"
            value={group} onChange={event => setGroup(event.target.value)}>
            <option value="deadline">By deadline</option>
            <option value="assignment">By assignment</option>
          </select>
        )}
      </div>
      <div className="flex flex-1 flex-wrap items-center justify-evenly gap-5 py-5">
        <div className="relative grid w-40 max-w-full place-items-center 2xl:w-44">
          <svg viewBox="0 0 120 120" aria-hidden="true" className="w-full -rotate-90 fill-none stroke-[15]">
            {visible.map((item, index) => {
              const length = 100 * item.count / totals.pending
              const offset = 100 * visible.slice(0, index).reduce((sum, slice) => sum + slice.count, 0) / totals.pending
              const gap = visible.length === 1 ? 0 : Math.min(0.65, length / 4)
              return (
                <circle key={item.label} cx="60" cy="60" r="52" pathLength="100" stroke={item.color}
                  strokeDasharray={`${length - gap} ${100 - length + gap}`} strokeDashoffset={-offset}
                  className={cn('transition-opacity', active && active !== item && 'opacity-40')}
                  onPointerEnter={() => setHovered(item.label)} onPointerLeave={() => setHovered(null)} />
              )
            })}
          </svg>
          <div className="pointer-events-none absolute text-center" aria-hidden="true">
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{active?.count ?? totals.pending}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{active?.label ?? 'Pending'}</p>
          </div>
        </div>
        <dl className="min-w-36 flex-1 space-y-3.5 text-sm tabular-nums sm:max-w-72">
          <div className="sr-only"><dt>Pending work items</dt><dd>{totals.pending}</dd></div>
          {segments.map(item => (
            <div key={item.label} className="flex items-center justify-between gap-2"
              onPointerEnter={() => setHovered(item.label)} onPointerLeave={() => setHovered(null)}>
              <dt className="flex items-center gap-2 text-muted-foreground">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                {item.label}
              </dt>
              <dd className="font-semibold">{item.count}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {byAssignment
          ? 'Assign an owner before setting a deadline. Unassigned work can still be in client review.'
          : 'Work awaiting client review stays pending and is excluded from drafting deadlines.'}
      </p>
    </section>
  )
}

export default function DashboardCharts({ cards, streams, scope, onDrill }) {
  if (cards.every(card => !card.pending)) {
    return (
      <div className="mt-5 rounded-xl border bg-card px-5 py-10 text-center" role="status">
        <ChartColumn aria-hidden="true" className="mx-auto mb-3 size-6 text-muted-foreground" />
        <h2 className="font-semibold">No pending drafting work</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {scope === 'mine' ? 'Switch to All Team to check the team’s work.' : 'Charts will appear when a workstream has pending items.'}
        </p>
      </div>
    )
  }
  return (
    <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <WorkloadChart key={scope} cards={cards} streams={streams} onDrill={onDrill} scope={scope} />
      <PendingChart key={scope + '-pending'} cards={cards} scope={scope} />
    </div>
  )
}
