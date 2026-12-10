import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  Button,
  Checkbox,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  Pagination,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
  Separator,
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
import { StatusPill } from '../ui/StatusPill'
import { BomDashboard } from './bom/BomDashboard'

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

const ROLE_TONE: Record<TeamMember['role'], 'info' | 'default'> = {
  Admin: 'info',
  Editor: 'default',
  Viewer: 'default'
}

const STATUS_TONE: Record<ServiceItem['status'], 'success' | 'warning' | 'default'> = {
  Active: 'success',
  Degraded: 'warning',
  Paused: 'default'
}

const CARD_CLASS = 'flex flex-col gap-md p-md rounded-sm bg-subtle border border-default'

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
    <section aria-label="Workspace members demo" className={CARD_CLASS}>
      <div className="flex flex-col gap-3xs">
        <div className="flex items-center justify-between gap-xs">
          <h2 className="text-heading-xs text-fg m-none">Workspace Members</h2>
          <span className="text-mono-xs text-fg-subtle tabular-nums">{members.length}</span>
        </div>
        <p className="text-caption-md text-fg-subtle m-none">
          Invite collaborators and manage workspace roles.
        </p>
      </div>

      <div className="flex items-start gap-xs">
        <div className="flex-1 min-w-0">
          <TextField
            aria-label="Invite email address"
            size="sm"
            placeholder="name@workspace.dev"
            value={inviteEmail}
            onChange={setInviteEmail}
          />
        </div>
        <Button variant="solid" color="primary" size="sm" onPress={handleInvite}>
          Invite
        </Button>
      </div>

      <ul className="flex flex-col list-none m-none p-none divide-y divide-subtle">
        {members.slice(0, 4).map((member) => (
          <li key={member.id} className="flex items-center justify-between gap-sm py-xs first:pt-none last:pb-none">
            <div className="flex flex-col min-w-0">
              <span className="text-label-sm font-medium text-fg truncate">{member.name}</span>
              <span className="text-mono-xs text-fg-subtle truncate">{member.email}</span>
            </div>

            <div className="flex items-center gap-xs shrink-0">
              <StatusPill size="xs" tone={ROLE_TONE[member.role]}>
                {member.role}
              </StatusPill>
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
                    <MenuItem id="Admin">Set as Admin</MenuItem>
                    <MenuItem id="Editor">Set as Editor</MenuItem>
                    <MenuItem id="Viewer">Set as Viewer</MenuItem>
                    <MenuItem id="remove" color="danger">Remove</MenuItem>
                  </MenuList>
                </MenuPopover>
              </Menu>
            </div>
          </li>
        ))}
      </ul>
    </section>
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
      desc: 'Token revocations and access changes.',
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
    <section aria-label="Notifications demo" className={CARD_CLASS}>
      <div className="flex flex-col gap-3xs">
        <h2 className="text-heading-xs text-fg m-none">Notifications</h2>
        <p className="text-caption-md text-fg-subtle m-none">
          Configure alert delivery per event category.
        </p>
      </div>

      <div className="flex flex-col gap-sm">
        {rows.map((row, idx) => (
          <div key={row.title} className="flex flex-col gap-sm">
            {idx > 0 && <Separator />}
            <div className="flex items-start justify-between gap-md">
              <div className="flex flex-col gap-3xs min-w-0">
                <span className="text-label-sm font-medium text-fg">{row.title}</span>
                <span className="text-caption-sm text-fg-subtle">{row.desc}</span>
              </div>
              <div className="flex flex-col gap-2xs shrink-0">
                <Switch
                  size="sm"
                  label="In-app"
                  checked={channels[row.inAppKey]}
                  onCheckedChange={(val) => setChannels((prev) => ({ ...prev, [row.inAppKey]: val }))}
                />
                <Switch
                  size="sm"
                  label="Email"
                  checked={channels[row.emailKey]}
                  onCheckedChange={(val) => setChannels((prev) => ({ ...prev, [row.emailKey]: val }))}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function ServicesTableCard() {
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
      renderCell: (row) => <StatusPill size="xs" tone={STATUS_TONE[row.status]}>{row.status}</StatusPill>
    }
  ], [])

  return (
    <section aria-label="Services table demo" className={CARD_CLASS}>
      <div className="flex items-center justify-between gap-xs">
        <div className="flex flex-col gap-3xs">
          <h2 className="text-heading-xs text-fg m-none">Active Services</h2>
          <p className="text-caption-sm text-fg-subtle m-none">
            Sortable density table paired with compact pagination.
          </p>
        </div>
        <span className="text-mono-xs text-fg-subtle tabular-nums">{SERVICES_DATA.length} nodes</span>
      </div>

      <Table
        aria-label="Active services"
        size="sm"
        bordered
        striped
        sortDescriptor={sortDescriptor}
        onSortChange={(next) => {
          setSortDescriptor(next)
          setPage(1)
        }}
        columns={columns}
        items={pageRows}
      />

      <div className="flex items-center justify-between gap-xs">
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
      </div>
    </section>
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
    toast.success('Signed in', `Session initialized for ${email.trim()}.`)
  }

  return (
    <section aria-label="Sign in demo" className={CARD_CLASS}>
      <div className="flex flex-col gap-3xs">
        <h2 className="text-heading-xs text-fg m-none">Sign in</h2>
        <p className="text-caption-md text-fg-subtle m-none">
          Access your workspace environment.
        </p>
      </div>

      <div className="flex flex-col gap-sm">
        <TextField
          label="Email address"
          size="sm"
          type="email"
          value={email}
          onChange={setEmail}
        />
        <TextField
          label="Password"
          size="sm"
          type="password"
          value={password}
          onChange={setPassword}
        />
        <Checkbox
          label="Keep session active for 30 days"
          checked={remember}
          onCheckedChange={setRemember}
        />
      </div>

      <div className="flex items-center justify-end gap-xs pt-2xs">
        <Button
          variant="subtle" color="neutral"
          size="sm"
          onPress={() => {
            setEmail('')
            setPassword('')
            setRemember(false)
          }}
        >
          Reset
        </Button>
        <Button variant="solid" color="primary" size="sm" onPress={handleSubmit}>
          Sign in
        </Button>
      </div>
    </section>
  )
}

function ClusterConfigCard() {
  const [region, setRegion] = useState('ap-northeast-1')
  const [tier, setTier] = useState<'standard' | 'dedicated'>('standard')
  const [concurrency, setConcurrency] = useState(64)
  const [autoScale, setAutoScale] = useState(true)

  return (
    <section aria-label="Cluster configuration demo" className={CARD_CLASS}>
      <div className="flex items-center justify-between gap-xs">
        <div className="flex flex-col gap-3xs">
          <h2 className="text-heading-xs text-fg m-none">Cluster Config</h2>
          <p className="text-caption-sm text-fg-subtle m-none">
            Runtime routing and concurrency thresholds.
          </p>
        </div>
        <StatusPill size="xs" tone="success">Healthy</StatusPill>
      </div>

      <Tabs variant="segmented" defaultSelectedKey="runtime">
        <TabList aria-label="Cluster configuration sections">
          <Tab id="runtime">Runtime</Tab>
          <Tab id="limits">Limits</Tab>
        </TabList>

        <TabPanel id="runtime">
          <div className="flex flex-col gap-sm pt-2xs">
            <Select
              label="Primary region"
              size="sm"
              selectedKey={region}
              onSelectionChange={(key) => setRegion(String(key))}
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
                selectedKeys={[tier]}
                onSelectionChange={(keys) => {
                  const next = [...keys][0] as 'standard' | 'dedicated' | undefined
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
              minValue={16}
              maxValue={256}
              step={16}
              value={concurrency}
              onChange={(val) => setConcurrency(typeof val === 'number' ? val : val[0])}
            />
            <Switch
              size="sm"
              label="Automatic horizontal scaling"
              checked={autoScale}
              onCheckedChange={setAutoScale}
            />
          </div>
        </TabPanel>
      </Tabs>
    </section>
  )
}

function ReleasePolicyCard() {
  const [strategy, setStrategy] = useState('canary')

  return (
    <section aria-label="Release policy demo" className={CARD_CLASS}>
      <div className="flex flex-col gap-3xs">
        <h2 className="text-heading-xs text-fg m-none">Release Policy</h2>
        <p className="text-caption-md text-fg-subtle m-none">
          Select rollout behavior for production deployments.
        </p>
      </div>

      <RadioGroup
        aria-label="Rollout strategy"
        value={strategy}
        onChange={setStrategy}
      >
        <Radio
          value="canary"
          label="Canary (10% traffic)"
          description="Verify error rates before full promotion."
        />
        <Radio
          value="rolling"
          label="Rolling update"
          description="Replace instances sequentially with zero downtime."
        />
        <Radio
          value="immediate"
          label="Immediate cutover"
          description="Route all traffic to the new revision at once."
        />
      </RadioGroup>

      <div className="flex items-center justify-between gap-sm pt-2xs border-t border-subtle">
        <span className="text-mono-xs text-fg-subtle">
          Mode: <span className="text-fg">{strategy}</span>
        </span>
        <Button
          variant="subtle" color="neutral"
          size="sm"
          onPress={() => toast.info('Policy applied', `Deployment strategy set to ${strategy}.`)}
        >
          Apply policy
        </Button>
      </div>
    </section>
  )
}

function getDocumentTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light'
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

export function LandingPage() {
  const navigate = useNavigate()
  const [theme, setTheme] = useState<ThemeMode>(getDocumentTheme)

  useEffect(() => {
    document.title = 'Pact Design — 高資訊密度設計系統'
  }, [])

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
    <div className="w-full flex flex-col gap-3xl px-md sm:px-lg lg:px-xl py-xl lg:py-2xl">
      <div className="w-full max-w-[84rem] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-center">
        {/* Left: Restrained, functional Hero */}
        <div className="lg:col-span-5 flex flex-col items-start gap-lg max-w-[28rem]">
          <div className="flex flex-col items-start gap-md">
            <img
              src={wordmarkLogoSrc}
              width={268}
              height={47}
              className="h-lg w-auto"
              alt="Pact Design"
            />
            <h1 className="text-display-sm sm:text-display-md text-fg m-none">
              為高密度介面與資訊打造的設計系統
            </h1>
            <p className="text-body-md text-fg-subtle m-none">
              Pact Design 是專為專業工具與資料密集型工作區設計的領域中立系統。透過精準感知對比、緊湊控制項比例與無障礙互動基礎，移除多餘裝飾，讓介面回歸效率與秩序。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-xs">
            <Button
              variant="solid"
              color="primary"
              size="md"
              onPress={() => void navigate({ to: '/introduction' })}
            >
              開始使用
              <RiArrowRightLine />
            </Button>
          </div>
        </div>

        {/* Right: Interactive live component showcase */}
        <div
          aria-label="互動元件展示"
          className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-sm items-start"
        >
          <div className="flex flex-col gap-sm min-w-0">
            <TeamMembersCard />
            <NotificationsCard />
            <ServicesTableCard />
          </div>

          <div className="flex flex-col gap-sm min-w-0">
            <SignInCard />
            <ClusterConfigCard />
            <ReleasePolicyCard />
          </div>
        </div>
      </div>

      <Separator />

      <div className="w-full mx-auto flex flex-col gap-2xl pb-2xl">
        <BomDashboard />
      </div>
    </div>
  )
}

export default LandingPage
