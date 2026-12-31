import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Clock3, LogOut, Menu, Search, X } from 'lucide-react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { navigation, projectViews } from '@/app/navigation'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/useAuth'
import { hasAdminRole } from '@/features/auth/dashboardPreference'
import ThemeToggle from '@/components/ThemeToggle'
import Brand from '@/components/Brand'

function ProjectSearch() {
  const input = useRef(null)
  const navigate = useNavigate()

  function search(event) {
    event.preventDefault()
    const query = input.current.value.trim()
    navigate(query ? `/projects?${new URLSearchParams({ q: query })}` : '/projects')
    input.current.value = ''
    input.current.blur()
  }

  return (
    <form role="search" onSubmit={search} className="group flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border bg-background px-3 text-sm text-muted-foreground focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 md:max-w-sm">
      <Search aria-hidden="true" className="size-4 shrink-0" />
      <input id="project-search" type="search" ref={input} aria-label="Search projects by client or number" aria-keyshortcuts="Control+k Meta+k"
        className="peer w-full min-w-0 text-base text-foreground outline-none focus-visible:outline-none sm:text-sm"
        placeholder="Search projects…" maxLength={120} />
      <kbd className="hidden shrink-0 rounded border bg-card px-1.5 py-0.5 font-sans text-xs peer-[:not(:placeholder-shown)]:hidden lg:block">Ctrl K</kbd>
      <button type="submit" className="-mr-2 grid size-9 shrink-0 place-content-center rounded-md text-primary peer-placeholder-shown:hidden hover:bg-muted" aria-label="Search projects">
        <ArrowRight aria-hidden="true" className="size-4" />
      </button>
    </form>
  )
}

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const { profile, roles, signOut } = useAuth()
  const visibleNavigation = navigation.filter(item => item.path !== '/my-work' || !hasAdminRole(roles))
  const menuButton = useRef(null)
  const { pathname, search } = useLocation()
  const view = projectViews.find(item => item.path === pathname + search)
  const current = view?.path ?? (pathname.startsWith('/projects/') ? '/projects' : pathname)
  const initials = profile.display_name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()

  useEffect(() => {
    function focusSearch(event) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return
      const search = document.getElementById('project-search')
      if (!search?.offsetWidth || document.querySelector('dialog[open]')) return
      event.preventDefault()
      search.focus()
      search.select()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function closeMenuOnEscape(event) {
    if (menuOpen && event.key === 'Escape') {
      setMenuOpen(false)
      menuButton.current?.focus()
    }
  }

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError('')
    try { await signOut() }
    catch (error) { setSignOutError(error.message) }
    finally { setSigningOut(false) }
  }

  function navLink({ path, label, icon: Icon }) {
    return (
      <Link key={path} to={path} aria-current={current === path ? 'page' : undefined}
        onClick={() => setMenuOpen(false)}
        className={cn('flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors',
          current === path ? 'bg-primary/10 font-semibold text-primary' : 'font-medium text-muted-foreground hover:bg-muted hover:text-foreground')}>
        <Icon className="size-[18px] shrink-0" aria-hidden="true" />
        {label}
      </Link>
    )
  }

  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#main-content" className="sr-only z-50 rounded-md bg-primary p-3 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <aside className="border-b bg-card lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:border-r lg:border-b-0" onKeyDown={closeMenuOnEscape}>
        <div className="flex h-16 shrink-0 items-center justify-between px-4 lg:h-[4.5rem] lg:px-6">
          <Link to="/dashboard" onClick={() => setMenuOpen(false)} aria-label="Barndos Project Tracker dashboard" className="inline-flex rounded-md">
            <Brand />
          </Link>
          <div className="lg:hidden">
            <Button ref={menuButton} variant="ghost" size="icon" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={menuOpen} aria-controls="workspace-navigation" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>
        <div id="workspace-navigation" className={cn('min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-3 lg:flex lg:pt-6', menuOpen ? 'flex' : 'hidden')}>
          <nav aria-label="Main navigation" className="space-y-1">
            {visibleNavigation.map(navLink)}
          </nav>
          <nav aria-labelledby="quick-view-title" className="mt-5 space-y-1 border-t pt-5 pb-6">
            <h2 id="quick-view-title" className="mb-2 px-3 text-xs font-medium text-muted-foreground">Project views</h2>
            {projectViews.map(navLink)}
          </nav>
          <div className="mt-auto flex items-center gap-2.5 border-t py-5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden="true">{initials}</span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium" title={profile.display_name}>{profile.display_name}</span>
            <Button variant="ghost" size="icon" onClick={handleSignOut} disabled={signingOut} className="shrink-0 text-muted-foreground"
              aria-label={signingOut ? 'Signing out…' : 'Sign out'} title="Sign out">
              <LogOut className="size-[18px]" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="lg:border-b lg:bg-card">
          <div className="mx-auto max-w-[90rem] lg:flex lg:h-[4.5rem] lg:items-center lg:justify-between lg:gap-4 lg:px-8 xl:px-10">
            <div className="hidden flex-1 lg:flex">
              {pathname === '/projects'
                ? <span className="text-sm font-medium text-muted-foreground">{view?.label ?? 'Project directory'}</span>
                : <ProjectSearch />}
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="hidden items-center gap-2 lg:flex" title="America/Chicago">
                <Clock3 className="size-4" aria-hidden="true" />Tennessee time (CT)
              </span>
              <span className="absolute top-3.5 right-15 lg:static lg:border-l lg:pl-3"><ThemeToggle /></span>
            </div>
          </div>
        </header>
        {signOutError && <p role="alert" className="px-5 pt-4 text-sm text-destructive sm:px-8">{signOutError}</p>}
        <main id="main-content" key={pathname} tabIndex={-1} className="mx-auto max-w-[90rem] px-4 py-5 outline-none sm:px-8 sm:py-7 xl:px-10 xl:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
