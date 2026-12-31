export default function Brand() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg aria-hidden="true" viewBox="0 0 40 40" fill="none" className="size-9 shrink-0 text-primary">
        <path d="M3 35V15L10 6l10-4 10 4 7 9v20H3Z" fill="currentColor" />
        <path d="M10 35V17l10-7 10 7v18M16 35V21h8v14" stroke="var(--card)" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <span className="text-left">
        <span className="block text-xl leading-6 font-bold tracking-tight">Barndos</span>
        <span className="block text-xs font-medium text-muted-foreground">Project Tracker</span>
      </span>
    </span>
  )
}
