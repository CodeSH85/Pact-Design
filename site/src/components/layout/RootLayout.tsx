import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useNavigate, useRouterState } from '@tanstack/react-router'
import {
  Button,
  Disclosure,
  DisclosureGroup,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  Panel,
  PanelBody,
  PanelGroup,
  PanelResizeHandle,
  Sheet,
  ToastRegion,
  Tooltip,
  TooltipTrigger,
  useBreakpoint
} from '@pact-design/react'
import {
  RiComputerLine,
  RiGithubFill,
  RiMenuLine,
  RiMoonLine,
  RiSunLine
} from '@remixicon/react'
import { navSections, type NavItem } from '../../config/navigation'
import type { ThemeMode } from '../../types/tokens'
import { GlobalSearch, GlobalSearchModalTrigger } from './GlobalSearch'
import { ThemeCustomizer } from './ThemeCustomizer'

type ThemePreference = ThemeMode | 'system'

const THEME_OPTIONS: ReadonlyArray<{
  id: ThemePreference
  label: string
  icon: typeof RiSunLine
}> = [
  { id: 'light', label: '淺色 Light', icon: RiSunLine },
  { id: 'dark', label: '深色 Dark', icon: RiMoonLine },
  { id: 'system', label: '跟隨系統 System', icon: RiComputerLine }
]

const SHARED_NAV_LINK_PROPS = {
  activeOptions: { exact: true },
  className: 'hover-bg-subtle-hover py-2xs px-md text-body-sm rounded-xs focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:-outline-offset-2',
  activeProps: {
    className: 'bg-layer-1-selected hover-bg-subtle-selected-hover ring-sm ring-inset ring-default text-fg font-medium',
    'aria-current': 'page' as const
  },
  inactiveProps: {
    className: 'text-fg-default'
  }
}

function SideNavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  if (item.to === '/foundations/$id') {
    return (
      <Link to="/foundations/$id" params={item.params} onClick={onNavigate} {...SHARED_NAV_LINK_PROPS}>
        <span>{item.label}</span>
      </Link>
    )
  }

  if (item.to === '/components/$id') {
    return (
      <Link to="/components/$id" params={item.params} onClick={onNavigate} {...SHARED_NAV_LINK_PROPS}>
        <span>{item.label}</span>
      </Link>
    )
  }

  return (
    <Link to={item.to} onClick={onNavigate} {...SHARED_NAV_LINK_PROPS}>
      <span>{item.label}</span>
    </Link>
  )
}

function SideNavContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <DisclosureGroup
      multiple
      defaultValue={navSections.map((section) => section.title)}
      className="gap-0 shrink-0"
    >
      {navSections.map((section) => (
        <Disclosure
          key={section.title}
          id={section.title}
          title={section.title}
          variant="ghost"
          panelIndent="md"
          panelProps={{ className: 'p-none' }}
        >
          <div className="flex flex-col">
            {section.items.map((item) => (
              <SideNavLink key={item.id} item={item} onNavigate={onNavigate} />
            ))}
          </div>
        </Disclosure>
      ))}
    </DisclosureGroup>
  )
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function RootLayout() {
  const navigate = useNavigate()
  const isDesktopSidebar = useBreakpoint('lg')
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const hash = useRouterState({ select: (s) => s.location.hash })
  const mainRef = useRef<HTMLElement>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const basePath = import.meta.env.BASE_URL.replace(/\/$/, '')
  const routePath = basePath && pathname.startsWith(basePath)
    ? pathname.slice(basePath.length) || '/'
    : pathname
  const isLandingPage = routePath === '/'
  const isTokenPreviewer = routePath === '/tokens' || routePath === '/tokens/'
  const isFullWidthPage = isLandingPage || isTokenPreviewer

  const [themePreference, setThemePreference] = useState<ThemePreference>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pact-theme')
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved
      }
    }
    return 'system'
  })
  const [systemDark, setSystemDark] = useState<boolean>(getSystemDark)

  const resolvedTheme: ThemeMode = themePreference === 'system'
    ? (systemDark ? 'dark' : 'light')
    : themePreference

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const iconLogoSrc = `${import.meta.env.BASE_URL}${resolvedTheme === 'dark' ? 'PD_Logo_dark.png' : 'PD_Logo_light.png'}`
  const wordmarkLogoSrc = `${import.meta.env.BASE_URL}${resolvedTheme === 'dark' ? 'PD_Logo_text_dark.png' : 'PD_Logo_text_light.png'}`

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme)
    localStorage.setItem('pact-theme', themePreference)
    window.dispatchEvent(new CustomEvent<{ theme: ThemeMode }>('pact:theme-change', { detail: { theme: resolvedTheme } }))
  }, [themePreference, resolvedTheme])

  useEffect(() => {
    const onThemeSync = (e: Event) => {
      const next = (e as CustomEvent<{ theme?: ThemeMode }>).detail?.theme
      if ((next === 'light' || next === 'dark') && next !== resolvedTheme) {
        setThemePreference(next)
      }
    }
    window.addEventListener('pact:theme-change', onThemeSync)
    return () => window.removeEventListener('pact:theme-change', onThemeSync)
  }, [resolvedTheme])

  // Reset main scroll position when navigating to a new page without a hash target
  useEffect(() => {
    if (!hash) {
      mainRef.current?.scrollTo({ top: 0 })
    }
  }, [pathname, hash])

  const ActiveThemeIcon = THEME_OPTIONS.find((opt) => opt.id === themePreference)?.icon ?? RiComputerLine
  const isSheetOpen = !isDesktopSidebar && mobileNavOpen

  return (
    <div className="flex flex-col h-dvh overflow-hidden bg-base text-fg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-toast focus:px-sm focus:py-xs focus:rounded-xs focus:bg-primary-solid focus:text-fg-primary-on-solid focus:outline-2 focus:outline-solid focus:outline-focus"
      >
        跳至主要內容
      </a>
      <header className="flex items-center shrink-0 bg-layer-1 w-full justify-between gap-xs sm:gap-md py-sm px-sm sm:px-md lg:px-xl border-b border-default">
        <div className="flex items-center gap-xs sm:gap-md lg:gap-lg flex-1 min-w-0">
          <Button
            variant="ghost" color="neutral"
            size="sm"
            icon
            aria-label="開啟導覽選單"
            aria-expanded={isSheetOpen}
            onClick={() => setMobileNavOpen(true)}
            className="lg:hidden shrink-0"
          >
            <RiMenuLine />
          </Button>

          <Link
            to="/"
            className="flex items-center shrink-0 rounded-2xs focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus focus-visible:outline-offset-2"
          >
            <img
              src={iconLogoSrc}
              width={28}
              height={28}
              className="h-6 w-6 block sm:hidden"
              alt="Pact Design"
            />
            <img
              src={wordmarkLogoSrc}
              width={268}
              height={47}
              className="h-md w-auto hidden sm:block"
              alt="Pact Design"
            />
          </Link>

          <GlobalSearch />
        </div>

        <div className="flex shrink-0 justify-end">
          <div className="flex items-center gap-2xs sm:gap-xs">
            <GlobalSearchModalTrigger />

            {isFullWidthPage && (
              <Button
                variant="ghost" color="neutral"
                size="sm"
                onClick={() => navigate({ to: '/introduction' })}
                className="hidden sm:inline-flex"
              >
                文件
              </Button>
            )}

            <ThemeCustomizer />

            <Menu
              trigger={(
                <Button variant="ghost" color="neutral" size="sm" icon aria-label="切換全站主題">
                  <ActiveThemeIcon />
                </Button>
              )}
            >
              <MenuPopover placement="bottom end">
                <MenuList
                  aria-label="主題模式"
                  selectionMode="single"
                  value={[themePreference]}
                  onValueChange={(keys) => {
                    const next = keys[0]
                    if (next === 'light' || next === 'dark' || next === 'system') {
                      setThemePreference(next)
                    }
                  }}
                >
                  {THEME_OPTIONS.map(({ id, label, icon: Icon }) => (
                    <MenuItem key={id} id={id} icon={<Icon />}>
                      {label}
                    </MenuItem>
                  ))}
                </MenuList>
              </MenuPopover>
            </Menu>

            <TooltipTrigger>
              <Button
                href="https://github.com/CodeSH85/Pact-UI"
                target="_blank"
                rel="noopener noreferrer"
                variant="ghost" color="neutral"
                size="sm"
                icon
                aria-label="GitHub"
                className="hidden sm:inline-flex"
              >
                <RiGithubFill />
              </Button>
              <Tooltip>GitHub</Tooltip>
            </TooltipTrigger>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Navigation Drawer */}
      <Sheet
        position="left"
        size="sm"
        title="文件導覽"
        open={isSheetOpen}
        onOpenChange={setMobileNavOpen}
        panelClassName="max-w-18rem"
        contentClassName="p-md gap-sm"
        footer={(
          <div className="flex items-center justify-end gap-xs w-full">
            <Button
              href="https://github.com/CodeSH85/Pact-UI"
              target="_blank"
              rel="noopener noreferrer"
              variant="ghost" color="neutral"
              size="sm"
              aria-label="GitHub"
            >
              <RiGithubFill />
              GitHub
            </Button>
          </div>
        )}
      >
        <nav aria-label="文件導覽" className="flex flex-col">
          <SideNavContent onNavigate={() => setMobileNavOpen(false)} />
        </nav>
      </Sheet>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {!isFullWidthPage && isDesktopSidebar ? (
          <div className="flex-1 min-w-0 min-h-0 p-xs bg-layer-2">
            <PanelGroup orientation="horizontal" gap="xs">
              <Panel
                id="site-nav-panel"
                layer="layer-1"
                defaultSize={20}
                minSize={15}
                maxSize={32}
                collapsible
              >
                <PanelBody padding="sm" className="[scrollbar-gutter:stable]">
                  <nav aria-label="文件導覽" className="flex flex-col">
                    <SideNavContent />
                  </nav>
                </PanelBody>
              </Panel>

              <PanelResizeHandle aria-label="調整側邊導覽面板寬度" />

              <Panel id="site-main-panel" layer="base" defaultSize={80} minSize={50}>
                <main id="main-content" tabIndex={-1} ref={mainRef} className="relative flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden outline-none">
                  <div className="flex flex-col py-md px-md sm:px-lg lg:px-xl min-h-full min-w-0">
                    <Outlet />
                  </div>
                </main>
              </Panel>
            </PanelGroup>
          </div>
        ) : isTokenPreviewer ? (
          <main id="main-content" tabIndex={-1} ref={mainRef} className="relative flex-1 min-w-0 min-h-0 overflow-hidden flex flex-col outline-none">
            <Outlet />
          </main>
        ) : isLandingPage ? (
          <main id="main-content" tabIndex={-1} ref={mainRef} className="relative flex-1 min-w-0 overflow-y-auto outline-none">
            <Outlet />
          </main>
        ) : (
          <main id="main-content" tabIndex={-1} ref={mainRef} className="relative flex-1 min-w-0 overflow-y-auto overflow-x-hidden outline-none">
            <div className="flex flex-col py-md px-md sm:px-lg min-h-full min-w-0">
              <Outlet />
            </div>
          </main>
        )}
      </div>

      <ToastRegion placement="top" />
    </div>
  )
}
