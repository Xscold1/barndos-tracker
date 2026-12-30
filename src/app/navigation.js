import {
  Archive, ClipboardList, FolderKanban, LayoutDashboard, MessagesSquare, ScanSearch, UserRoundSearch,
} from 'lucide-react'

export const navigation = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/projects', label: 'Projects', icon: FolderKanban },
  { path: '/my-work', label: 'My Work', icon: ClipboardList },
]

export const projectViews = [
  { path: '/projects?unassigned=1', label: 'Unassigned', icon: UserRoundSearch },
  { path: '/projects?workflow=awaiting_client', label: 'Awaiting client', icon: MessagesSquare },
  { path: '/projects?bp_review=1', label: 'Needs BP review', icon: ScanSearch },
  { path: '/projects?view=archived', label: 'Archived projects', icon: Archive },
]
