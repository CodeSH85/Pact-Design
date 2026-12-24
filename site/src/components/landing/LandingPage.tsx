import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  Button,
  Checkbox,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  PactProvider,
  Pagination,
  Panel,
  PanelBody,
  PanelFooter,
  PanelHeader,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
  Slider,
  Switch,
  Tab,
  TabList,
  TabPanel,
  Table,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  toast,
  type TableColumnDef,
  type TableProps
} from '@pact-design/react'
import {
  RiArrowRightLine,
  RiMoreLine
} from '@remixicon/react'
import type { ThemeMode } from '../../types/tokens'
import { usePreviewDensity } from '../../utils/preview-density'
import { BomDashboard } from './bom/BomDashboard'
import { StatusText } from './bom/BomStatus'

type SortDescriptor = NonNullable<TableProps['sortDescriptor']>

interface TeamMember {
  id: string
  name: string
  email: string
  role: 'Admin' | 'Editor' | 'Viewer'
}

interface ServiceItem {
  id: string
  service: string
  latencyMs: number
  status: 'Active' | 'Degraded' | 'Paused'
}

const INITIAL_MEMBERS: TeamMember[] = [
  { id: 'm1', name: 'Avery Lin', email: 'avery@workspace.dev', role: 'Admin' },
  { id: 'm2', name: 'Jordan Chen', email: 'jordan@workspace.dev', role: 'Editor' },
  { id: 'm3', name: 'Morgan Wu', email: 'morgan@workspace.dev', role: 'Editor' },
  { id: 'm4', name: 'Taylor Hsu', email: 'taylor@workspace.dev', role: 'Viewer' }
]

const SERVICES_DATA: ServiceItem[] = [
  { id: 's1', service: 'Auth Gateway', latencyMs: 18, status: 'Active' },
  { id: 's2', service: 'Token Compiler', latencyMs: 24, status: 'Active' },
  { id: 's3', service: 'Search Indexer', latencyMs: 112, status: 'Degraded' },
  { id: 's4', service: 'Webhook Relay', latencyMs: 31, status: 'Active' },
  { id: 's5', service: 'Billing Worker', latencyMs: 47, status: 'Active' },
  { id: 's6', service: 'Archive Sync', latencyMs: 68, status: 'Paused' },
  { id: 's7', service: 'Edge Router', latencyMs: 14, status: 'Active' },
  { id: 's8', service: 'Audit Logger', latencyMs: 29, status: 'Active' },
  { id: 's9', service: 'Metrics Ingest', latencyMs: 53, status: 'Degraded' }
]

const STATUS_TONE: Record<ServiceItem['status'], 'success' | 'warning' | 'neutral'> = {
  Active: 'success',
  Degraded: 'warning',
  Paused: 'neutral'
}

function DemoHeader({ title, description, aside }: { title: string; description: string; aside?: ReactNode }) {
  return (
    <PanelHeader>
      <div className="flex flex-col gap-3xs min-w-0">
        <h2 className="text-label-md font-medium text-fg m-none">{title}</h2>
        <p className="text-caption-sm text-fg-subtle m-none">{description}</p>
      </div>
      {aside}
    </PanelHeader>
  )
}

function initials(name: string) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

function TeamMembersCard() {
  const [members, setMembers] = useState<TeamMember[]>(INITIAL_MEMBERS)
  const [inviteEmail, setInviteEmail] = useState('')

  const handleInvite = () => {
    const trimmed = inviteEmail.trim()
    if (!trimmed || !trimmed.includes('@')) {
      toast.warning('Invalid email', 'Enter a valid email address to invite a member.')
      return
    }
    const localPart = trimmed.split('@')[0] ?? 'Member'
    const displayName = localPart
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join(' ')

    setMembers((prev) => [
      { id: `m-${Date.now()}`, name: displayName || 'New Member', email: trimmed, role: 'Viewer' },
      ...prev
    ])
    setInviteEmail('')
    toast.success('Invitation sent', `${trimmed} added as Viewer.`)
  }

  const updateRole = (id: string, role: TeamMember['role']) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)))
    toast.info('Role updated', `Member permission changed to ${role}.`)
  }

  const removeMember = (id: string) => {
    const target = members.find((m) => m.id === id)
    setMembers((prev) => prev.filter((m) => m.id !== id))
    if (target) {
      toast.info('Member removed', `${target.name} was removed from the workspace.`)
    }
  }

  return (
    <Panel layer="layer-1" aria-label="Members demo">
      <DemoHeader
        title="Members"
        description="Invite people and manage their roles."
        aside={<span className="text-mono-xs text-fg-subtle tabular-nums shrink-0">{members.length}</span>}
      />

      <PanelBody padding="md" className="flex flex-col gap-md">
        <div className="flex items-start gap-xs">
          <div className="flex-1 min-w-0">
            <TextField
              aria-label="Invite email address"
              size="sm"
              placeholder="name@workspace.dev"
              value={inviteEmail}
              onValueChange={setInviteEmail}
            />
          </div>
          <Button variant="solid" color="primary" size="sm" onClick={handleInvite}>
            Invite
          </Button>
        </div>

        <ul className="flex flex-col list-none m-none p-none divide-y divide-subtle">
          {members.slice(0, 4).map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-sm py-xs first:pt-none last:pb-none">
              <div className="flex items-center gap-xs min-w-0">
                <span aria-hidden="true" className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-layer-2 text-caption-sm font-medium text-fg-muted shrink-0">
                  {initials(member.name)}
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-label-sm font-medium text-fg truncate">{member.name}</span>
                  <span className="text-caption-sm text-fg-subtle truncate">{member.email}</span>
                </div>
              </div>

              <div className="flex items-center gap-2xs shrink-0">
                <span className="text-caption-md text-fg-muted">{member.role}</span>
                <Menu
                  trigger={(
                    <Button variant="ghost" color="neutral" size="xs" icon aria-label={`Actions for ${member.name}`}>
                      <RiMoreLine />
                    </Button>
                  )}
                >
                  <MenuPopover placement="bottom end">
                    <MenuList
                      aria-label={`Manage ${member.name}`}
                      onAction={(key) => {
                        if (key === 'remove') {
                          removeMember(member.id)
                        } else if (key === 'Admin' || key === 'Editor' || key === 'Viewer') {
                          updateRole(member.id, key)
                        }
                      }}
                    >
                      <MenuItem id="Admin">Admin</MenuItem>
                      <MenuItem id="Editor">Editor</MenuItem>
                      <MenuItem id="Viewer">Viewer</MenuItem>
                      <MenuItem id="remove" color="danger">Remove</MenuItem>
                    </MenuList>
                  </MenuPopover>
                </Menu>
              </div>
            </li>
          ))}
        </ul>
      </PanelBody>
    </Panel>
  )
}

function NotificationsCard() {
  const [channels, setChannels] = useState({
    deployInApp: true,
    deployEmail: true,
    securityInApp: true,
    securityEmail: true,
    digestInApp: false,
    digestEmail: true
  })

  const rows: Array<{
    title: string
    desc: string
    inAppKey: keyof typeof channels
    emailKey: keyof typeof channels
  }> = [
    {
      title: 'Deployments',
      desc: 'Build completion and rollout status.',
      inAppKey: 'deployInApp',
      emailKey: 'deployEmail'
    },
    {
      title: 'Security alerts',
      desc: 'Access changes and revoked tokens.',
      inAppKey: 'securityInApp',
      emailKey: 'securityEmail'
    },
    {
      title: 'Weekly summary',
      desc: 'Latency trends and error budgets.',
      inAppKey: 'digestInApp',
      emailKey: 'digestEmail'
    }
  ]

  return (
    <Panel layer="layer-1" aria-label="Notifications demo">
      <DemoHeader title="Notifications" description="Choose where each type of alert is sent." />

      <PanelBody padding="md">
        <div role="table" aria-label="Notification channels" className="grid grid-cols-[1fr_auto_auto] items-center gap-x-md">
          <div role="row" className="contents">
            <span role="columnheader" className="text-caption-sm text-fg-subtle pb-xs">Event</span>
            <span role="columnheader" className="text-caption-sm text-fg-subtle pb-xs text-center">App</span>
            <span role="columnheader" className="text-caption-sm text-fg-subtle pb-xs text-center">Email</span>
          </div>
          {rows.map((row) => (
            <div role="row" key={row.title} className="contents">
              <div role="cell" className="flex flex-col gap-3xs min-w-0 py-xs border-t border-subtle">
                <span className="text-label-sm font-medium text-fg">{row.title}</span>
                <span className="text-caption-sm text-fg-subtle">{row.desc}</span>
              </div>
              <div role="cell" className="flex justify-center py-xs border-t border-subtle h-full items-center">
                <Switch
                  size="sm"
                  aria-label={`${row.title} in app`}
                  checked={channels[row.inAppKey]}
                  onCheckedChange={(val) => setChannels((prev) => ({ ...prev, [row.inAppKey]: val }))}
                />
              </div>
              <div role="cell" className="flex justify-center py-xs border-t border-subtle h-full items-center">
                <Switch
                  size="sm"
                  aria-label={`${row.title} by email`}
                  checked={channels[row.emailKey]}
                  onCheckedChange={(val) => setChannels((prev) => ({ ...prev, [row.emailKey]: val }))}
                />
              </div>
            </div>
          ))}
        </div>
      </PanelBody>
    </Panel>
  )
}

function ServicesTableCard({ className }: { className?: string }) {
  const pageSize = 3
  const [page, setPage] = useState(1)
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: 'latencyMs',
    direction: 'ascending'
  })

  const sortedRows = useMemo(() => {
    const copy = [...SERVICES_DATA]
    const col = sortDescriptor.column as keyof ServiceItem | undefined
    if (!col) return copy
    copy.sort((a, b) => {
      const first = a[col]
      const second = b[col]
      const cmp = typeof first === 'number' && typeof second === 'number'
        ? first - second
        : String(first).localeCompare(String(second))
      return sortDescriptor.direction === 'descending' ? -cmp : cmp
    })
    return copy
  }, [sortDescriptor])

  const totalPages = Math.ceil(sortedRows.length / pageSize)
  const pageRows = useMemo(() => {
    const start = (page - 1) * pageSize
    return sortedRows.slice(start, start + pageSize)
  }, [sortedRows, page])

  const columns: TableColumnDef<ServiceItem>[] = useMemo(() => [
    { id: 'service', header: 'Service', isRowHeader: true, allowsSorting: true },
    {
      id: 'latencyMs',
      header: 'Latency',
      align: 'end',
      allowsSorting: true,
      renderCell: (row) => <span className="tabular-nums font-mono text-mono-xs">{row.latencyMs} ms</span>
    },
    {
      id: 'status',
      header: 'Status',
      align: 'end',
      renderCell: (row) => <StatusText tone={STATUS_TONE[row.status]}>{row.status}</StatusText>
    }
  ], [])

  return (
    <Panel layer="layer-1" aria-label="Services table demo" className={className}>
      <DemoHeader
        title="Services"
        description="Sort by name or latency."
        aside={<span className="text-mono-xs text-fg-subtle tabular-nums shrink-0">{SERVICES_DATA.length}</span>}
      />

      <PanelBody>
        <Table
          aria-label="Services"
          size="sm"
          sortDescriptor={sortDescriptor}
          onSortChange={(next) => {
            setSortDescriptor(next)
            setPage(1)
          }}
          columns={columns}
          items={pageRows}
        />
      </PanelBody>

      <PanelFooter>
        <span className="text-caption-sm text-fg-subtle tabular-nums">
          {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, sortedRows.length)} of {sortedRows.length}
        </span>
        <Pagination
          total={totalPages}
          page={page}
          onChange={setPage}
          size="xs"
          variant="compact"
        />
      </PanelFooter>
    </Panel>
  )
}

function SignInCard() {
  const [email, setEmail] = useState('avery@workspace.dev')
  const [password, setPassword] = useState('••••••••••••')
  const [remember, setRemember] = useState(true)

  const handleSubmit = () => {
    if (!email.trim()) {
      toast.danger('Email required', 'Enter your workspace email to continue.')
      return
    }
    toast.success('Signed in', email.trim())
  }

  return (
    <Panel layer="layer-1" aria-label="Sign in demo">
      <DemoHeader title="Sign in" description="Use your workspace account." />

      <PanelBody padding="md" className="flex flex-col gap-sm">
        <TextField
          label="Email address"
          size="sm"
          type="email"
          value={email}
          onValueChange={setEmail}
        />
        <TextField
          label="Password"
          size="sm"
          type="password"
          value={password}
          onValueChange={setPassword}
        />
        <Checkbox
          label="Remember me"
          checked={remember}
          onCheckedChange={setRemember}
        />
      </PanelBody>

      <PanelFooter>
        <Button variant="link" color="neutral" size="sm" onClick={() => toast.info('Reset link sent', email.trim() || 'Check your inbox.')}>
          Forgot password?
        </Button>
        <Button variant="solid" color="primary" size="sm" onClick={handleSubmit}>
          Sign in
        </Button>
      </PanelFooter>
    </Panel>
  )
}

function ClusterConfigCard() {
  const [region, setRegion] = useState('ap-northeast-1')
  const [tier, setTier] = useState<'standard' | 'dedicated'>('standard')
  const [concurrency, setConcurrency] = useState(64)
  const [autoScale, setAutoScale] = useState(true)

  return (
    <Panel layer="layer-1" aria-label="Cluster configuration demo">
      <DemoHeader
        title="Cluster"
        description="Region, compute tier and limits."
        aside={<StatusText tone="success">Healthy</StatusText>}
      />

      <PanelBody padding="md">
        <Tabs variant="segmented" defaultValue="runtime">
          <TabList aria-label="Cluster configuration sections">
            <Tab id="runtime">Runtime</Tab>
            <Tab id="limits">Limits</Tab>
          </TabList>

          <TabPanel id="runtime">
            <div className="flex flex-col gap-sm pt-2xs">
              <Select
                label="Primary region"
                size="sm"
                value={region}
                onValueChange={(key) => {
                  if (key) setRegion(key)
                }}
              >
                <SelectItem id="us-east-1">us-east-1 (N. Virginia)</SelectItem>
                <SelectItem id="eu-west-1">eu-west-1 (Ireland)</SelectItem>
                <SelectItem id="ap-northeast-1">ap-northeast-1 (Tokyo)</SelectItem>
              </Select>

              <div className="flex items-center justify-between gap-sm">
                <span className="text-label-sm text-fg">Compute tier</span>
                <ToggleButtonGroup
                  selectionMode="single"
                  disallowEmptySelection
                  value={[tier]}
                  onValueChange={(keys) => {
                    const next = keys[0] as 'standard' | 'dedicated' | undefined
                    if (next) setTier(next)
                  }}
                >
                  <ToggleButton id="standard" size="xs">Standard</ToggleButton>
                  <ToggleButton id="dedicated" size="xs">Dedicated</ToggleButton>
                </ToggleButtonGroup>
              </div>
            </div>
          </TabPanel>

          <TabPanel id="limits">
            <div className="flex flex-col gap-sm pt-2xs">
              <Slider
                label="Max concurrency"
                size="sm"
                min={16}
                max={256}
                step={16}
                value={concurrency}
                onValueChange={setConcurrency}
              />
              <Switch
                size="sm"
                label="Autoscaling"
                checked={autoScale}
                onCheckedChange={setAutoScale}
              />
            </div>
          </TabPanel>
        </Tabs>
      </PanelBody>
    </Panel>
  )
}

function ReleasePolicyCard({ className }: { className?: string }) {
  const [strategy, setStrategy] = useState('canary')

  return (
    <Panel layer="layer-1" aria-label="Release policy demo" className={className}>
      <DemoHeader title="Release policy" description="How new versions reach production." />

      <PanelBody padding="md">
        <RadioGroup
          aria-label="Rollout strategy"
          value={strategy}
          onValueChange={setStrategy}
        >
          <Radio
            value="canary"
            label="Canary (10% traffic)"
            description="Check error rates before a full rollout."
          />
          <Radio
            value="rolling"
            label="Rolling update"
            description="Replace instances one at a time."
          />
          <Radio
            value="immediate"
            label="Immediate cutover"
            description="Send all traffic to the new version at once."
          />
        </RadioGroup>
      </PanelBody>

      <PanelFooter className="justify-end">
        <Button
          variant="subtle" color="neutral"
          size="sm"
          onClick={() => toast.success('Policy saved', strategy)}
        >
          Save
        </Button>
      </PanelFooter>
    </Panel>
  )
}

function getDocumentTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

export function LandingPage() {
  const navigate = useNavigate()
  const density = usePreviewDensity()
  const [theme, setTheme] = useState<ThemeMode>(getDocumentTheme)
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(null)

  useEffect(() => {
    document.title = 'Pact Design — 高資訊密度設計系統'
  }, [])

  useEffect(() => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    setPortalContainer(host)
    return () => {
      host.remove()
      setPortalContainer(null)
    }
  }, [])

  useEffect(() => {
    portalContainer?.setAttribute('data-density', density)
  }, [portalContainer, density])

  useEffect(() => {
    setTheme(getDocumentTheme())
    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<{ theme?: ThemeMode }>).detail?.theme
      if (next === 'light' || next === 'dark') {
        setTheme(next)
      }
    }
    window.addEventListener('pact:theme-change', onThemeChange)
    return () => window.removeEventListener('pact:theme-change', onThemeChange)
  }, [])

  const wordmarkLogoSrc = `${import.meta.env.BASE_URL}${theme === 'dark' ? 'PD_Logo_text_dark.png' : 'PD_Logo_text_light.png'}`

  return (
    <PactProvider portalContainer={portalContainer}>
      <div
        data-density={density}
        className="w-full flex flex-col gap-2xl px-md sm:px-lg lg:px-xl py-xl lg:py-2xl"
      >
        <div className="w-full max-w-[84rem] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-center">
          <div className="lg:col-span-5 flex flex-col items-start gap-lg max-w-[30rem]">
            <div className="flex flex-col items-start gap-md">
              <img
                src={wordmarkLogoSrc}
                width={268}
                height={47}
                className="h-lg w-auto"
                alt="Pact Design"
              />
              <h1 className="text-display-sm sm:text-display-md text-fg m-none">
                用於高資訊密度介面的設計系統
              </h1>
              <p className="text-body-md text-fg-subtle m-none">
                Pact Design 提供緊湊的元件尺寸、深淺兩種主題，以及支援鍵盤操作的 React 元件，用來建立資料表、管理後台與專業工具。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-xs">
              <Button
                variant="solid"
                color="primary"
                size="md"
                onClick={() => void navigate({ to: '/introduction' })}
              >
                開始使用
                <RiArrowRightLine />
              </Button>
              <Button
                variant="subtle"
                color="neutral"
                size="md"
                onClick={() => void navigate({ to: '/components' })}
              >
                瀏覽元件
              </Button>
            </div>
          </div>

          <div
            aria-label="元件範例"
            className="lg:col-span-7 rounded-sm bg-layer-2 p-xs shadow-elevation-sm grid grid-cols-1 md:grid-cols-2 gap-xs"
          >
            <div className="flex flex-col gap-xs min-w-0">
              <TeamMembersCard />
              <NotificationsCard />
              <ServicesTableCard className="flex-1" />
            </div>

            <div className="flex flex-col gap-xs min-w-0">
              <SignInCard />
              <ClusterConfigCard />
              <ReleasePolicyCard className="flex-1" />
            </div>
          </div>
        </div>

        <section className="w-full flex flex-col gap-md pb-2xl" aria-labelledby="bom-demo-heading">
          <div className="flex flex-col gap-3xs">
            <h2 id="bom-demo-heading" className="text-heading-md text-fg m-none">範例：BOM 管理</h2>
            <p className="text-body-sm text-fg-subtle m-none">
              以 Pact Design 元件組成的料件清單管理介面，可以直接操作。
            </p>
          </div>
          <BomDashboard />
        </section>
      </div>
    </PactProvider>
  )
}

export default LandingPage
