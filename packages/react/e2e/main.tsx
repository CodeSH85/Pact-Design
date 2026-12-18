import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { parseDate } from '@internationalized/date'
import '@pact-design/react/styles.css'
import {
  Autocomplete,
  AutocompleteItem,
  Breadcrumb,
  BreadcrumbLink,
  Breadcrumbs,
  Button,
  Calendar,
  Checkbox,
  CheckboxGroup,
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
  MenuHeader,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuSection,
  MenuTrigger,
  Modal,
  ModalBody,
  ModalContent,
  ModalDialog,
  ModalHeader,
  PactProvider,
  Panel,
  PanelBody,
  PanelFooter,
  PanelGroup,
  PanelHeader,
  PanelResizeHandle,
  Popover,
  Radio,
  RadioGroup,
  SearchField,
  Select,
  SelectItem,
  Separator,
  Sheet,
  Slider,
  Switch,
  Tab,
  Table,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  TextField,
  ToastRegion,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  TooltipTrigger,
  Tree,
  TreeItem,
  TreeItemContent,
  Virtualizer,
  toast,
  toastQueue,
  useFilter,
  type CalendarDate,
  type TableColumnDef
} from '@pact-design/react'

function ButtonFixture() {
  const [clicks, setClicks] = useState(0)
  const [disabledClicks, setDisabledClicks] = useState(0)

  return (
    <main>
      <h1>Button Fixture</h1>
      <Button data-testid="action-btn" onClick={() => setClicks((c) => c + 1)}>
        Increment
      </Button>
      <Button data-testid="disabled-btn" disabled onClick={() => setDisabledClicks((c) => c + 1)}>
        Disabled
      </Button>
      <Button data-testid="link-btn" href="#section-target">
        Enabled Link
      </Button>
      <Button data-testid="disabled-link-btn" href="#blocked" disabled onClick={() => setDisabledClicks((c) => c + 1)}>
        Disabled Link
      </Button>
      <output data-testid="click-count">{clicks}</output>
      <output data-testid="disabled-click-count">{disabledClicks}</output>
      <div id="section-target">Target</div>
    </main>
  )
}

function SeparatorFixture() {
  return (
    <main>
      <h1>Separator Fixture</h1>
      <Separator data-testid="sep-horizontal" />
      <div style={{ display: 'flex', height: 24 }}>
        <span>Left</span>
        <Separator data-testid="sep-vertical" orientation="vertical" emphasis="strong" />
        <span>Right</span>
      </div>
      <Separator data-testid="sep-decorative" decorative />
    </main>
  )
}

function FileTriggerFixture() {
  const [selectedNames, setSelectedNames] = useState<string[]>([])

  return (
    <main>
      <h1>FileTrigger Fixture</h1>
      <FileTrigger
        accept=".txt,.json"
        multiple
        label="Upload Spec"
        onFilesChange={(files) => {
          setSelectedNames(files ? Array.from(files).map((f) => f.name) : [])
        }}
      />
      <output data-testid="selected-files">{selectedNames.join(',')}</output>
    </main>
  )
}

function BreadcrumbsFixture() {
  const [clicked, setClicked] = useState('')

  return (
    <main>
      <h1>Breadcrumbs Fixture</h1>
      <Breadcrumbs
        items={[
          { id: 'home', label: 'Home', href: '#home' },
          { id: 'disabled', label: 'Archived', href: '#archived', disabled: true },
          { id: 'current', label: 'Button' }
        ]}
        onItemClick={setClicked}
      />
      <Breadcrumbs aria-label="Composed Breadcrumb">
        <Breadcrumb id="root">
          <BreadcrumbLink href="#root">Root</BreadcrumbLink>
        </Breadcrumb>
        <Breadcrumb id="leaf">
          <BreadcrumbLink>Leaf</BreadcrumbLink>
        </Breadcrumb>
      </Breadcrumbs>
      <output data-testid="breadcrumb-clicked">{clicked}</output>
    </main>
  )
}

function FieldsAndFormFixture() {
  const [name, setName] = useState('')
  const [query, setQuery] = useState('initial')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [clearedCount, setClearedCount] = useState(0)
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({
    username: 'Username is already taken'
  })
  const [submitted, setSubmitted] = useState(false)

  return (
    <main>
      <h1>Fields and Form Fixture</h1>
      <h2>Profile Form</h2>
      <Form
        validationErrors={serverErrors}
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
        }}
      >
        <FormSection title="Account" description="User credentials">
          <TextField
            name="username"
            label="Username"
            description="Public handle"
            clearable
            value={name}
            onValueChange={setName}
            onClear={() => setClearedCount((c) => c + 1)}
          />
          <SearchField
            name="search"
            label="Filter items"
            value={query}
            onValueChange={setQuery}
            onSubmit={setSubmittedQuery}
            onClear={() => setClearedCount((c) => c + 1)}
          />
        </FormSection>
        <FormActions>
          <Button
            variant="subtle"
            onClick={() => setServerErrors({ username: 'Server rejected handle' })}
          >
            Trigger Server Error
          </Button>
          <Button type="submit" color="primary">
            Submit Form
          </Button>
        </FormActions>
      </Form>
      <output data-testid="submitted-query">{submittedQuery}</output>
      <output data-testid="cleared-count">{clearedCount}</output>
      <output data-testid="form-submitted">{submitted ? 'yes' : 'no'}</output>
    </main>
  )
}

function DisclosureFixture() {
  const [controlledOpen, setControlledOpen] = useState(false)

  return (
    <main>
      <h1>Disclosure Fixture</h1>
      <h2>Accordion Examples</h2>
      <Disclosure
        id="standalone"
        title="Standalone Section"
        open={controlledOpen}
        onOpenChange={setControlledOpen}
      >
        Standalone content body
      </Disclosure>

      <DisclosureGroup defaultValue={['first']} data-testid="single-group">
        <Disclosure id="first" title="First Item">First panel body</Disclosure>
        <Disclosure id="second" title="Second Item">Second panel body</Disclosure>
        <Disclosure id="third" title="Disabled Item" disabled>Disabled panel body</Disclosure>
      </DisclosureGroup>

      <DisclosureGroup multiple defaultValue={['m1']} data-testid="multi-group">
        <Disclosure id="m1" title="Multi One">Multi panel 1</Disclosure>
        <Disclosure id="m2" title="Multi Two">Multi panel 2</Disclosure>
      </DisclosureGroup>
    </main>
  )
}

function OverlayInteropFixture() {
  return (
    <main>
      <h1>Overlay Interop Fixture</h1>
      <Modal
        trigger={<Button data-testid="modal-trigger">Open Modal</Button>}
        title="Confirm Action"
        description="Modal triggered by core-powered Button"
      >
        <p>Modal body text</p>
      </Modal>
      <Popover trigger={<Button data-testid="popover-trigger">Open Popover</Button>}>
        <p>Popover body text</p>
      </Popover>
      <TooltipTrigger delay={0} closeDelay={0}>
        <Button data-testid="tooltip-trigger">Hover Tooltip</Button>
        <Tooltip>Tooltip text</Tooltip>
      </TooltipTrigger>
    </main>
  )
}

function SelectionControlsFixture() {
  const [groupVal, setGroupVal] = useState<string[]>(['a'])
  const [radioVal, setRadioVal] = useState('canary')
  const [switchOn, setSwitchOn] = useState(false)

  return (
    <main>
      <h1>Selection Controls Fixture</h1>
      <Checkbox label="Mixed option" indeterminate />
      <CheckboxGroup label="Permissions" value={groupVal} onValueChange={setGroupVal}>
        <Checkbox value="a" label="Read" />
        <Checkbox value="b" label="Write" />
        <Checkbox value="c" label="Admin" disabled />
      </CheckboxGroup>
      <output data-testid="checkbox-group-val">{groupVal.join(',')}</output>

      <RadioGroup label="Deployment" value={radioVal} onValueChange={setRadioVal}>
        <Radio value="canary" label="Canary" />
        <Radio value="rolling" label="Rolling" />
        <Radio value="locked" label="Locked" disabled />
      </RadioGroup>
      <output data-testid="radio-group-val">{radioVal}</output>

      <Switch label="Enable alerts" checked={switchOn} onCheckedChange={setSwitchOn} />
      <output data-testid="switch-val">{switchOn ? 'on' : 'off'}</output>
    </main>
  )
}

function ToggleAndTabsFixture() {
  const [groupVal, setGroupVal] = useState<string[]>(['grid'])
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <main>
      <h1>Toggle and Tabs Fixture</h1>
      <ToggleButtonGroup
        aria-label="Layout mode"
        selectionMode="single"
        disallowEmptySelection
        value={groupVal}
        onValueChange={setGroupVal}
      >
        <ToggleButton id="list">List</ToggleButton>
        <ToggleButton id="grid">Grid</ToggleButton>
        <ToggleButton id="disabled" disabled>Disabled</ToggleButton>
        <ToggleButton id="table">Table</ToggleButton>
      </ToggleButtonGroup>
      <output data-testid="toggle-group-val">{groupVal.join(',')}</output>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabList aria-label="Sections">
          <Tab id="overview">Overview</Tab>
          <Tab id="tokens">Tokens</Tab>
          <Tab id="locked" disabled>Locked</Tab>
          <Tab id="api">API</Tab>
        </TabList>
        <TabPanels>
          <TabPanel id="overview">Overview content</TabPanel>
          <TabPanel id="tokens">Tokens content</TabPanel>
          <TabPanel id="locked">Locked content</TabPanel>
          <TabPanel id="api">API content</TabPanel>
        </TabPanels>
      </Tabs>
      <output data-testid="active-tab">{activeTab}</output>
    </main>
  )
}

function SliderAndTooltipFixture() {
  const [singleVal, setSingleVal] = useState(50)
  const [rangeVal, setRangeVal] = useState([20, 80])

  return (
    <main style={{ padding: 64 }}>
      <h1>Slider and Tooltip Fixture</h1>
      <Slider
        label="Volume"
        min={0}
        max={100}
        step={5}
        value={singleVal}
        onValueChange={setSingleVal}
        showValue
      />
      <output data-testid="single-slider-val">{singleVal}</output>

      <Slider
        label="Range"
        min={0}
        max={100}
        step={5}
        value={rangeVal}
        onValueChange={setRangeVal}
        showValue
      />
      <output data-testid="range-slider-val">{rangeVal.join('-')}</output>

      <div style={{ marginTop: 32, display: 'flex', gap: 16 }}>
        <TooltipTrigger delay={0} closeDelay={0}>
          <Button data-testid="tip-btn-1">First Tip</Button>
          <Tooltip placement="bottom" showArrow>First tooltip body</Tooltip>
        </TooltipTrigger>
        <TooltipTrigger delay={0} closeDelay={0}>
          <Button data-testid="tip-btn-2">Second Tip</Button>
          <Tooltip placement="top">Second tooltip body</Tooltip>
        </TooltipTrigger>
      </div>
    </main>
  )
}

function OverlaysAndToastFixture() {
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetNote, setSheetNote] = useState('')
  const [controlledModalOpen, setControlledModalOpen] = useState(false)
  const [modalNote, setModalNote] = useState('')
  const [innerModalOpen, setInnerModalOpen] = useState(false)

  return (
    <main style={{ padding: 32 }}>
      <h1>Overlays and Toast Fixture</h1>

      <Modal
        trigger={<Button data-testid="nested-modal-trigger">Open Nested Modal</Button>}
        title="Deployment Settings"
        description="Configure rollout parameters."
        footer={<Button data-testid="modal-confirm-btn" color="primary">Confirm</Button>}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Button data-testid="modal-first-action" variant="subtle">First Action</Button>
          <Popover trigger={<Button data-testid="nested-popover-trigger">Open Inner Popover</Button>}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p>Inner popover content</p>
              <Button data-testid="popover-btn-1" size="xs" variant="subtle">Popover First</Button>
              <Button data-testid="popover-btn-2" size="xs" variant="subtle">Popover Second</Button>
            </div>
          </Popover>
        </div>
      </Modal>

      <Button data-testid="controlled-modal-trigger" onClick={() => setControlledModalOpen(true)}>
        Open Controlled Modal
      </Button>
      <ModalContent
        open={controlledModalOpen}
        onOpenChange={(next) => setControlledModalOpen(next)}
      >
        <ModalDialog>
          <ModalHeader title="Controlled Settings" description="State updates keep focus stable." />
          <ModalBody>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <TextField
                label="Release Note"
                value={modalNote}
                onValueChange={setModalNote}
                inputProps={{ 'data-testid': 'controlled-modal-input' } as Record<string, string>}
              />
              <TooltipTrigger delay={0} closeDelay={0}>
                <Button data-testid="modal-tooltip-trigger" variant="subtle">Inspect Status</Button>
                <Tooltip>Tooltip inside modal</Tooltip>
              </TooltipTrigger>
              <Button data-testid="inner-modal-trigger" variant="subtle" onClick={() => setInnerModalOpen(true)}>
                Open Inner Modal
              </Button>
              <ModalContent
                open={innerModalOpen}
                onOpenChange={(next) => setInnerModalOpen(next)}
                size="sm"
              >
                <ModalDialog>
                  <ModalHeader title="Nested Confirmation" />
                  <ModalBody>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Button data-testid="inner-modal-first" variant="subtle">Inner First</Button>
                      <Button data-testid="inner-modal-second" color="primary">Inner Second</Button>
                    </div>
                  </ModalBody>
                </ModalDialog>
              </ModalContent>
            </div>
          </ModalBody>
        </ModalDialog>
      </ModalContent>

      <Button data-testid="open-sheet-btn" onClick={() => setSheetOpen(true)}>
        Open Sheet
      </Button>
      <Sheet
        open={sheetOpen}
        onOpenChange={(next) => setSheetOpen(next)}
        position="left"
        size="sm"
        title="Navigation Drawer"
        description="Workspace navigation"
      >
        <p>Sheet drawer content</p>
        <TextField
          label="Filter Drawer"
          value={sheetNote}
          onValueChange={setSheetNote}
          inputProps={{ 'data-testid': 'sheet-note-input' } as Record<string, string>}
        />
      </Sheet>

      <Button
        data-testid="add-info-toast"
        onClick={() => toast.info('Saved', 'Configuration persisted.', { timeout: 0 })}
      >
        Add Info Toast
      </Button>
      <Button
        data-testid="add-danger-toast"
        onClick={() => toast.danger('Failed', 'Network timeout.', { timeout: 0 })}
      >
        Add Danger Toast
      </Button>
      <Button data-testid="clear-toasts" onClick={() => toastQueue.clear()}>
        Clear Toasts
      </Button>

      <ToastRegion />
    </main>
  )
}

function ListBoxAndMenuFixture() {
  const [singleVal, setSingleVal] = useState<string[]>([])
  const [multiVal, setMultiVal] = useState<string[]>(['alpha'])
  const [lastAction, setLastAction] = useState('')
  const [sortMode, setSortMode] = useState<string[]>(['name'])

  return (
    <main style={{ padding: 32 }}>
      <h1>ListBox and Menu Fixture</h1>

      <ListBox
        aria-label="Single List"
        selectionMode="single"
        value={singleVal}
        onValueChange={setSingleVal}
      >
        <ListBoxItem id="apple">Apple</ListBoxItem>
        <ListBoxItem id="banana" disabled>Banana</ListBoxItem>
        <ListBoxItem id="cherry">Cherry</ListBoxItem>
        <ListBoxItem id="mango">Mango</ListBoxItem>
      </ListBox>
      <output data-testid="single-listbox-val">{singleVal.join(',')}</output>

      <ListBox
        aria-label="Multi List"
        selectionMode="multiple"
        value={multiVal}
        onValueChange={setMultiVal}
      >
        <ListBoxItem id="alpha">Alpha</ListBoxItem>
        <ListBoxItem id="beta">Beta</ListBoxItem>
        <ListBoxItem id="gamma">Gamma</ListBoxItem>
      </ListBox>
      <output data-testid="multi-listbox-val">{multiVal.join(',')}</output>

      <MenuTrigger>
        <Button data-testid="menu-trigger">Actions Menu</Button>
        <MenuPopover>
          <MenuList aria-label="Row Actions" onAction={setLastAction}>
            <MenuItem id="edit">Edit</MenuItem>
            <MenuItem id="disabled-item" disabled>Disabled Action</MenuItem>
            <MenuItem id="delete">Delete</MenuItem>
          </MenuList>
        </MenuPopover>
      </MenuTrigger>
      <output data-testid="menu-action-val">{lastAction}</output>

      <MenuTrigger>
        <Button data-testid="sort-menu-trigger">Sort Menu</Button>
        <MenuPopover>
          <MenuList
            aria-label="Sort Options"
            selectionMode="single"
            value={sortMode}
            onValueChange={setSortMode}
          >
            <MenuSection>
              <MenuHeader>Sort By</MenuHeader>
              <MenuItem id="name">Name</MenuItem>
              <MenuItem id="date">Date</MenuItem>
            </MenuSection>
          </MenuList>
        </MenuPopover>
      </MenuTrigger>
      <output data-testid="menu-sort-val">{sortMode.join(',')}</output>
    </main>
  )
}

function SelectAndComboBoxFixture() {
  const [framework, setFramework] = useState<string | null>('react')
  const [regions, setRegions] = useState<string[]>(['us'])
  const [component, setComponent] = useState<string | null>(null)
  const [tags, setTags] = useState<string[]>(['ui', 'core'])
  const [autoAction, setAutoAction] = useState('')
  const { contains } = useFilter({ sensitivity: 'base' })

  return (
    <main style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 420 }}>
      <h1>Select, ComboBox, and Autocomplete Fixture</h1>

      <Select
        label="Framework"
        clearable
        value={framework}
        onValueChange={setFramework}
      >
        <SelectItem id="react">React</SelectItem>
        <SelectItem id="vue">Vue</SelectItem>
        <SelectItem id="svelte" disabled>Svelte</SelectItem>
        <SelectItem id="solid">Solid</SelectItem>
      </Select>
      <output data-testid="select-single-val">{framework ?? 'none'}</output>

      <Select
        label="Regions"
        selectionMode="multiple"
        clearable
        value={regions}
        onValueChange={setRegions}
      >
        <SelectItem id="us">US East</SelectItem>
        <SelectItem id="eu">EU West</SelectItem>
        <SelectItem id="ap">AP South</SelectItem>
      </Select>
      <output data-testid="select-multi-val">{regions.join(',')}</output>

      <ComboBox
        label="Component Picker"
        clearable
        value={component}
        onValueChange={setComponent}
      >
        <ComboBoxItem id="button">Button</ComboBoxItem>
        <ComboBoxItem id="checkbox">Checkbox</ComboBoxItem>
        <ComboBoxItem id="dialog">Dialog</ComboBoxItem>
      </ComboBox>
      <output data-testid="combobox-single-val">{component ?? 'none'}</output>

      <ComboBox
        label="Tags Picker"
        selectionMode="multiple"
        value={tags}
        onValueChange={setTags}
      >
        <ComboBoxItem id="ui">UI</ComboBoxItem>
        <ComboBoxItem id="core">Core</ComboBoxItem>
        <ComboBoxItem id="tokens">Tokens</ComboBoxItem>
      </ComboBox>
      <output data-testid="combobox-multi-val">{tags.join(',')}</output>

      <Autocomplete
        filter={contains}
        placeholder="Filter commands..."
        searchFieldProps={{ 'aria-label': 'Command filter' }}
        listBoxProps={{ 'aria-label': 'Commands' }}
        onAction={setAutoAction}
      >
        <AutocompleteItem id="deploy">Deploy Production</AutocompleteItem>
        <AutocompleteItem id="rollback">Rollback Release</AutocompleteItem>
        <AutocompleteItem id="status">Inspect Status</AutocompleteItem>
      </Autocomplete>
      <output data-testid="autocomplete-action">{autoAction}</output>
    </main>
  )
}

function DatesAndTreeFixture() {
  const [calDate, setCalDate] = useState<CalendarDate | null>(() => parseDate('2026-12-13'))
  const [fieldDate, setFieldDate] = useState<CalendarDate | null>(() => parseDate('2026-12-13'))
  const [pickerDate, setPickerDate] = useState<CalendarDate | null>(() => parseDate('2026-12-13'))
  const [treeSelected, setTreeSelected] = useState<string[]>(['color'])
  const [treeExpanded, setTreeExpanded] = useState<string[]>(['tokens'])

  return (
    <main style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 480 }}>
      <h1>Dates and Tree Fixture</h1>

      <Calendar
        aria-label="Release Calendar"
        locale="en-US"
        value={calDate}
        onValueChange={setCalDate}
      />
      <output data-testid="calendar-val">{calDate ? calDate.toString() : 'none'}</output>

      <DateField
        label="Audit Date"
        locale="en-US"
        clearable
        value={fieldDate}
        onValueChange={setFieldDate}
      />
      <output data-testid="datefield-val">{fieldDate ? fieldDate.toString() : 'none'}</output>

      <DatePicker
        label="Target Date"
        locale="en-US"
        clearable
        value={pickerDate}
        onValueChange={setPickerDate}
      />
      <output data-testid="datepicker-val">{pickerDate ? pickerDate.toString() : 'none'}</output>

      <Tree
        aria-label="Design Tokens"
        selectionMode="multiple"
        expandedKeys={treeExpanded}
        onExpandedChange={setTreeExpanded}
        value={treeSelected}
        onValueChange={setTreeSelected}
      >
        <TreeItem id="tokens" textValue="Tokens">
          <TreeItemContent>Tokens</TreeItemContent>
          <TreeItem id="color" textValue="Color">
            <TreeItemContent>Color</TreeItemContent>
          </TreeItem>
          <TreeItem id="spacing" textValue="Spacing">
            <TreeItemContent>Spacing</TreeItemContent>
          </TreeItem>
        </TreeItem>
        <TreeItem id="components" textValue="Components">
          <TreeItemContent>Components</TreeItemContent>
          <TreeItem id="button-doc" textValue="Button">
            <TreeItemContent>Button</TreeItemContent>
          </TreeItem>
        </TreeItem>
      </Tree>
      <output data-testid="tree-selected">{treeSelected.join(',')}</output>
      <output data-testid="tree-expanded">{treeExpanded.join(',')}</output>
    </main>
  )
}

interface E2eServiceRow {
  id: string
  name: string
  latency: number
}

const E2E_TABLE_ROWS: E2eServiceRow[] = [
  { id: 'r1', name: 'Gateway', latency: 45 },
  { id: 'r2', name: 'Auth', latency: 12 },
  { id: 'r3', name: 'Indexer', latency: 90 }
]

const E2E_VIRTUAL_ROWS: E2eServiceRow[] = Array.from({ length: 200 }, (_, i) => ({
  id: `vr-${i + 1}`,
  name: `Node ${i + 1}`,
  latency: 10 + i
}))

const E2E_TABLE_COLS: TableColumnDef<E2eServiceRow>[] = [
  { id: 'name', header: 'Service', accessor: 'name', isRowHeader: true, allowsSorting: true, resizable: true, defaultWidth: 160 },
  { id: 'latency', header: 'Latency', accessor: 'latency', align: 'end', allowsSorting: true, defaultWidth: 120 }
]

function TableAndVirtualizerFixture() {
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const listItems = Array.from({ length: 200 }, (_, i) => ({
    id: `vitem-${i + 1}`,
    label: `Virtual Row ${i + 1}`
  }))

  return (
    <main style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 640 }}>
      <h1>Table and Virtualizer Fixture</h1>

      <Table
        aria-label="Services Table"
        bordered
        striped
        resizable
        selectionMode="multiple"
        value={selectedRows}
        onValueChange={setSelectedRows}
        columns={E2E_TABLE_COLS}
        items={E2E_TABLE_ROWS}
      />
      <output data-testid="table-selected">{selectedRows.join(',')}</output>

      <Table
        aria-label="Virtual Services Table"
        bordered
        virtual={{ height: 200, rowHeight: 40 }}
        columns={E2E_TABLE_COLS}
        items={E2E_VIRTUAL_ROWS}
      />

      <Virtualizer layout="list" layoutOptions={{ rowHeight: 32 }}>
        <ListBox
          aria-label="Virtual List"
          surface="bordered"
          style={{ height: 180 }}
          items={listItems}
        >
          {(item) => <ListBoxItem id={item.id}>{item.label}</ListBoxItem>}
        </ListBox>
      </Virtualizer>
    </main>
  )
}

function PanelFixture() {
  const [hLayout, setHLayout] = useState<number[]>([25, 55, 20])
  const [vLayout, setVLayout] = useState<number[]>([65, 35])
  const [collapsed, setCollapsed] = useState(false)
  const [showUnmountPane, setShowUnmountPane] = useState(true)

  return (
    <main style={{ padding: 16, display: 'grid', gap: 16 }}>
      <h1>Panel Fixture</h1>
      <div style={{ width: 800, height: 420 }}>
        <PanelGroup
          data-testid="workbench-h"
          orientation="horizontal"
          gap="xs"
          onLayoutChange={setHLayout}
        >
          <Panel
            id="e2e-outliner"
            data-testid="pane-left"
            defaultSize={25}
            minSize={15}
            maxSize={60}
            collapsible
            collapsedSize={0}
            onCollapseChange={setCollapsed}
            header="Outliner"
            padding="sm"
          >
            Outliner Content
          </Panel>

          <PanelResizeHandle data-testid="handle-h-0" aria-label="Resize outliner panel" />

          <PanelGroup
            id="e2e-center-col"
            data-testid="pane-center-group"
            orientation="vertical"
            gap="xs"
            defaultSize={55}
            minSize={30}
            onLayoutChange={setVLayout}
          >
            <Panel id="e2e-viewport" data-testid="pane-top" defaultSize={65} minSize={25}>
              <PanelHeader>
                <span>Viewport</span>
              </PanelHeader>
              <PanelBody padding="sm">
                <Panel data-testid="nested-layer-1" header="Nested Layer 1" padding="sm">
                  <Panel data-testid="nested-layer-2" header="Nested Layer 2" padding="sm">
                    <Panel data-testid="nested-layer-3" padding="sm">
                      Nested Depth 3
                    </Panel>
                  </Panel>
                </Panel>
              </PanelBody>
              <PanelFooter>Status: Ready</PanelFooter>
            </Panel>

            <PanelResizeHandle data-testid="handle-v-0" aria-label="Resize viewport height" />

            <Panel id="e2e-bottom" data-testid="pane-bottom" defaultSize={35} minSize={20} header="Inspector" padding="sm">
              Inspector Body
            </Panel>
          </PanelGroup>

          <PanelResizeHandle data-testid="handle-h-1" aria-label="Resize properties panel" />

          <Panel
            id="e2e-properties"
            data-testid="pane-right"
            defaultSize={20}
            minSize={15}
            maxSize={50}
            header="Properties"
            padding="sm"
          >
            Properties Body
          </Panel>
        </PanelGroup>
      </div>
      <output data-testid="panel-h-layout">{hLayout.map((n) => Math.round(n)).join(',')}</output>
      <output data-testid="panel-v-layout">{vLayout.map((n) => Math.round(n)).join(',')}</output>
      <output data-testid="panel-collapsed">{collapsed ? 'collapsed' : 'expanded'}</output>

      <div style={{ width: 600, height: 120 }}>
        <PanelGroup data-testid="unmount-on-collapse-group" orientation="horizontal" gap="xs">
          {showUnmountPane && (
            <Panel
              id="e2e-unmount-left"
              data-testid="unmount-pane-left"
              defaultSize={30}
              minSize={15}
              collapsible
              onCollapseChange={(c) => {
                if (c) setShowUnmountPane(false)
              }}
              header="Auto-Unmount"
              padding="sm"
            >
              Left
            </Panel>
          )}
          {showUnmountPane && (
            <PanelResizeHandle data-testid="unmount-handle" aria-label="Resize auto-unmount panel" />
          )}
          <Panel id="e2e-unmount-main" data-testid="unmount-pane-main" defaultSize={70} minSize={30} padding="sm">
            Main
          </Panel>
        </PanelGroup>
      </div>
    </main>
  )
}

function ProviderScopeFixture() {
  const scopeRef = useRef<HTMLDivElement>(null)
  const [role, setRole] = useState<string | null>(null)
  const [formErrors] = useState<Record<string, string>>({ role: 'Role is required' })

  return (
    <main style={{ padding: 32 }}>
      <h1>Provider Scope Fixture</h1>
      <div
        ref={scopeRef}
        data-testid="scoped-portal-root"
        data-theme="dark"
        data-density="compact"
        style={{ padding: 16 }}
      >
        <PactProvider
          portalContainer={scopeRef}
          messages={{ close: '關閉' }}
        >
          <Modal
            trigger={<Button data-testid="scoped-modal-trigger">Open Scoped Modal</Button>}
            title="Scoped Modal"
          >
            <Button data-testid="scoped-modal-btn" size="md">Compact Action</Button>
          </Modal>

          <Form validationErrors={formErrors}>
            <Select
              name="role"
              label="Role"
              value={role}
              onValueChange={setRole}
            >
              <SelectItem id="admin">Admin</SelectItem>
              <SelectItem id="viewer">Viewer</SelectItem>
            </Select>
          </Form>
        </PactProvider>
      </div>
    </main>
  )
}

const FIXTURES: Record<string, () => React.JSX.Element> = {
  button: ButtonFixture,
  separator: SeparatorFixture,
  'file-trigger': FileTriggerFixture,
  breadcrumbs: BreadcrumbsFixture,
  'fields-form': FieldsAndFormFixture,
  disclosure: DisclosureFixture,
  'overlay-interop': OverlayInteropFixture,
  'selection-controls': SelectionControlsFixture,
  'toggle-tabs': ToggleAndTabsFixture,
  'slider-tooltip': SliderAndTooltipFixture,
  'overlays-toast': OverlaysAndToastFixture,
  'listbox-menu': ListBoxAndMenuFixture,
  'select-combobox': SelectAndComboBoxFixture,
  'dates-tree': DatesAndTreeFixture,
  'table-virtual': TableAndVirtualizerFixture,
  panel: PanelFixture,
  'provider-scope': ProviderScopeFixture
}

function App() {
  const params = new URLSearchParams(window.location.search)
  const fixtureName = params.get('fixture') ?? 'button'
  const dir = params.get('dir') === 'rtl' ? 'rtl' : 'ltr'
  const theme = params.get('theme')
  document.documentElement.dir = dir
  if (theme === 'dark' || theme === 'light') {
    document.documentElement.dataset.theme = theme
  } else {
    delete document.documentElement.dataset.theme
  }

  const Fixture = FIXTURES[fixtureName] ?? ButtonFixture
  return <Fixture />
}

createRoot(document.getElementById('root')!).render(<App />)
