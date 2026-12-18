import { useMemo, useState } from 'react'
import { parseDate, type CalendarDate } from '@internationalized/date'
import { usePreviewDensity } from '../../utils/preview-density'
import { usePreviewDirection } from '../../utils/preview-direction'
import {
  Alert,
  Autocomplete,
  AutocompleteItem,
  Badge,
  Breadcrumbs,
  Button,
  Checkbox,
  CheckboxGroup,
  Chip,
  ComboBox,
  ComboBoxItem,
  DateField,
  DatePicker,
  Disclosure,
  DisclosureGroup,
  FileTrigger,
  Form,
  FormActions,
  FormSection,
  ListBox,
  ListBoxItem,
  Menu,
  Modal,
  Pagination,
  Panel,
  PanelBody,
  PanelFooter,
  PanelGroup,
  PanelHeader,
  PanelResizeHandle,
  Popover,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
  Separator,
  Sheet,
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
  Tooltip,
  TooltipTrigger,
  Tree,
  TreeItem,
  TreeItemContent,
  Virtualizer,
  toast,
  type MenuItemData,
  type TableColumnDef,
  type TableProps,
  type TableSize
} from '@pact-design/react'
import {
  RiAddLine,
  RiCodeSSlashLine,
  RiComputerLine,
  RiGithubFill,
  RiMailLine,
  RiMoonLine,
  RiNotification3Line,
  RiSettings3Line,
  RiSunLine
} from '@remixicon/react'

interface CheckOptionsState {
  compact: boolean
  apca: boolean
  tokens: boolean
  disabledChecked: boolean
}

interface CityOption {
  id: string
  name: string
}

interface PlaygroundTableRow {
  id: string
  service: string
  region: string
  latencyMs: number
  status: 'Active' | 'Degraded' | 'Paused'
}

type PlaygroundSortDescriptor = NonNullable<TableProps['sortDescriptor']>

const TABLE_STATUS_COLOR: Record<PlaygroundTableRow['status'], 'success' | 'warning' | 'neutral'> = {
  Active: 'success',
  Degraded: 'warning',
  Paused: 'neutral'
}

function createPlaygroundRows(count: number): PlaygroundTableRow[] {
  const services = ['Auth', 'Billing', 'Cache', 'Edge', 'Events', 'Metrics', 'Queue', 'Search', 'Storage', 'Webhooks']
  const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'eu-central-1', 'ap-northeast-1']
  const statuses: PlaygroundTableRow['status'][] = ['Active', 'Active', 'Active', 'Degraded', 'Paused']

  return Array.from({ length: count }, (_, index) => ({
    id: `REC-${String(index + 1).padStart(4, '0')}`,
    service: `${services[index % services.length]} Worker ${index + 1}`,
    region: regions[index % regions.length],
    latencyMs: 14 + ((index * 19) % 135),
    status: statuses[index % statuses.length]
  }))
}

export function ComponentPlayground() {
  const density = usePreviewDensity()
  const direction = usePreviewDirection()
  const [lastAction, setLastAction] = useState<string>('Ready — interact with any Pact Design control below')
  const [checks, setChecks] = useState<CheckOptionsState>({
    compact: true,
    apca: true,
    tokens: false,
    disabledChecked: true
  })
  const [switchState, setSwitchState] = useState<boolean>(true)
  const [toggleState, setToggleState] = useState<boolean>(false)
  const [textValue, setTextValue] = useState<string>('Pact Design System')
  const [dateValue, setDateValue] = useState<CalendarDate>(() => parseDate('2026-11-13'))
  const [selectedCity, setSelectedCity] = useState<string>('taipei')
  const [selectedRole, setSelectedRole] = useState<string>('admin')
  const [radioTier, setRadioTier] = useState<string>('system')
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [tableSize, setTableSize] = useState<TableSize>('md')
  const [tableVirtual, setTableVirtual] = useState<boolean>(false)
  const [tableStriped, setTableStriped] = useState<boolean>(false)
  const [tableResizable, setTableResizable] = useState<boolean>(false)
  const [tablePage, setTablePage] = useState<number>(1)
  const [tableSort, setTableSort] = useState<PlaygroundSortDescriptor>({
    column: 'latencyMs',
    direction: 'ascending'
  })
  const [paginationDemoPage, setPaginationDemoPage] = useState<number>(4)

  const allTableRows = useMemo(() => createPlaygroundRows(500), [])
  const virtualListItems = useMemo(
    () => Array.from({ length: 1000 }, (_, index) => ({
      id: `v-item-${index + 1}`,
      label: `Token Entry ${String(index + 1).padStart(4, '0')}`
    })),
    []
  )

  const sortedTableRows = useMemo(() => {
    const source = tableVirtual ? allTableRows : allTableRows.slice(0, 48)
    const col = tableSort.column as keyof PlaygroundTableRow | undefined
    if (!col) return source

    return [...source].sort((a, b) => {
      const first = a[col]
      const second = b[col]
      const cmp = typeof first === 'number' && typeof second === 'number'
        ? first - second
        : String(first).localeCompare(String(second))
      return tableSort.direction === 'descending' ? -cmp : cmp
    })
  }, [allTableRows, tableSort, tableVirtual])

  const tablePageSize = 6
  const totalTablePages = Math.ceil(sortedTableRows.length / tablePageSize)
  const displayedTableRows = useMemo(() => {
    if (tableVirtual) return sortedTableRows
    const start = (tablePage - 1) * tablePageSize
    return sortedTableRows.slice(start, start + tablePageSize)
  }, [sortedTableRows, tablePage, tableVirtual])

  const tableColumns: TableColumnDef<PlaygroundTableRow>[] = useMemo(() => [
    { id: 'id', header: 'ID', isRowHeader: true, allowsSorting: true, width: 112, minWidth: 96 },
    { id: 'service', header: 'Service', allowsSorting: true, minWidth: 140 },
    { id: 'region', header: 'Region', allowsSorting: true, width: 140, minWidth: 110 },
    {
      id: 'latencyMs',
      header: 'Latency',
      align: 'end',
      allowsSorting: true,
      width: 104,
      minWidth: 88,
      renderCell: (row) => <span className="tabular-nums">{row.latencyMs} ms</span>
    },
    {
      id: 'status',
      header: 'Status',
      allowsSorting: true,
      width: 112,
      minWidth: 92,
      renderCell: (row) => <Chip size="xs" color={TABLE_STATUS_COLOR[row.status]}>{row.status}</Chip>
    }
  ], [])

  const cities: CityOption[] = [
    { id: 'taipei', name: 'Taipei (TPE)' },
    { id: 'tokyo', name: 'Tokyo (TYO)' },
    { id: 'london', name: 'London (LON)' },
    { id: 'sf', name: 'San Francisco (SFO)' },
    { id: 'berlin', name: 'Berlin (BER)' }
  ]

  const menuItems: MenuItemData[] = [
    {
      type: 'group',
      label: 'Token Operations',
      items: [
        { label: 'Inspect CSS Variables', shortcut: '⌘I', onClick: () => setLastAction('Menu: Inspect CSS Variables') },
        { label: 'Copy UnoCSS Class', shortcut: '⌘C', onClick: () => setLastAction('Menu: Copy UnoCSS Class') },
        { label: 'Export DTCG JSON', shortcut: '⇧⌘E', onClick: () => setLastAction('Menu: Export DTCG JSON') }
      ]
    },
    { type: 'separator' },
    { label: 'Sync Component Tier (WIP)', disabled: true },
    { type: 'separator' },
    {
      label: 'Reset Playground State',
      color: 'danger',
      shortcut: '⌘⌫',
      onClick: () => {
        setChecks({ compact: true, apca: true, tokens: false, disabledChecked: true })
        setSwitchState(true)
        setToggleState(false)
        setTextValue('Pact Design System')
        setDateValue(parseDate('2026-11-13'))
        setSelectedCity('taipei')
        setTableSize('md')
        setTableVirtual(false)
        setTableStriped(false)
        setTableResizable(false)
        setTablePage(1)
        setPaginationDemoPage(4)
        setLastAction('Menu: Reset Playground State')
      }
    }
  ]

  return (
    <div
      data-component-preview=""
      data-density={density}
      dir={direction}
      className="flex flex-col gap-xl"
    >
      {/* Live status bar */}
      <div className="flex flex-wrap items-center justify-between gap-xs px-sm sm:px-md py-xs sm:py-sm rounded-sm bg-layer-2 border border-subtle sticky top-0 z-docked shadow-elevation-xs">
        <span className="text-caption-md font-medium text-fg-muted shrink-0">Event Log</span>
        <code className="text-mono-xs text-fg-primary truncate max-w-full">{lastAction}</code>
      </div>

      {/* 1. Button Showcase */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Button</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Semantic action buttons with T-shirt control heights (`xs` to `xl`) and focus rings.
          </p>
        </div>

        <div className="flex flex-col gap-sm">
          <span className="text-caption-sm text-fg-subtle font-medium">Variants & Colors (size=&quot;md&quot;)</span>
          <div className="flex flex-wrap items-center gap-sm">
            <Button variant="solid" color="primary" onClick={() => setLastAction('Clicked Solid Primary Button')}>
              Solid Primary
            </Button>
            <Button variant="subtle" color="neutral" onClick={() => setLastAction('Clicked Subtle Neutral Button')}>
              Subtle Neutral
            </Button>
            <Button variant="outline" color="primary" onClick={() => setLastAction('Clicked Outline Primary Button')}>
              Outline Primary
            </Button>
            <Button variant="ghost" color="neutral" onClick={() => setLastAction('Clicked Ghost Neutral Button')}>
              Ghost Neutral
            </Button>
            <Button variant="link" color="primary" onClick={() => setLastAction('Clicked Link Button')}>
              Link
            </Button>
            <Button variant="solid" color="danger" onClick={() => setLastAction('Clicked Danger Button')}>
              Danger
            </Button>
            <Button variant="ghost" color="danger" onClick={() => setLastAction('Clicked Ghost Danger Button')}>
              Ghost Danger
            </Button>
            <Button color="primary" disabled>
              Disabled
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-sm pt-xs border-t border-subtle">
          <span className="text-caption-sm text-fg-subtle font-medium">Icon & Link Buttons</span>
          <div className="flex flex-wrap items-center gap-sm">
            <Button color="primary" onClick={() => setLastAction('Clicked Icon + Label Button')}>
              <RiAddLine />
              Create Token
            </Button>
            <TooltipTrigger>
              <Button
                variant="subtle"
                color="neutral"
                size="sm"
                icon
                aria-label="Settings"
                onClick={() => setLastAction('Clicked Icon Button (sm)')}
              >
                <RiSettings3Line />
              </Button>
              <Tooltip>Settings</Tooltip>
            </TooltipTrigger>
            <TooltipTrigger>
              <Button
                variant="ghost"
                color="neutral"
                size="sm"
                icon
                href="https://github.com/CodeSH85/Pact-UI"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
              >
                <RiGithubFill />
              </Button>
              <Tooltip>Open GitHub Repository</Tooltip>
            </TooltipTrigger>
          </div>
        </div>

        <div className="flex flex-col gap-sm pt-xs border-t border-subtle">
          <span className="text-caption-sm text-fg-subtle font-medium">Control Height Scale (xs: 24px · sm: 28px · md: 32px · lg: 36px · xl: 40px)</span>
          <div className="flex flex-wrap items-end gap-sm">
            <Button variant="subtle" color="neutral" size="xs" onClick={() => setLastAction('Size: xs (24px)')}>
              Control XS
            </Button>
            <Button variant="subtle" color="neutral" size="sm" onClick={() => setLastAction('Size: sm (28px)')}>
              Control SM
            </Button>
            <Button variant="subtle" color="neutral" size="md" onClick={() => setLastAction('Size: md (32px)')}>
              Control MD
            </Button>
            <Button variant="subtle" color="neutral" size="lg" onClick={() => setLastAction('Size: lg (36px)')}>
              Control LG
            </Button>
            <Button variant="subtle" color="neutral" size="xl" onClick={() => setLastAction('Size: xl (40px)')}>
              Control XL
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-sm pt-xs border-t border-subtle">
          <span className="text-caption-sm text-fg-subtle font-medium">Radius Overrides (data-radius)</span>
          <div className="flex flex-wrap items-center gap-sm">
            {(['none', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', 'full'] as const).map((radius) => (
              <Button
                key={radius}
                variant="subtle"
                color="neutral"
                size="sm"
                radius={radius}
                onClick={() => setLastAction(`Radius: ${radius}`)}
              >
                {radius}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. ToggleButton & ToggleButtonGroup */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">ToggleButton & ToggleButtonGroup</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Two-state toggle buttons with active surface layers and segmented button groups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-lg">
          <ToggleButton
            pressed={toggleState}
            onPressedChange={(selected) => {
              setToggleState(selected)
              setLastAction(`ToggleButton: ${selected ? 'Selected' : 'Unselected'}`)
            }}
          >
            Pin Panel ({toggleState ? 'Pinned' : 'Unpinned'})
          </ToggleButton>

          <ToggleButtonGroup selectionMode="single" defaultValue={['grid']}>
            <ToggleButton id="list" size="sm" onClick={() => setLastAction('View: List')}>
              List View
            </ToggleButton>
            <ToggleButton id="grid" size="sm" onClick={() => setLastAction('View: Grid')}>
              Grid View
            </ToggleButton>
            <ToggleButton id="table" size="sm" onClick={() => setLastAction('View: Table')}>
              Table View
            </ToggleButton>
          </ToggleButtonGroup>

          <TooltipTrigger>
            <ToggleButton
              variant="ghost"
              size="sm"
              icon
              aria-label="Toggle Code"
              onPressedChange={(selected) => setLastAction(`Icon ToggleButton: ${selected ? 'On' : 'Off'}`)}
            >
              <RiCodeSSlashLine />
            </ToggleButton>
            <Tooltip>Toggle Code</Tooltip>
          </TooltipTrigger>
        </div>
      </section>

      {/* 2b. Badge & Slider Showcase */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-md">
        <div className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
          <div className="flex flex-col gap-2xs">
            <h2 className="text-heading-sm text-fg">Badge</h2>
            <p className="text-body-sm text-fg-subtle m-0">
              Anchored count and dot indicators mounted on buttons and icons with semantic tones and placements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3xl gap-y-xl py-xs">
            <Badge content={4} color="primary">
              <Button variant="subtle" color="neutral" size="sm">Inbox</Button>
            </Badge>
            <Badge content={128} max={99} color="danger">
              <Button variant="subtle" color="neutral" size="sm" icon aria-label="128 unread messages">
                <RiMailLine />
              </Button>
            </Badge>
            <Badge dot color="danger">
              <Button variant="subtle" color="neutral" size="sm" icon aria-label="Notifications">
                <RiNotification3Line />
              </Button>
            </Badge>
            <Badge content="New" color="info">
              <Button variant="subtle" color="neutral" size="sm">Releases</Button>
            </Badge>
            <Badge dot color="success" placement="bottom-end" overlap="circular">
              <Button variant="subtle" color="neutral" size="sm" radius="full" icon aria-label="Active">
                <RiSettings3Line />
              </Button>
            </Badge>
          </div>
        </div>

        <div className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
          <div className="flex flex-col gap-2xs">
            <h2 className="text-heading-sm text-fg">Slider</h2>
            <p className="text-body-sm text-fg-subtle m-0">
              Accessible continuous, range, and zero-offset sliders built on @pact-design/core.
            </p>
          </div>

          <div className="flex flex-col gap-md">
            <Slider
              label="Opacity"
              showValue
              defaultValue={65}
              onValueCommit={(v) => setLastAction(`Slider Opacity: ${v}`)}
            />
            <Slider
              size="sm"
              label="Hue Offset"
              showValue
              fillOffset={0}
              min={-60}
              max={60}
              defaultValue={15}
              onValueCommit={(v) => setLastAction(`Slider Hue Offset: ${v}`)}
            />
          </div>
        </div>
      </section>

      {/* 3. Checkbox & Switch Showcase */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-md">
        <div className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
          <div className="flex flex-col gap-2xs">
            <h2 className="text-heading-sm text-fg">Checkbox</h2>
            <p className="text-body-sm text-fg-subtle m-0">
              Compact checkbox with Remix icons for checked & indeterminate states.
            </p>
          </div>

          <CheckboxGroup label="UI Density Options" description="Select dense configuration options">
            <Checkbox
              checked={checks.compact}
              onCheckedChange={(val) => {
                setChecks((prev) => ({ ...prev, compact: val }))
                setLastAction(`Checkbox Compact: ${val ? 'Checked' : 'Unchecked'}`)
              }}
              label="Enable compact layout"
              description="Uses 4px base grid and 28px–32px control heights."
            />
            <Checkbox
              checked={checks.apca}
              onCheckedChange={(val) => {
                setChecks((prev) => ({ ...prev, apca: val }))
                setLastAction(`Checkbox APCA: ${val ? 'Checked' : 'Unchecked'}`)
              }}
              label="Enforce APCA contrast guard"
              description="Guarantees |Lc| >= 60 contrast compliance."
            />
            <Checkbox
              disabled
              checked={checks.disabledChecked}
              label="Disabled selected option"
            />
          </CheckboxGroup>
        </div>

        <div className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
          <div className="flex flex-col gap-2xs">
            <h2 className="text-heading-sm text-fg">Switch</h2>
            <p className="text-body-sm text-fg-subtle m-0">
              Pill toggle track with functional duration-normal motion curve.
            </p>
          </div>

          <div className="flex flex-col gap-md">
            <Switch
              size="md"
              checked={switchState}
              onCheckedChange={(val) => {
                setSwitchState(val)
                setLastAction(`Switch (md): ${val ? 'On' : 'Off'}`)
              }}
              label="Realtime Token Telemetry"
              description="Streams token updates to live preview panes."
            />

            <Switch
              size="sm"
              defaultChecked={false}
              onCheckedChange={(val) => setLastAction(`Switch (sm): ${val ? 'On' : 'Off'}`)}
              label="Compact Switch (size=sm)"
            />

            <Switch
              disabled
              defaultChecked
              label="Disabled active switch"
            />
          </div>
        </div>
      </section>

      {/* 3b. RadioGroup & Separator */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-md">
        <div className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
          <div className="flex flex-col gap-2xs">
            <h2 className="text-heading-sm text-fg">Radio & RadioGroup</h2>
            <p className="text-body-sm text-fg-subtle m-0">
              Mutually exclusive radio options with labels, descriptions, and keyboard navigation.
            </p>
          </div>

          <RadioGroup
            label="Token Tier Scope"
            description="Choose which token layer to inspect"
            value={radioTier}
            onValueChange={(val) => {
              setRadioTier(val)
              setLastAction(`RadioGroup: ${val}`)
            }}
          >
            <Radio
              value="global"
              label="Global Primitives"
              description="Raw OKLCH palettes, dimensions, and motion curves."
            />
            <Radio
              value="system"
              label="System Semantic"
              description="Theme-aware background, surface, and status roles."
            />
            <Radio
              value="component"
              label="Component Slots"
              description="Scoped button, field, and overlay overrides."
            />
            <Radio value="locked" label="Legacy Tier (Disabled)" disabled />
          </RadioGroup>
        </div>

        <div className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
          <div className="flex flex-col gap-2xs">
            <h2 className="text-heading-sm text-fg">Separator</h2>
            <p className="text-body-sm text-fg-subtle m-0">
              Accessible horizontal and vertical dividers using subtle, default, and strong border tones.
            </p>
          </div>

          <div className="flex flex-col gap-sm">
            <span className="text-caption-sm text-fg-subtle font-medium">Horizontal (subtle · default · strong)</span>
            <Separator emphasis="subtle" />
            <Separator emphasis="default" />
            <Separator emphasis="strong" />
          </div>

          <div className="flex items-center gap-sm h-control-md px-sm rounded-xs bg-layer-1 border border-subtle">
            <span className="text-label-sm text-fg">Tokens</span>
            <Separator orientation="vertical" emphasis="default" />
            <span className="text-label-sm text-fg">Components</span>
            <Separator orientation="vertical" emphasis="default" />
            <span className="text-label-sm text-fg-subtle">Docs</span>
          </div>
        </div>
      </section>

      {/* 4. Menu, Popover & Modal Overlays */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Menu, Popover & Modal Overlays</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Layered floating containers with elevation shadows, backdrop scrims, and keyboard accessibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-md">
          <Menu triggerLabel="Token Menu" items={menuItems} />

          <Menu
            triggerLabel="Theme Icons"
            items={[
              { id: 'light', label: 'Light', icon: <RiSunLine />, onClick: () => setLastAction('Menu Icon: Light') },
              { id: 'dark', label: 'Dark', icon: <RiMoonLine />, onClick: () => setLastAction('Menu Icon: Dark') },
              { id: 'system', label: 'System', icon: <RiComputerLine />, onClick: () => setLastAction('Menu Icon: System') }
            ]}
          />

          <TooltipTrigger delay={150}>
            <Button variant="subtle" color="neutral" size="sm" icon aria-label="Tooltip Demo">
              <RiSettings3Line />
            </Button>
            <Tooltip showArrow>Anchored Tooltip</Tooltip>
          </TooltipTrigger>

          <Popover
            trigger={<Button variant="subtle" color="neutral">Open Popover</Button>}
          >
            <div className="flex flex-col gap-xs p-xs">
              <span className="text-label-sm font-bold text-fg">Floating Inspector</span>
              <p className="text-caption-md text-fg-subtle m-0">
                Pact Design popovers use <code>bg-base</code> and <code>shadow-elevation-lg</code>.
              </p>
            </div>
          </Popover>

          <Modal
            trigger={<Button color="primary">Launch Modal</Button>}
            title="Design System Calibration"
            description="Inspect system tokens and APCA contrast thresholds."
            footer={(
              <>
                <Button variant="ghost" color="neutral" size="sm" onClick={() => setLastAction('Modal Cancel')}>
                  Cancel
                </Button>
                <Button color="primary" size="sm" onClick={() => setLastAction('Modal Confirmed')}>
                  Confirm Changes
                </Button>
              </>
            )}
          >
            <p className="text-body-sm text-fg m-0">
              This modal dialog is rendered in a portal with a themed scrim backdrop and centered <code>bg-base</code> container.
            </p>
          </Modal>

          <Sheet
            trigger={<Button variant="subtle" color="neutral">Open Sheet</Button>}
            position="right"
            size="md"
            title="Token Inspector Sheet"
            description="Edge drawer powered by @pact-design/core Sheet."
            footer={(
              <Button color="primary" size="sm" onClick={() => setLastAction('Sheet Action')}>
                Apply Tokens
              </Button>
            )}
          >
            <p className="text-body-sm text-fg m-0">
              Sheets slide in from any viewport edge (<code>left</code>, <code>right</code>, <code>top</code>, <code>bottom</code>) and support swipe-to-dismiss and Escape key handling.
            </p>
          </Sheet>
        </div>
      </section>

      {/* 5. Disclosure & DisclosureGroup */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Disclosure & DisclosureGroup</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Expandable accordion panels with rotating Remix Icon chevron indicators.
          </p>
        </div>

        <DisclosureGroup iconPosition="start" panelIndent defaultValue={['tokens']}>
          <Disclosure id="tokens" title="1. Design Token Architecture">
            Pact Design organizes tokens into a three-tier hierarchy: Global (raw primitives), System (themeable semantic roles), and Component (scoped slot overrides).
          </Disclosure>
          <Disclosure id="contrast" title="2. Perceptual Contrast Standard">
            Calibrated against the official APCA-W3 algorithm ensuring |Lc| &gt;= 60 for all solid foreground/background pairings.
          </Disclosure>
          <Disclosure id="density" title="3. Information Density">
            Control heights range from 24px (xs) to 40px (xl), optimized for dense dashboards and enterprise data grids.
          </Disclosure>
        </DisclosureGroup>
      </section>

      {/* 5a. Alert */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Alert</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Inline semantic feedback banners with customizable icons, headers, variants, and closable states.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-sm">
          <Alert color="info" title="System Update">
            New runtime version is staged for deployment.
          </Alert>
          <Alert color="success" title="Deployment Complete" closable>
            All edge regions synced with zero dropped requests.
          </Alert>
          <Alert color="warning" variant="outline" title="High Latency">
            Response times exceeded 200ms in ap-northeast-1.
          </Alert>
          <Alert color="danger" variant="solid" title="Authentication Failed" closable>
            API token expired. Rotate credentials to resume sync.
          </Alert>
        </div>
      </section>

      {/* 5b. Tree */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Tree</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Hierarchical tree grid with keyboard arrow navigation, expandable branches, and multi-select checkboxes.
          </p>
        </div>

        <Tree
          aria-label="Token Files"
          selectionMode="multiple"
          defaultExpandedKeys={['tokens', 'system']}
          onValueChange={(keys) => setLastAction(`Tree Selection: ${keys.join(', ') || 'none'}`)}
        >
          <TreeItem id="tokens" textValue="tokens">
            <TreeItemContent>packages/tokens/src</TreeItemContent>
            <TreeItem id="global" textValue="global">
              <TreeItemContent>global</TreeItemContent>
              <TreeItem id="global-color" textValue="color.json">
                <TreeItemContent>color.json</TreeItemContent>
              </TreeItem>
              <TreeItem id="global-spacing" textValue="spacing.json">
                <TreeItemContent>spacing.json</TreeItemContent>
              </TreeItem>
            </TreeItem>
            <TreeItem id="system" textValue="system">
              <TreeItemContent>system</TreeItemContent>
              <TreeItem id="system-light" textValue="color.light.json">
                <TreeItemContent>color.light.json</TreeItemContent>
              </TreeItem>
              <TreeItem id="system-dark" textValue="color.dark.json">
                <TreeItemContent>color.dark.json</TreeItemContent>
              </TreeItem>
            </TreeItem>
          </TreeItem>
        </Tree>
      </section>

      {/* 6. Form Fields: TextField, ComboBox, DateField, DatePicker */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Form Fields (TextField, ComboBox, DateField, DatePicker)</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Input fields built with shared <code>Field</code> primitives (`Label`, `FieldGroup`, `FieldError`, `FieldDescription`).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md">
          <TextField
            label="Workspace Title"
            description="Enter a domain-neutral workspace name"
            value={textValue}
            onValueChange={(val) => {
              setTextValue(val)
              setLastAction(`TextField: ${val}`)
            }}
          />

          <ComboBox
            label="Default Region"
            description="Select application deployment region"
            items={cities}
            value={selectedCity}
            onValueChange={(key) => {
              if (!key) return
              setSelectedCity(key)
              setLastAction(`ComboBox: ${key}`)
            }}
          >
            {(item) => <ComboBoxItem id={item.id}>{item.name}</ComboBoxItem>}
          </ComboBox>

          <DateField
            label="Audit Date"
            description="APCA contrast certification date"
            value={dateValue}
            onValueChange={(val) => {
              if (val) {
                setDateValue(val)
                setLastAction(`DateField: ${val.toString()}`)
              }
            }}
          />

          <DatePicker
            label="Release Date"
            description="Pick a target release date"
            value={dateValue}
            onValueChange={(val) => {
              if (val) {
                setDateValue(val)
                setLastAction(`DatePicker: ${val.toString()}`)
              }
            }}
          />
        </div>
      </section>

      {/* 7. Navigation: Breadcrumbs & Tabs */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Navigation (Breadcrumbs & Tabs)</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Hierarchical path navigation with Breadcrumbs and multi-variant Tabs (`underline`, `segmented`, `pill`).
          </p>
        </div>

        <div className="flex flex-col gap-md">
          <div className="flex flex-col gap-2xs">
            <span className="text-caption-sm text-fg-subtle font-medium">Breadcrumbs</span>
            <Breadcrumbs
              items={[
                { id: 'home', label: 'Home', href: '#' },
                { id: 'components', label: 'Components', href: '#' },
                { id: 'react', label: 'Pact React' }
              ]}
              onItemClick={(key) => setLastAction(`Breadcrumb: ${key}`)}
            />
          </div>

          <div className="flex flex-col gap-sm">
            <span className="text-caption-sm text-fg-subtle font-medium">Tabs (Underline Variant)</span>
            <Tabs defaultValue="tab-tokens">
              <TabList>
                <Tab id="tab-tokens">Design Tokens</Tab>
                <Tab id="tab-components">React Components</Tab>
                <Tab id="tab-accessibility">APCA Calibration</Tab>
              </TabList>
              <TabPanel id="tab-tokens">
                Three-tier architecture: Global, System Semantic, and Component-scoped tokens.
              </TabPanel>
              <TabPanel id="tab-components">
                37 accessible components built on @pact-design/core and Pact Design tokens.
              </TabPanel>
              <TabPanel id="tab-accessibility">
                Calibrated against APCA-W3 for verified perceptual text readability.
              </TabPanel>
            </Tabs>
          </div>

          <div className="flex flex-col gap-sm">
            <span className="text-caption-sm text-fg-subtle font-medium">Tabs (Segmented Variant)</span>
            <Tabs variant="segmented" defaultValue="preview">
              <TabList>
                <Tab id="preview">Interactive Preview</Tab>
                <Tab id="code">TSX Source</Tab>
                <Tab id="props">Component API</Tab>
              </TabList>
              <TabPanel id="preview">Live reactive render playground.</TabPanel>
              <TabPanel id="code">Clean copy-pasteable TSX snippets.</TabPanel>
              <TabPanel id="props">Complete TypeScript props and slot definitions.</TabPanel>
            </Tabs>
          </div>
        </div>
      </section>

      {/* 8. Selection & Search: Select & Autocomplete */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Selection & Filtering (Select & Autocomplete)</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Accessible pickers with single/multi selection and filter-as-you-type search suggestions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
          <Select
            label="Assigned Role"
            description="Choose access level for collaborator"
            value={selectedRole}
            onValueChange={(key) => {
              if (!key) return
              setSelectedRole(key)
              setLastAction(`Select: ${key}`)
            }}
          >
            <SelectItem id="viewer">Viewer (Read-only)</SelectItem>
            <SelectItem id="editor">Editor (Can edit tokens & components)</SelectItem>
            <SelectItem id="admin">Administrator (Full workspace rights)</SelectItem>
          </Select>

          <Autocomplete
            label="Search System Tokens"
            description="Type a token category (e.g. color, elevation, motion)"
            placeholder="Search tokens..."
            listBoxProps={{
              onAction: (key) => setLastAction(`Autocomplete: ${key}`)
            }}
          >
            <AutocompleteItem id="color-primary">color-primary (Brand theme accent)</AutocompleteItem>
            <AutocompleteItem id="color-surface">color-surface (Base UI backgrounds)</AutocompleteItem>
            <AutocompleteItem id="elevation-lg">elevation-lg (Floating popovers & modals)</AutocompleteItem>
            <AutocompleteItem id="motion-fast">motion-fast (Interactive micro-interactions)</AutocompleteItem>
            <AutocompleteItem id="control-md">control-md (32px standard input height)</AutocompleteItem>
          </Autocomplete>
        </div>
      </section>

      {/* 9. Form, FileTrigger & Toast */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Form, FileTrigger & Toast</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Composite form layout with file trigger upload and floating notification toast system.
          </p>
        </div>

        <Form
          onSubmit={(e) => {
            e.preventDefault()
            toast.success('Form Submitted', 'Workspace settings have been updated.')
            setLastAction('Form: Submitted')
          }}
        >
          <FormSection
            title="Artifact Asset Submission"
            description="Upload icon SVG or token bundle specification"
          >
            <div className="flex flex-wrap items-center gap-sm sm:gap-md">
              <FileTrigger
                accept=".json,.svg,.png"
                onFilesChange={(files) => {
                  if (files && files.length > 0) {
                    setSelectedFile(files[0].name)
                    toast.info('File Selected', files[0].name)
                    setLastAction(`FileTrigger: ${files[0].name}`)
                  }
                }}
              />
              <span className="text-caption-md text-fg-subtle">
                {selectedFile ? `Selected: ${selectedFile}` : 'No file chosen yet'}
              </span>
            </div>
          </FormSection>

          <FormActions>
            <Button
              type="button"
              variant="subtle"
              color="neutral"
              onClick={() => {
                setSelectedFile(null)
                setLastAction('Form: Reset')
              }}
            >
              Reset
            </Button>
            <Button type="submit" color="primary">
              Save Changes
            </Button>
          </FormActions>
        </Form>

        <div className="flex flex-col gap-xs pt-sm border-t border-subtle">
          <span className="text-caption-sm text-fg-subtle font-medium">Trigger Toast Notifications</span>
          <div className="flex flex-wrap gap-sm">
            <Button
              variant="subtle"
              color="info"
              onClick={() => toast.info('Information', 'A new token version is available.')}
            >
              Info Toast
            </Button>
            <Button
              variant="subtle"
              color="success"
              onClick={() => toast.success('Saved Successfully', 'Token variables synced.')}
            >
              Success Toast
            </Button>
            <Button
              variant="subtle"
              color="warning"
              onClick={() => toast.warning('Low Contrast Warning', 'Subtle border requires check.')}
            >
              Warning Toast
            </Button>
            <Button
              color="danger"
              onClick={() => toast.danger('Action Failed', 'Could not export DTCG format.')}
            >
              Danger Toast
            </Button>
          </div>
        </div>
      </section>

      {/* 10. Table & Integrated Virtual Scrolling */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Table</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Sortable, selectable, and resizable data table with integrated virtual scrolling and pagination pairing.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-md pb-xs border-b border-subtle">
          <ToggleButtonGroup
            selectionMode="single"
            disallowEmptySelection
            value={[tableSize]}
            onValueChange={(keys) => {
              const next = keys[0] as TableSize | undefined
              if (next) {
                setTableSize(next)
                setLastAction(`Table Size: ${next}`)
              }
            }}
          >
            <ToggleButton id="sm" size="xs">SM</ToggleButton>
            <ToggleButton id="md" size="xs">MD</ToggleButton>
            <ToggleButton id="lg" size="xs">LG</ToggleButton>
          </ToggleButtonGroup>

          <div className="flex flex-wrap items-center gap-md">
            <Switch
              size="sm"
              checked={tableVirtual}
              onCheckedChange={(val) => {
                setTableVirtual(val)
                setTablePage(1)
                setLastAction(`Table Virtual: ${val ? 'On (500 rows)' : 'Off (Paginated)'}`)
              }}
              label="Virtual (500 rows)"
            />
            <Switch
              size="sm"
              checked={tableStriped}
              onCheckedChange={(val) => {
                setTableStriped(val)
                setLastAction(`Table Striped: ${val ? 'On' : 'Off'}`)
              }}
              label="Striped"
            />
            <Switch
              size="sm"
              checked={tableResizable}
              onCheckedChange={(val) => {
                setTableResizable(val)
                setLastAction(`Table Resizable: ${val ? 'On' : 'Off'}`)
              }}
              label="Resizable"
            />
          </div>
        </div>

        <Table
          aria-label="Playground service records"
          size={tableSize}
          striped={tableStriped}
          bordered
          resizable={tableResizable}
          virtual={tableVirtual ? { height: 280 } : false}
          selectionMode="multiple"
          sortDescriptor={tableSort}
          onSortChange={(descriptor) => {
            setTableSort(descriptor)
            setLastAction(`Table Sort: ${String(descriptor.column)} (${descriptor.direction})`)
          }}
          onValueChange={(keys) => {
            setLastAction(`Table Selection: ${keys.length} rows`)
          }}
          columns={tableColumns}
          items={displayedTableRows}
        />

        {!tableVirtual && (
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <span className="text-caption-sm text-fg-subtle tabular-nums">
              Showing {(tablePage - 1) * tablePageSize + 1}–{Math.min(tablePage * tablePageSize, sortedTableRows.length)} of {sortedTableRows.length}
            </span>
            <Pagination
              total={totalTablePages}
              page={tablePage}
              onChange={(nextPage) => {
                setTablePage(nextPage)
                setLastAction(`Table Page: ${nextPage} / ${totalTablePages}`)
              }}
              size="sm"
              showFirstLast
            />
          </div>
        )}
      </section>

      {/* 11. Pagination & Virtualizer */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-md">
        <div className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
          <div className="flex flex-col gap-2xs">
            <h2 className="text-heading-sm text-fg">Pagination</h2>
            <p className="text-body-sm text-fg-subtle m-0">
              Accessible page navigation with default, compact, first/last, and disabled states.
            </p>
          </div>

          <div className="flex flex-col gap-md min-w-0">
            <div className="flex flex-col gap-2xs min-w-0">
              <span className="text-caption-sm text-fg-subtle font-medium">Controlled with First/Last (page {paginationDemoPage} / 16)</span>
              <div className="max-w-full overflow-x-auto">
                <Pagination
                  total={16}
                  page={paginationDemoPage}
                  onChange={(nextPage) => {
                    setPaginationDemoPage(nextPage)
                    setLastAction(`Pagination: Page ${nextPage}`)
                  }}
                  showFirstLast
                />
              </div>
            </div>

            <div className="flex flex-col gap-2xs min-w-0">
              <span className="text-caption-sm text-fg-subtle font-medium">Compact Variant</span>
              <div className="max-w-full overflow-x-auto">
                <Pagination
                  total={16}
                  page={paginationDemoPage}
                  onChange={(nextPage) => {
                    setPaginationDemoPage(nextPage)
                    setLastAction(`Pagination (compact): Page ${nextPage}`)
                  }}
                  variant="compact"
                  showFirstLast
                />
              </div>
            </div>

            <div className="flex flex-col gap-2xs min-w-0">
              <span className="text-caption-sm text-fg-subtle font-medium">Disabled (size=&quot;xs&quot;)</span>
              <div className="max-w-full overflow-x-auto">
                <Pagination total={8} defaultPage={3} size="xs" disabled />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
          <div className="flex flex-col gap-2xs">
            <h2 className="text-heading-sm text-fg">Virtualizer</h2>
            <p className="text-body-sm text-fg-subtle m-0">
              Virtualized ListBox rendering 1,000 items on demand with full keyboard navigation.
            </p>
          </div>

          <Virtualizer
            layout="list"
            layoutOptions={{ rowHeight: 32, padding: 4, gap: 2 }}
          >
            <ListBox
              aria-label="Virtualized playground list"
              surface="bordered"
              selectionMode="single"
              defaultValue={['v-item-1']}
              onValueChange={(keys) => {
                const first = keys[0]
                if (first !== undefined) {
                  setLastAction(`Virtualizer ListBox: ${first}`)
                }
              }}
              items={virtualListItems}
            >
              {(item) => <ListBoxItem id={item.id}>{item.label}</ListBoxItem>}
            </ListBox>
          </Virtualizer>
        </div>
      </section>

      {/* 12. Panel & PanelGroup */}
      <section className="flex flex-col gap-md p-md sm:p-lg rounded-md bg-layer-2 border border-default">
        <div className="flex flex-col gap-2xs">
          <h2 className="text-heading-sm text-fg">Panel &amp; PanelGroup</h2>
          <p className="text-body-sm text-fg-subtle m-0">
            Auto-layered workbench panels with nested horizontal and vertical resizable splits.
          </p>
        </div>

        <div className="h-[260px] w-full">
          <PanelGroup
            orientation="horizontal"
            gap="xs"
            onLayoutChange={(sizes) => {
              setLastAction(`PanelGroup: ${sizes.map((s) => `${Math.round(s)}%`).join(' / ')}`)
            }}
          >
            <Panel defaultSize={28} minSize={18} collapsible header="Outliner" padding="sm">
              <span className="text-body-sm text-fg-muted">Collapsible tree rail</span>
            </Panel>
            <PanelResizeHandle aria-label="Resize playground outliner" />
            <PanelGroup orientation="vertical" gap="xs" defaultSize={72} minSize={40}>
              <Panel defaultSize={64} minSize={30}>
                <PanelHeader>
                  <span>Viewport</span>
                  <span className="text-caption-sm text-fg-subtle">Live</span>
                </PanelHeader>
                <PanelBody padding="sm">
                  <Panel header="Nested Surface" padding="sm">
                    <span className="text-body-sm text-fg-muted">Auto-stepped nested panel</span>
                  </Panel>
                </PanelBody>
                <PanelFooter>
                  <span>Ready</span>
                </PanelFooter>
              </Panel>
              <PanelResizeHandle aria-label="Resize playground viewport" />
              <Panel defaultSize={36} minSize={24} header="Inspector" padding="sm">
                <span className="text-body-sm text-fg-muted">Double-click handles to reset</span>
              </Panel>
            </PanelGroup>
          </PanelGroup>
        </div>
      </section>
    </div>
  )
}

export default ComponentPlayground
